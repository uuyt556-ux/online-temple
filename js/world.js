/* ============================================================
   온라인 사찰 — 3D 게임 월드 (Three.js)
   푸른 산사 · 기와 법당 · 금동불상 · 소원 연등 · 기원 촛불 · 범종
   ============================================================ */

import { LANTERN_TYPES, TYPE_ORDER, QUOTES, ZODIAC_SIGNS } from './data.js';

/* ── 이동 가능 영역 / 충돌 상수 ── */
export const MAP = {
  court: { minX: -13.2, maxX: 13.2, minZ: -4.7, maxZ: 12.6 },   // v3.9.0: 앞마당 좌우 2m씩 확장(공동 이벤트 · 보행 여백)
  path: { half: 2.35, minZ: 12.6, maxZ: 25.4 },
  hall: { floorY: 0.9, minX: -10.6, maxX: 10.6, frontZ: -4.7, minZ: -17.6 },
  steps: { half: 4.6, zTop: -4.7, zBottom: -3.35 },
  pond: { x: 8.2, z: 5.6, rx: 3.2, rz: 2.35 },
  bellBox: { minX: -10.7, maxX: -6.6, minZ: 2.3, maxZ: 6.5 },
  bellPos: { x: -8.65, z: 4.4 },
  stoneLanterns: [[4.9, -1.7], [-4.9, -1.7]],
  columns: [[5.0, -5.1], [-5.0, -5.1], [10.75, -10.05], [-10.75, -10.05], [10.75, -15.0], [-10.75, -15.0], [10.75, -19.95], [-10.75, -19.95]],
  donation: { x: 4.7, z: -17.2 },
  spawn: { x: 0, z: 5.4 }
};

/* ── v3.3.0 확장: 전통 아치 다리 · 제2대웅전(삼존불) 섬 · 부처님 입상 광장 ── */
export const BRIDGE = {
  z: 1.5,            // 다리 중심선(z)
  half: 1.05,        // 걸을 수 있는 안쪽 반폭
  outerHalf: 1.5,    // 마루 전체 반폭(난간 포함)
  x0: 15.4, x1: 22.4, // 아치 마루 양 끝(제1대웅전 마당 쪽 → 섬 쪽)
  arch: 1.15         // 아치 정점 높이
};

export const ISLAND = { cx: 39, cz: 0, ax: 17.0, az: 20.0, p: 3.2 };

/** 동쪽 섬(제2대웅전 구역)의 해안선 반지름 */
export function islandR(th) {
  const c = Math.cos(th), s = Math.sin(th);
  const r = 1 / Math.pow(Math.pow(Math.abs(c) / ISLAND.ax, ISLAND.p) + Math.pow(Math.abs(s) / ISLAND.az, ISLAND.p), 1 / ISLAND.p);
  return r * (1 + 0.025 * Math.sin(th * 4 + 1.1) + 0.015 * Math.sin(th * 7 + 0.3));
}

/* 제2대웅전 — 삼존불 (제1대웅전보다 아담하지만 웅장한 개방형 법당) */
export const HALL2 = (() => {
  const cx = 39, cz = -8.5, platHalfX = 10.5, platHalfZ = 7.7;
  const frontZ = -2.0;                      // 법당 마루 앞 끝
  const platFrontZ = cz + platHalfZ;        // 기단 앞면 (z = -0.8)
  return {
    cx, cz, w: 19, d: 13,
    floorY: 0.9, frontZ, backZ: -15.0,
    minX: 30.45, maxX: 47.55, minZ: -11.17,   // v3.8.1: 아래 단 앞선(−11.21)에 맞춤
    platHalfX, platHalfZ, platFrontZ,
    // v3.4.2: 기단 앞면(z −0.8) 밖으로 0.45m×3단 석조 계단이 삐져나온다 (폭 6.4m · zBottom 0.55) — HALL3과 같은 양식
    //   기도의 자리(최북단 z≈3.2) · 불전함(44.6, −0.15) · 석등(32.2/46.4, 0.6)과 겹치지 않는 중앙 폭 6.4m
    steps: { half: 3.2, tread: 0.45, rise: 0.225, zBottom: platFrontZ + 1.35 },
    ceilY: 10.6, eaveY: 9.9, apexY: 14.8,
    columns: [[34.3, -2.25], [43.7, -2.25], [30.0, -5.35], [48.0, -5.35], [30.0, -8.5], [48.0, -8.5], [30.0, -11.65], [48.0, -11.65]]
  };
})();

/* ── v3.4.0 확장: 산언덕 오르막 다리 · 전망대 · 제3대웅전 · 산언덕 큰 범종각 · 이벤트 스팟 ──
   v3.4.4: 해탈문 안쪽 꼭대기 마당(평지 타원)을 사방으로 넓혔다 — 남쪽 다리 어귀와 범종각 옆 통로 확보.
   평지 타원(topRx·topRz)과 산기슭 타원(Rx·Rz)은 같은 중심을 쓰고, 그 사이를 같은 방향으로 완만하게 잇는다. */
// v3.11.0: 제3대웅전 전면 리뉴얼(2층 중층 전각 · 20×15m)에 맞춰 산언덕 꼭대기 마당과 산 전체를 사방으로 대폭 확장
//   · 꼭대기 평지 42×35m (전 32×26.4m · x 75~117 · z −20~15) · 산기슭 72×51m (x 60~132 · z −28~23)
//   · 남쪽 산기슭(z 23)은 12지신 광장 북쪽 가장자리(23.4) 앞에서 멈춰 바다 위 다리 동선을 유지한다
export const HILL = { cx: 96.0, cz: -2.5, Rx: 36.0, Rz: 25.5, topRx: 22.5, topRz: 19.5, H: 10 };

/** 산언덕 타원 정규화 거리 (0 = 꼭대기 중심 · 1 = 산기슭) */
export function hillQ(x, z) {
  return Math.hypot((x - HILL.cx) / HILL.Rx, (z - HILL.cz) / HILL.Rz);
}

/** 꼭대기 평지 타원 정규화 거리 (1 = 평지 가장자리) */
export function hillTopQ(x, z) {
  return Math.hypot((x - HILL.cx) / HILL.topRx, (z - HILL.cz) / HILL.topRz);
}

/** 돌난간 타원 정규화 거리 (1 = 꼭대기 돌난간) */
export function hillRailQ(x, z) {
  return Math.hypot((x - HILL.cx) / (HILL.topRx - 0.14), (z - HILL.cz) / (HILL.topRz - 0.16));
}

/** 꼭대기 타원의 th 방향 꼭짓점에서 산기슭 타원까지의 배율 (평지 경계 = 1) */
export function hillSFoot(th) {
  return 1 / Math.hypot(Math.cos(th) * HILL.topRx / HILL.Rx, Math.sin(th) * HILL.topRz / HILL.Rz);
}

/** 산언덕 자연 지형 높이 — 꼭대기 마당은 평평한 H, 바깥은 산기슭까지 완만한 오르막 (v3.14.5 계단 공사 전 원래 지형) */
export function hillNaturalHeightAt(x, z) {
  if (hillTopQ(x, z) <= 1) return HILL.H;
  const qF = hillQ(x, z);
  if (qF >= 1) return 0;
  const qT = hillTopQ(x, z);
  const t = Math.max(0, Math.min(1, qT * (1 - qF) / (qT - qF)));
  return HILL.H * (0.7 * t + 0.3 * t * t * (3 - 2 * t));
}

/* ── v3.14.5: 제3대웅전 오름길 — 해탈문 앞 웅장한 넓은 화강암 돌계단 ──
   제2대웅전 섬 ↔ 산언덕 아치 목교(BRIDGE2) 동쪽 끝(석등 입구)에서 해탈문·제3대웅전 앞마당으로 오르는
   경사 돌길 사면을 폭 7m가 넘는 디딤판 + 좌우 소맷돌(경계석)을 갖춘 사찰 대계단으로 바꾼다.
   x축(서→동)을 따라 오르며 z = zc(1.5 = 다리·해탈문 축) 중심 대칭. 디딤판 단차가 그대로 아바타 바닥 높이다. */
export const HILL_STAIRS = {
  x0: 64.25,              // 첫 단 챌판(앞면) x — 다리 끝 석등 기둥 바로 동쪽
  x1: 74.30,              // 마지막 단 뒤 끝 x (상단 돌 참 시작)
  zc: 1.5,                // 계단 중심선 z (BRIDGE2 · 해탈문 통로와 같은 축)
  halfW: 3.52,            // 디딤판 순폭 반폭 (순폭 7.04m)
  cheekW: 0.56,           // 좌우 소맷돌(경계석) 두께
  cheekOut: 4.08,         // 소맷돌 바깥선 반폭 (halfW + cheekW)
  n: 33,                  // 단 수
  yFoot: 2.50,            // 첫 단 앞 기준 높이
  yTop: 10.07,            // 상단 돌 참 윗면 (= 해탈문 앞마당 석판 높이)
  landingX1: 76.80        // 상단 돌 참 동쪽 끝 (= 해탈문 앞마당 서쪽 경계)
};
HILL_STAIRS.tread = (HILL_STAIRS.x1 - HILL_STAIRS.x0) / HILL_STAIRS.n;     // 0.3045m
HILL_STAIRS.rise = (HILL_STAIRS.yTop - HILL_STAIRS.yFoot) / HILL_STAIRS.n; // 0.2294m
/** 계단 k번째(0 = 맨 아래) 디딤판 윗면 높이 */
export function hillStairStepY(k) { return HILL_STAIRS.yFoot + (k + 1) * HILL_STAIRS.rise; }
/** 계단 디딤판·상단 돌 참 윗면 높이 (계단 구간 밖이면 null) */
export function hillStairTopAt(x, z) {
  const S = HILL_STAIRS;
  if (Math.abs(z - S.zc) > S.cheekOut) return null;
  if (x >= S.x0 && x <= S.x1) {
    const k = Math.max(0, Math.min(S.n - 1, Math.floor((x - S.x0) / S.tread)));
    return hillStairStepY(k);
  }
  if (x > S.x1 && x <= S.landingX1) return S.yTop;
  return null;
}

/** 산언덕 지형 높이 — 꼭대기 마당은 평평한 H, 바깥은 산기슭까지 완만한 오르막.
    v3.14.5: 계단 폭 안쪽은 계단 밑으로 깎아 낸 흙바닥(계단 발치·소맷돌 옆으로 완만히 이어지게) */
export function hillHeightAt(x, z) {
  const base = hillNaturalHeightAt(x, z);
  const S = HILL_STAIRS;
  const dz = Math.abs(z - S.zc);
  if (x > S.x0 - 1.4 && x < S.landingX1 && dz < S.cheekOut + 2.2) {
    let env;
    if (x <= S.x0) env = S.yFoot - 0.06;
    else if (x < S.x1) env = Math.min(HILL.H, S.yFoot + ((x - S.x0) / S.tread) * S.rise - 0.06 - 0.30);
    else env = HILL.H;
    const wx = x <= S.x0 ? Math.max(0, (x - (S.x0 - 1.4)) / 1.4) : 1;
    const wz0 = dz <= S.cheekOut ? 1 : Math.max(0, 1 - (dz - S.cheekOut) / 2.2);
    const w = wx * (wz0 * wz0 * (3 - 2 * wz0));
    if (w > 0) return base + (env - base) * w;
  }
  return base;
}

/* 두 번째 다리 — 제2대웅전 섬 동쪽 ↔ 산언덕으로 오르는 아치 목교 */
export const BRIDGE2 = { z: 1.5, half: 1.05, outerHalf: 1.5, x0: 50.2, x1: 63.4, arch: 1.35 };
export function bridge2HeightAt(x) {
  const t = Math.max(0, Math.min(1, (x - BRIDGE2.x0) / (BRIDGE2.x1 - BRIDGE2.x0)));
  const endY = hillHeightAt(BRIDGE2.x1, BRIDGE2.z);
  return endY * (t * t * (3 - 2 * t)) + BRIDGE2.arch * Math.pow(Math.sin(Math.PI * t), 1.5);
}

/* 제3대웅전 — 산언덕 꼭대기, 서쪽(전망·다리 어귀)을 향해 서 있다 (ry = -90°)
   로컬 좌표(lx, lz) → 세계 좌표: x = cx − lz, z = cz + lx */
export const HALL3 = {
  cx: 100.0, cz: -2.5, ry: -Math.PI / 2,
  w: 20, d: 15,
  hFront: 7.5, hBack: -7.5,
  floorY: HILL.H + 0.9,
  // v3.11.0: 2단 화강암 기단(상층 23×20m · 하층 25.8×22.8m) 앞으로 폭 9.2m × 깊이 1.5m (0.5m×3단) 웅장한 돌계단
  steps: { half: 4.6, tread: 0.5, rise: 0.225, zBottom: 10.0 + 1.5 },
  platHalfX: 11.5, platHalfZ: 10.0,
  platLowX: 12.9, platLowZ: 11.4,
  ceilLocal: 12.2, eaveLocal: 13.8, apexLocal: 26.8,
  ceilY: HILL.H + 12.2, eaveY: HILL.H + 13.8, apexY: HILL.H + 26.8,
  // 1층 기둥 12기 — 앞줄 가운데 11.2m 개방(웅장한 계단과 맞춤) · 좌우 회랑
  columns: [[-9.7, 7.0], [9.7, 7.0], [-5.6, 7.0], [5.6, 7.0], [-9.7, 3.4], [9.7, 3.4], [-9.7, -0.2], [9.7, -0.2], [-9.7, -3.8], [9.7, -3.8], [-9.7, -7.0], [9.7, -7.0]],
  donate: { lx: 7.8, lz: 5.3 }            // 불전함 (로컬)
};
HALL3.donate.x = HALL3.cx - HALL3.donate.lz;
HALL3.donate.z = HALL3.cz + HALL3.donate.lx;

export function hall3Local(x, z) { return { lx: z - HALL3.cz, lz: HALL3.cx - x }; }
export function hall3World(lx, lz) { return { x: HALL3.cx - lz, z: HALL3.cz + lx }; }

/* ── v3.4.1: 산언덕 꼭대기 입구 — 웅장한 해탈문 (전통 산문 대문) ──
   대문은 (x, z) 중심 · 로컬 +z(=-π/2 회전)가 서쪽 오르막 길 쪽 정면.
   halfW: 중앙 통로 반폭(z 기준) · railGapHalf: 돌난간 개구부 반폭 · depth: 대문 앞뒤 깊이 반폭(x 기준) */
export const GATE3 = {
  // v3.11.0: 넓어진 꼭대기 마당(서쪽 난간 x≈75.7) 안쪽에 해탈문을 다시 세웠다(기단 x 76.25~78.95 · 남북 통로 x 77.6)
  // v3.14.5: 넓어진 돌계단(폭 7m · 소맷돌 포함 8.2m)에 맞춰 돌난간·축대 개구부를 넓혔다 (2.85 → 4.10)
  x: 77.6, z: 1.5, halfW: 2.2, railGapHalf: 4.10, depth: 1.35,
  lxPillar: 2.95, lzPillar: 0.78, pedInner: 2.2, pedOuter: 4.0
};

/* ── v3.4.3 확장: 세 번째 아치 목교(산언덕 남쪽 가장자리 ↔ 12지신 동상 광장) · 12지신 광장 ──
   광장은 산언덕 남쪽 바다 위에 떠 있는 해상 석조 테라스(바닥 높이 = 산언덕 꼭대기와 같은 10m).
   12지신 석상(석조 기단 위) · 황토 담장·붉은 기둥·단청 띠·기와 담장 · 중앙 제단(태극·방위석). */
export const ZODIAC = {
  // v3.9.0: 광장 반지름 12.6 → 14.2m · 북쪽 다리 어귀(cz − rz = 23.4)는 그대로 두고 중심을 남쪽으로 1.6m 옮김
  cx: 91.0, cz: 37.6, rx: 14.2, rz: 14.2, y: HILL.H,
  walkQ: 0.877,                                  // 걸을 수 있는 반지름 비율 (반지름 12.45m — 담장 안쪽)
  rPlat0: 9.64, rPlat1: 11.66,                   // 12지신 기단(석조 단상) 안쪽·바깥 반지름
  rStatue: 10.62, rWall: 13.02, rLabel: 9.90,    // 석상 · 담장 · 명패
  thStart: Math.PI * (168 / 180), thEnd: Math.PI * (12 / 180),   // 서쪽 → 남쪽 → 동쪽 반원
  altarR: 2.5,
  // v3.9.0: 광장을 사방 1.6m 넓히고(반지름 12.6 → 14.2 · 북쪽 다리 어귀는 그대로 23.4) 반지름을 비례해 키움
  rMid: 10.65,
  lanterns: [[88.85, 25.55], [93.15, 25.55], [81.5, 31.6], [100.5, 31.6]],
  obstacles: [
    { x: 88.85, z: 25.55, r: 0.62 }, { x: 93.15, z: 25.55, r: 0.62 },
    { x: 81.5, z: 31.6, r: 0.62 }, { x: 100.5, z: 31.6, r: 0.62 }
  ]
};
/** 12지신 광장 타원 정규화 거리 (0 = 중앙 제단 · 1 = 바깥 테두리) */
export function zodiacQ(x, z) {
  return Math.hypot((x - ZODIAC.cx) / ZODIAC.rx, (z - ZODIAC.cz) / ZODIAC.rz);
}
/** 광장 12지신 석상 배치 (i = 0 子 쥐 ... 11 亥 돼지 · 서쪽에서 남쪽을 거쳐 동쪽으로) */
export const ZODIAC_STATUES = ZODIAC_SIGNS.map((s, i) => {
  const th = ZODIAC.thStart + (ZODIAC.thEnd - ZODIAC.thStart) * (i / (ZODIAC_SIGNS.length - 1));
  const x = ZODIAC.cx + Math.cos(th) * ZODIAC.rStatue;
  const z = ZODIAC.cz + Math.sin(th) * ZODIAC.rStatue;
  return { ...s, i, th, x, z, rotY: Math.atan2(ZODIAC.cx - x, ZODIAC.cz - z) };
});
export const BRIDGE3 = {
  // v3.4.4: 꼭대기 마당이 남쪽으로 넓어지면서 다리 어귀를 z 11.9 로 옮기고 폭도 넓혔다(안쪽 2.9m · 마루 3.8m)
  // v3.11.0: 넓어진 꼭대기 마당 남쪽 난간(z≈14.33 @x91)에 맞춰 다리 시작점을 옮겼다
  x: 91.0, z0: 16.2, z1: 24.4, half: 1.45, outerHalf: 1.9, arch: 1.2
};
export function bridge3HeightAt(z) {
  const t = Math.max(0, Math.min(1, (z - BRIDGE3.z0) / (BRIDGE3.z1 - BRIDGE3.z0)));
  return HILL.H + BRIDGE3.arch * Math.pow(Math.sin(Math.PI * t), 1.5);
}

/* 제3대웅전 방석 — 좌우 4열 × 5행 (가운데 통로 · 40석 · v3.11.0 넓어진 법당에 맞춰 확대) */
export const CUSHION_GRID3 = {
  rows: 5, cols: 4,
  rowStartLz: 5.6, rowGap: 1.5,
  colX: [1.6, 3.2, 4.8, 6.4],
  y: HALL3.floorY
};

/* 산언덕 큰 범종각 — 기단·4기둥·단청 지붕·종대·당목·대형 청동 범종
   v3.4.2: 종과 당목을 캐릭터 눈높이~가슴 높이로 내렸다.
     · 종구(밑동) = 기단 위 0.74m (캐릭터 가슴~허리 사이) · 종 꼭대기 = 기단 위 3.19m
     · 당좌(종을 치는 자리) = 기단 위 1.36m (캐릭터 눈높이 ≈ 1.27m · 머리 끝 1.52m)
     · 피벗(종대 아래 5.75)은 그대로 두고 종만 drop 만큼 내려 늘어난 현수 사슬로 종대에 건다
     · 당목은 종대(5.72)에서 줄 길이 4.01m 로 늘어뜨려 통나무 중심이 당좌 높이(1.75)에 오게 한다 */
export const BELL3 = {
  // v3.11.0: 넓어진 앞마당 남서쪽(84.6, 7.6)으로 옮겨 해탈문·계단·12지신 다리로 가는 통로를 모두 시원하게 열었다
  x: 82.2, z: 8.2, half: 2.5, baseTop: 0.39,
  pillars: [[82.2 - 1.85, 8.2 - 1.85], [82.2 + 1.85, 8.2 - 1.85], [82.2 - 1.85, 8.2 + 1.85], [82.2 + 1.85, 8.2 + 1.85]],
  pivotY: 5.75,
  drop: 1.70,          // 종을 내린 거리 (종구 −2.92 → −4.62, 피벗 기준)
  dangjwaH: 0.62,      // 당좌 높이 (종구 위) — 내려온 종에 맞춰 낮춤
  strikerY: 5.72,      // 당목 줄을 거는 종대 들보 높이
  strikerRope: 4.17,   // v3.12.0: 당목이 당좌(1.75m) 아랫부분을 정면으로 치도록 줄을 조금 더 늘였다 (당목 중심 높이 1.55m)
  strikeAngle: 0.072   // v3.12.0: 타종 때 당목이 흔들리는 최대 각도(rad) — 당목 끝면이 당좌를 정면으로 친다
};

/* 이벤트 스팟 — 행운의 소원 연못(동전 던지기) · 소원 돌탑 · 용궁 해돋이 전망 포토존 */
export const COIN_POND = { x: 51.4, z: 5.6, rx: 1.75, rz: 1.35 };
export const STONE_TOWER = { x: 85.4, z: -9.6, max: 9 };
export const PHOTO_SPOT = { x: 80.6, z: -9.2 };

/* ── v3.5.0 확장: 제1대웅전 옆 네 번째 다리 · 사천왕 입구 천왕문 · 치유의 공원 · 중앙 연못과 대불 ──
   제1대웅전 서쪽(왼쪽) 마당에서 바다를 건너는 아치 목교 → 천왕문(사천왕 4기) → 아주 큰 치유의 공원.
   공원 정중앙에는 연꽃 연못과 큰 대불이 서 있고, 참배석·소원 연꽃·인연의 쉼터가 모인 만남의 공간이다. */
export const BRIDGE4 = {
  z: 0.4,                  // 다리 중심선(z) — 종각 기단(z 2.3~)과 겹치지 않는 북쪽 어귀
  half: 1.6,               // 걸을 수 있는 안쪽 반폭 (실폭 3.2m)
  outerHalf: 2.05,         // 마루 전체 반폭(난간 포함)
  x0: -13.8, x1: -31.0,    // 제1대웅전 마당 쪽(동) → 치유의 공원 쪽(서)
  arch: 1.25
};
export function bridge4HeightAt(x) {
  const t = Math.max(0, Math.min(1, (BRIDGE4.x0 - x) / (BRIDGE4.x0 - BRIDGE4.x1)));
  return BRIDGE4.arch * Math.pow(Math.sin(Math.PI * t), 1.5);
}

export const PARK = { cx: -62, cz: 2, ax: 31, az: 34, p: 3.0, y: 0 };
  // v3.5.2 — 치유의 공원 실사 청동 대불 좌표(로컬 1단위 = 원본 사진 1px × 0.011 · y=0 연화대좌 밑면) · 배광판 외곽선(사진 실루엣 +5px)
  const HEAL_PHOTO = { w: 4.686, h: 10.472, cx: -0.0055, cy: 5.214 };
  const HEAL_PLATE_BOX = { x0: -2.36, x1: 2.26, y0: -0.08, y1: 10.47 };
  const HEAL_PLATE_PTS = [
    [-0.3575, 10.428], [-0.6985, 10.329], [-1.1385, 10.076], [-1.4245, 9.823], [-1.6775, 9.504], [-1.7765, 9.35], [-1.9965, 8.877], [-2.1285, 8.481],
    [-2.2385, 8.03], [-2.2935, 7.7], [-2.3485, 7.051], [-2.3485, 6.149], [-2.2825, 5.214], [-2.1835, 4.29], [-2.0515, 3.465], [-1.8315, 2.475],
    [-1.6885, 1.903], [-1.4905, 1.397], [-1.5125, 1.364], [-1.6335, 1.342], [-1.6665, 1.309], [-1.6775, 1.243], [-1.7105, 1.199], [-1.7105, 1.023],
    [-1.6775, 0.979], [-1.6775, 0.946], [-1.7105, 0.902], [-1.7105, 0.847], [-1.6555, 0.704], [-1.5345, 0.561], [-1.6555, 0.462], [-1.7325, 0.341],
    [-1.7765, 0.242], [-1.7985, 0.077], [-1.8315, 0.044], [-1.8315, -0.022], [-1.7765, -0.055], [1.7765, -0.055], [1.8315, -0.022], [1.8315, 0.044],
    [1.7875, 0.11], [1.7765, 0.275], [1.6555, 0.484], [1.5125, 0.583], [1.6115, 0.682], [1.6555, 0.77], [1.6555, 0.847], [1.6775, 0.891],
    [1.6775, 0.946], [1.6555, 0.979], [1.6775, 1.012], [1.6775, 1.1], [1.6555, 1.122], [1.6665, 1.243], [1.6445, 1.265], [1.6335, 1.331],
    [1.6005, 1.364], [1.4685, 1.397], [1.6335, 1.892], [1.7765, 2.442], [1.7875, 2.541], [1.8755, 2.629], [1.8755, 2.673], [1.8425, 2.717],
    [1.8425, 2.783], [1.9745, 3.465], [2.1615, 4.873], [2.2275, 5.643], [2.2495, 6.677], [2.2385, 7.04], [2.1945, 7.524], [2.1065, 8.096],
    [1.9635, 8.602], [1.8755, 8.844], [1.6445, 9.306], [1.4575, 9.592], [1.1275, 9.977], [0.8085, 10.208], [0.5005, 10.362], [0.0495, 10.45],
    [-0.2365, 10.45]
  ];

/** 치유의 공원 해안선 반지름 */
export function parkR(th) {
  const c = Math.cos(th), s = Math.sin(th);
  const r = 1 / Math.pow(Math.pow(Math.abs(c) / PARK.ax, PARK.p) + Math.pow(Math.abs(s) / PARK.az, PARK.p), 1 / PARK.p);
  return r * (1 + 0.03 * Math.sin(th * 5 + 0.9) + 0.018 * Math.sin(th * 9 + 2.4) + 0.01 * Math.sin(th * 15 + 0.5));
}
export function parkQ(x, z) { return Math.hypot((x - PARK.cx) / PARK.ax, (z - PARK.cz) / PARK.az); }

/* 천왕문 — 다리를 건너 공원으로 들어서는 초입. 양옆으로 사천왕 4기가 마주 보고 서며 중앙 통로는 실폭 4.1m. */
export const CHEONWANG = {
  x: -35.4, z: 0.4,
  depthHalf: 1.45,        // 문 건물 앞뒤 반폭 (x)
  passHalf: 2.05,         // 중앙 통로 반폭 (z)
  pedOuter: 4.35,         // 좌우 기단 바깥 반폭 (z)
  pillarZ: 2.62, pillarX: 1.25,
  baseTop: 0.72,
  statueX: 0.62, statueZ: 3.15
};
/* 사천왕 4기 — x: +1 동 · −1 서 / z: +1 남 · −1 북 (통로 쪽을 마주 본다) */
export const CHEONWANG_GUARDIANS = [
  { key: 'jiguk', dir: '東方', dirKo: '동방', name: '지국천왕', hanja: '持國天王', item: '비파', emoji: '🎼', desc: '동방을 지키며 비파의 선율로 중생을 이끄는 수호신', x: 1, z: 1 },
  { key: 'jeungjang', dir: '南方', dirKo: '남방', name: '증장천왕', hanja: '增長天王', item: '칼', emoji: '🗡️', desc: '남방을 지키며 지혜의 칼로 번뇌를 베는 수호신', x: -1, z: 1 },
  { key: 'gwangmok', dir: '西方', dirKo: '서방', name: '광목천왕', hanja: '廣目天王', item: '용 · 여의주', emoji: '🐉', desc: '서방을 지키며 용과 여의주로 복을 지켜 주는 수호신', x: -1, z: -1 },
  { key: 'damun', dir: '北方', dirKo: '북방', name: '다문천왕', hanja: '多聞天王', item: '보탑', emoji: '🏯', desc: '북방을 지키며 보탑을 받들어 법을 수호하는 수호신', x: 1, z: -1 }
];

/* 치유의 공원 — 중앙 연꽃 연못(반지름 10.4m · 돌 테두리 11.1m) · 둘레 산책로(11.6~17.8m · v3.9.0 확장) · 이벤트 자리 */
export const HEAL_POND = { x: PARK.cx, z: PARK.cz, r: 10.4, rim: 11.1, waterY: 0.12 };
export const HEAL_PATH = { r0: 11.6, r1: 17.8 };
export const HEAL_PRAY = { x: PARK.cx + 13.4, z: PARK.cz };        // 연못 동쪽 정면 참배석 (−48.6, 2)
export const WISH_LOTUS_SPOT = { x: PARK.cx, z: PARK.cz + 13.4 };  // 연못 남쪽 소원 연꽃 자리 (−62, 15.4)
export const HEAL_SHELTER = { x: PARK.cx, z: PARK.cz - 21.0 };     // 북쪽 인연의 쉼터 (−62, −19)
export const HEAL_PAVILION = { x: PARK.cx - 21.5, z: PARK.cz };    // 서쪽 치유의 정자 (−83.5, 2)
export const PARK_GUIDE = { x: CHEONWANG.x + 3.7, z: CHEONWANG.z + 4.1, rot: 1.77 };  // 천왕문 안내도 (v3.5.3: 다리 끝 석등에 가리지 않는 남쪽 잔디로 옮기고 다리 쪽을 향해 비스듬히)
export const PARK_LANTERNS = (() => {
  const L = [0.72, 1.42, 2.1, 2.9, 3.38, -2.9, -2.1, -1.42, -0.72]
    .map((a) => [PARK.cx + Math.cos(a) * 18.6, PARK.cz + Math.sin(a) * 18.6, 1.05]);   // v3.9.0: 넓힌 산책로(17.8) 바깥으로
  L.push([CHEONWANG.x + 2.9, CHEONWANG.z + 4.9, 1.05], [CHEONWANG.x + 2.9, CHEONWANG.z - 4.9, 1.05]);
  L.push([-45.4, 5.2, 1.05], [-45.4, -1.2, 1.05]);
  return L;
})();
export const PARK_OBSTACLES = (() => {
  const o = [
    { x: PARK_GUIDE.x, z: PARK_GUIDE.z, r: 0.85 },                         // 천왕문 안내도
    { x: -39.2, z: -1.8, r: 0.55 },                                        // 공원 안내 표지판 (v3.5.3: 문 안쪽 기둥에 가리지 않게 북서쪽 길가로)
    { x: -64.8, z: 18.3, r: 0.45 },                                       // 소원 연꽃 표지석
    { x: HEAL_SHELTER.x, z: HEAL_SHELTER.z, r: 2.3 },                     // 인연의 나무 · 둥근 벤치
    { x: HEAL_SHELTER.x + 4.4, z: HEAL_SHELTER.z + 1.9, r: 0.5 },         // 인연의 쉼터 표지판
    { x: HEAL_PAVILION.x, z: HEAL_PAVILION.z, r: 1.36 },                  // v3.14.0 치유의 정자 관불단(욕불단) 연꽃 수반
    { x: HEAL_PAVILION.x - 3.45, z: HEAL_PAVILION.z, r: 0.78 },           // v3.14.0 정자 뒤편으로 옮긴 돌벤치
    { x: HEAL_PAVILION.x + 3.30, z: HEAL_PAVILION.z - 1.35, r: 0.42 }     // v3.14.0 관불의식 안내판
  ];
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => o.push({ x: HEAL_PAVILION.x + sx * 2.15, z: HEAL_PAVILION.z + sz * 2.15, r: 0.42 })));
  PARK_LANTERNS.forEach(([x, z]) => o.push({ x, z, r: 0.5 }));
  o.push({ x: HEAL_SHELTER.x + 3.05, z: HEAL_SHELTER.z + 3.05, r: 0.7 }, { x: HEAL_SHELTER.x - 3.05, z: HEAL_SHELTER.z + 3.05, r: 0.7 });
  o.push({ x: HEAL_SHELTER.x + 3.05, z: HEAL_SHELTER.z - 3.05, r: 0.7 }, { x: HEAL_SHELTER.x - 3.05, z: HEAL_SHELTER.z - 3.05, r: 0.7 });
  return o;
})();

/* ══════════════════════════════════════════════════════════════════════
   v3.18.0 — 해상 돌다리 · 바다 광장 (일주문 너머 바다 방향)
   일주문(0, 28.6) 정문을 지나 바다(+z)로 곧게 뻗는 넓은 화강암 해상 돌다리와,
   다리 끝 바다 위에 떠 있는 원형 석조 광장(중심 0, 92 · 반지름 18.5m).
   보행 바닥 높이는 본섭 마당과 같은 0m · 파도 명상 데크만 0.12m.
   ══════════════════════════════════════════════════════════════════════ */
export const SEA = {
  apron: { minX: -3.7, maxX: 3.7, z0: 25.3, z1: 29.9 },                       // 일주문 앞 돌마당
  bridge: { half: 3.4, outerHalf: 3.95, z0: 29.9, z1: 74.0 },                // 해상 돌다리 (걸을 수 있는 반폭 3.4m · 난간 포함 3.95m)
  plaza: { cx: 0, cz: 92.0, r: 18.5, walkR: 17.72, rimR: 18.12 },            // 바다 광장 (원형)
  buddha: { x: 0, z: 104.2, r: 4.6, yaw: Math.PI },                          // 해수관음대불 (광장 안쪽 · 바다를 등지고 다리 쪽을 바라본다)
  dharma: { x: -9.4, z: 81.6, r: 2.5, yaw: 1.9 },                            // 달마대사 동상 (v3.18.3: 청동 달마대사 단일 3D 셸 고정 조각상 — 다리에서 올라오는 길을 향해 서 있다)
  lighthouse: { x: 20.6, z: 95.6, padR: 4.15, r: 2.15, yaw: -1.744 },        // 하얀 돌등대 곶 (광장 동쪽 바깥)
  bokchae: { x: -12.9, z: 98.0, r: 3.0, yaw: 2.006 },                        // 복채 점사각 (광장 왼쪽)
  plaqueArc: { r: 16.9, a0: -1.02, a1: -0.32, n: 8 },                        // 소원 목패 난간 (광장 오른쪽 호)
  deck: { minX: -12.1, maxX: -5.3, z0: 103.8, z1: 114.3, y: 0.12 },          // 파도 명상 데크 (바다 끝)
  donation: { x: 12.6, z: 85.2, rot: -1.076 },                               // 바다 복전함
  spawn: { x: 0, z: 80.6 }
};
// 광장 석등 자리 [x, z, 바닥 높이] — 등대 곶 · 다리 어귀 · 데크 어귀
SEA.lanternSpots = [
  [14.41, 97.97, 0], [7.32, 105.77, 0], [-14.66, 86.66, 0], [14.36, 85.9, 0], [-5.2, 76.6, 0], [5.2, 76.6, 0],
  [-12.0, 104.1, SEA.deck.y], [-5.4, 104.1, SEA.deck.y]
];
// v3.18.3 — 해수관음대불 은은한 상향 투광등 자리 (대좌 앞 둘레 4기) · a=정면(+z) 기준 좌우 각도 · r=대불 중심에서의 거리
//   lx·lz = 대불 그룹 로컬 좌표 / x·z = 세계 좌표 (대불 그룹 rotation.y = π → x = bx − lx · z = bz − lz)
SEA.buddhaLamps = [0.22, -0.22, 1.05, -1.05].map((a) => {
  const r = 6.35, lx = Math.sin(a) * r, lz = Math.cos(a) * r;
  return { a, r, lx, lz, x: SEA.buddha.x - lx, z: SEA.buddha.z - lz };
});
// 소원 목패 난간 기둥 자리 [x, z, 각도]
SEA.rackPosts = (() => {
  const A = SEA.plaqueArc, out = [];
  for (let i = 0; i < A.n; i++) {
    const a = A.a0 + (A.a1 - A.a0) * i / (A.n - 1);
    out.push([Math.cos(a) * A.r, SEA.plaza.cz + Math.sin(a) * A.r, a]);
  }
  return out;
})();
/* 해상 광장 장애물 — 일주문 기둥 · 대불 기단 · 달마대사 좌대 · 상향 투광등 · 점사각 · 복전함 · 석등 · 목패 난간 기둥 · 안내판 */
export const SEA_OBSTACLES = [
  { x: -2.5, z: 28.6, r: 0.68 }, { x: 2.5, z: 28.6, r: 0.68 },
  { x: SEA.buddha.x, z: SEA.buddha.z, r: 4.62 },
  { x: SEA.dharma.x, z: SEA.dharma.z, r: 2.48 },
  ...SEA.buddhaLamps.map((l) => ({ x: l.x, z: l.z, r: 0.42 })),
  { x: SEA.bokchae.x, z: SEA.bokchae.z, r: 3.02 },
  { x: SEA.donation.x, z: SEA.donation.z, r: 0.92 },
  ...SEA.lanternSpots.map(([x, z]) => ({ x, z, r: 0.52 })),
  ...SEA.rackPosts.map(([x, z]) => ({ x, z, r: 0.4 })),
  { x: 6.4, z: 79.8, r: 0.55 },        // 광장 입구 안내판 (v3.18.2: 석등 가림 피해 오른쪽 트인 자리로)
  { x: 15.6, z: 90.3, r: 0.55 },       // 등대 곶 안내판 (v3.18.2: 바위·석등 가림 피해 트인 자리로)
  { x: -4.4, z: 100.2, r: 0.5 },       // 소원 목패 난간 안내판 (v3.18.2: 데크 석등 가림 피해 자리로)
  { x: -10.5, z: 103.0, r: 0.42 }      // 파도 명상 데크 안내판 (v3.18.2: 데크 어귀 한쪽으로)
];

/** 해상 돌다리 · 바다 광장 보행 표면 높이 (v3.18.0) — 이 구역 밖이면 null */
export function seaWalkYAt(x, z) {
  if (z < 25.3 || x < -14.5 || x > 26.5) return null;
  const S = SEA, D = S.deck, B = S.bridge, P = S.plaza, A = S.apron, L = S.lighthouse;
  if (x >= D.minX && x <= D.maxX && z >= D.z0 && z <= D.z1) return D.y;
  if (x >= A.minX && x <= A.maxX && z >= A.z0 && z <= A.z1) return 0;
  if (Math.abs(x) <= B.outerHalf && z >= B.z0 - 0.1 && z <= B.z1 + 0.6) return 0;
  if (Math.hypot(x - P.cx, z - P.cz) <= P.r) return 0;
  if (Math.hypot(x - L.x, z - L.z) <= L.padR + 0.45) return 0;
  return null;
}

/** 해상 돌다리 · 바다 광장 보행 판정 (v3.18.0) — 이 구역 밖이면 null (기존 규칙에 맡긴다) */
export function seaCanStandAt(x, z) {
  if (z < 25.3 || x < -14.5 || x > 26.5 || z > 115.0) return null;
  const S = SEA, A = S.apron, B = S.bridge, P = S.plaza, D = S.deck, L = S.lighthouse;
  for (const o of SEA_OBSTACLES) {
    if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return false;
  }
  // 1) 파도 명상 데크 (난간 안쪽)
  if (x >= D.minX + 0.42 && x <= D.maxX - 0.42 && z >= D.z0 - 0.05 && z <= D.z1 - 0.45) return true;
  // 2) 일주문 앞 돌마당
  if (x >= A.minX + 0.15 && x <= A.maxX - 0.15 && z >= A.z0 - 0.02 && z <= A.z1 + 0.02) return true;
  // 3) 해상 돌다리 (난간 안쪽 반폭 3.4m) — 일주문 앞마당·광장과 겹쳐 이어진다
  if (Math.abs(x) <= B.half && z >= 25.3 && z <= B.z1 + 0.6) return true;
  // 4) 바다 광장 (바깥 돌난간 안쪽 원)
  if (Math.hypot(x - P.cx, z - P.cz) <= P.walkR) return true;
  // 5) 하얀 돌등대 곶 마당 — 등대 탑 · 오두막 자리는 막는다
  const dl = Math.hypot(x - L.x, z - L.z);
  if (dl <= L.padR - 0.25) {
    if (dl <= L.r + 0.55) return false;
    const cs = Math.cos(L.yaw), sn = Math.sin(L.yaw);
    const dx = x - L.x, dz = z - L.z;
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    if (lx >= 1.05 && lx <= 5.35 && Math.abs(lz) <= 1.9) return false;
    return true;
  }
  return false;
}


/* ══════════ v3.14.8 — 앉아있기: 앉을 수 있는 돌벤치 자리 ══════════
   법당 방석(제1·2·3대웅전 64·40·40석 + 입상 광장 기도 방석 8석)은 world.cushions 가 관리하고,
   여기에는 법당 밖에서 앉을 수 있는 돌벤치 자리만 둔다.
   y 는 아바타를 앉히는 높이(벤치 윗면 − 0.21 · 인연의 쉼터 앉기 연출과 같은 기준) · facing 은 앉아 바라보는 방향. */
export const SIT_BENCHES = (() => {
  const SH = HEAL_SHELTER, PV = HEAL_PAVILION;
  const out = [];
  // 1) 인연의 쉼터 작은 돌벤치 4기 — 나무(쉼터 중심)를 바라보며 앉는다 (벤치 윗면 0.45 → 앉는 높이 0.24)
  [[3.05, 3.05], [-3.05, 3.05], [3.05, -3.05], [-3.05, -3.05]].forEach(([ox, oz], i) => {
    const bx = SH.x + ox, bz = SH.z + oz;
    const len = Math.hypot(ox, oz) || 1;
    const fx = -ox / len, fz = -oz / len;
    out.push({ id: `shelter-bench-${i + 1}`, kind: 'bench', x: bx + fx * 0.14, z: bz + fz * 0.14, y: 0.45 - 0.21, facing: Math.atan2(fx, fz), maxDist: 1.5 });
  });
  // 2) 치유의 정자 뒤편 돌벤치 (정자 서쪽 · 길이 2.6m) — 관불단(정자 +x)을 바라본다 (윗면 0.50 → 0.29)
  [-0.62, 0.62].forEach((oz, i) => {
    out.push({ id: `pavilion-bench-${i + 1}`, kind: 'bench', x: PV.x - 3.45 + 0.10, z: PV.z + oz, y: 0.50 - 0.21, facing: Math.PI / 2, maxDist: 1.55 });
  });
  // 3) 해돋이 전망대 돌벤치 (83.6, -6.6) — 해돋이 전망 포토존 쪽을 바라본다 (윗면 HILL.H + 0.51 → HILL.H + 0.30)
  {
    const bx = 83.6, bz = -6.6;
    const dx = PHOTO_SPOT.x - bx, dz = PHOTO_SPOT.z - bz, len = Math.hypot(dx, dz) || 1;
    const fx = dx / len, fz = dz / len;
    out.push({ id: 'lookout-bench', kind: 'bench', x: bx + fx * 0.5, z: bz + fz * 0.5, y: HILL.H + 0.30, facing: Math.atan2(fx, fz), maxDist: 1.35 });
  }
  // 4) v3.18.0 — 파도 명상 데크 방석 3석 (바다 +z 를 바라본다 · 방석 윗면 0.22 → 앉는 높이 0.01)
  [[-10.7, 112.3], [-8.7, 112.9], [-6.7, 112.3]].forEach(([x, z], i) => {
    out.push({ id: `sea-deck-${i + 1}`, kind: 'bench', x, z, y: SEA.deck.y + 0.10 - 0.21, facing: 0, maxDist: 1.35 });
  });
  return out;
})();

/** 인연의 쉼터 둥근 돌벤치 — 플레이어 쪽 가장 가까운 둘레 위치 (윗면 0.51 → 앉는 높이 0.30) · 나무를 바라본다 */
export function shelterRingSeat(px, pz) {
  const SH = HEAL_SHELTER;
  const dx = px - SH.x, dz = pz - SH.z;
  if (Math.hypot(dx, dz) <= 1.2) return null;
  const a = Math.atan2(dz, dx);
  const x = SH.x + Math.cos(a) * 2.3, z = SH.z + Math.sin(a) * 2.3;
  return { id: 'shelter-ring-bench', kind: 'bench', x, z, y: 0.51 - 0.21, facing: Math.atan2(SH.x - x, SH.z - z), maxDist: 1.75 };
}

/** 플레이어 근처에서 앉을 수 있는 돌벤치 자리 (없으면 null) */
export function nearestSitBench(px, pz) {
  let best = null, bd = Infinity;
  const ring = shelterRingSeat(px, pz);
  if (ring) {
    const d = Math.hypot(px - ring.x, pz - ring.z);
    if (d <= ring.maxDist) { bd = d; best = ring; }
  }
  for (const b of SIT_BENCHES) {
    const d = Math.hypot(px - b.x, pz - b.z);
    if (d <= b.maxDist && d < bd) { bd = d; best = b; }
  }
  return best;
}

/** 앉아있는 다른 참배객의 높이 보정 — 돌벤치 자리면 벤치에 앉은 높이에서 지면 높이를 뺀 값을 돌려준다 (방석은 groundHeightAt 이 이미 윗면) */
export function sitSeatOffsetAt(x, z) {
  let y = null;
  const ring = shelterRingSeat(x, z);
  if (ring && Math.hypot(x - ring.x, z - ring.z) <= 0.6) y = ring.y;
  for (const b of SIT_BENCHES) {
    if (Math.hypot(x - b.x, z - b.z) <= 0.6 && (y == null || b.y > y)) y = b.y;
  }
  if (y == null) return 0;
  return Math.max(0, y - groundHeightAt(x, z));
}

/* ══════════════════════════════════════════════════════════════════════
   v3.15.0 — 뒷산 다보산 : 다보산 길 산문 · 연등 오솔길 · 중간 폭포 · 정상 다보탑 광장 · 마애여래불
   · 대표님 사진(「만남의 공간」 안내판이 왼쪽에 보이고 분홍 꽃나무·소나무 너머 북쪽 바다를 바라보는 자리)의
     평지 끝자락에 산문 「다보산 길」을 세우고, 그 너머 바다 위로 솟은 뒷산을 연등 오솔길(44단 돌계단 · 10.56m)로 올라
     정상의 원형 석축 광장(다보탑)과 동쪽 바위 절벽의 마애여래불에 이른다.
   · 지형 높이·보행 판정은 모두 순수 함수(daboGroundAt / daboCanStandAt)가 계산하고 groundHeightAt · canStand 가
     기존 규칙보다 먼저 불러 쓴다. 새 PointLight 는 0개 — 야간 발광은 emissive · 빛 콘 · 빛망울(스프라이트·Points)로만 만든다. */
export const DABO = {
  x: -49.5, z: -51.0,               // 다보탑 광장 중심
  r: 12.0,                          // v3.15.1: 광장 석판 반지름 (8.5 → 12.0 — 동쪽 마애불 참배 마당과 한 덩어리 통합 광장)
  wallInset: 0.24, wallT: 0.46, wallH: 0.78,   // 가장자리 낮은 돌담 (경계 안쪽 0.24m 중심)
  walkInset: 0.62,                  // 걸을 수 있는 한계 (경계 안쪽 0.62m — 돌담 안쪽)
  y: 10.56,                         // 광장 바닥 높이 (돌계단 44단 × 0.24m)
  pagodaR: 5.3,                     // 다보탑 기단·사방 계단 장애 반지름
  tapdolR: 8.2,                     // v3.15.1: 탑돌이 도는 반지름 (6.6 → 8.2 — 넓어진 광장에 맞춰 시원하게)
  gapS: { ang: 135, half: 15 },     // 남서쪽 오솔길 입구 (각도 도)
  // v3.15.1: 마애불 참배 마당(타원 ∩ 동쪽 절단선 east) — 원형 광장과 스무스 유니온(k = 필렛)
  court: { cx: -37.0, cz: -48.2, rx: 4.4, rz: 5.6, east: -33.35, k: 2.4 },
  plazaPivot: { x: -41.0, z: -48.8 },   // 광장 경계 방사 표본 중심 (원형 광장·참배 마당 안쪽 공통점)
  // v3.15.1: 넓어진 광장 가장자리 석등 6기 (남서 입구 좌우 2기 + 광장 둘레 4기)
  lanterns: [[-45.76, -40.71], [-53.78, -40.92], [-59.58, -46.72], [-59.65, -55.10], [-53.60, -61.15], [-44.03, -60.48]],
  hillR: 27.5, hillD0: 19.4, hillTop: 12.7,        // 산 지형: 발끝 반지름 · 높이 0 되는 반지름 · 꼭대기 시작 반지름 (넓어진 광장 뒤로 0.7m)
  gate: { x: -47.4, z: -24.0, half: 2.55, postR: 0.5, lanterns: [[-50.9, -22.35], [-43.9, -22.35]], sign: { x: -45.4, z: -21.8, rot: 0.10 } },
  waterfall: { x0: -64.95, z: -37.55, poolX: -63.6, poolZ: -37.55, poolRx: 1.25, poolRz: 1.62, topY: 10.3, waterY: 6.05, halfW: 0.82 },
  maae: {
    cx: -37.0, cz: -48.2, rx: 4.4, rz: 5.6, y: 10.56, rise: 0.5,
    terrace: { x0: -36.3, x1: -33.4, hz: 3.0 },     // 제단 단 (z −51.2 ~ −45.2)
    steps: { x0: -37.5, x1: -36.3, hz: 1.5 },       // 제단 앞 짧은 돌계단 3단
    table: { x: -34.75, z: -48.2, hz: 1.35 },
    stand: { x: -36.05, z: -48.2 },                 // 기원 삼배 자리 (제단 앞)
    buddha: { x: -33.5, z: -48.31 },                // 마애여래좌상 (동쪽 절벽에서 서쪽 광장을 굽어본다 · v3.15.2 누끼 사진 릴리프)
    halo: { x: -33.58, y: 16.008, z: -48.664, r: 2.277 }, // 광배 중심 (world · v3.15.2: 사진 속 불꽃·연화 광배 원에 정확히 대응)
    pots: [[-35.85, -49.85], [-35.85, -46.55], [-35.72, -49.25]]   // v3.15.1: 꽃 공양 화분 3기 (제단 앞 단 위)
  },
  ribbons: [                                        // 오색 소원 리본 소나무 4그루 — v3.15.1: 광장 가장자리 바깥(돌담 너머)으로 재배치
    { x: -62.9, z: -51.0, s: 1.12, ph: 0.3 },
    { x: -61.73, z: -56.7, s: 1.0, ph: 1.7 },
    { x: -52.97, z: -63.94, s: 1.06, ph: 2.9 },
    { x: -46.71, z: -37.89, s: 0.94, ph: 4.1 }
  ]
};

/* 오솔길 — [구간 종류, x0, z0, x1, z1, y0, y1, 반폭] : 'p' 입구 길 · 's' 계단 · 'f' 계단참 */
export const DABO_TRAIL = [
  ['p', -47.4, -22.6, -50.45, -29.65, 0, 0, 1.35],
  ['s', -50.45, -29.65, -51.14, -33.59, 0, 1.92, 1.12],
  ['f', -51.14, -33.59, -52.36, -34.29, 1.92, 1.92, 1.40],
  ['s', -52.36, -34.29, -59.86, -34.29, 1.92, 5.52, 1.12],
  ['f', -59.86, -34.29, -60.82, -35.25, 5.52, 5.52, 1.46],
  // v3.15.1: 넓어진 광장(반지름 12.0) 남서 입구(134°)까지 이어 오르도록 마지막 구간을 다시 놓았다 (44단 · 연등 120기 유지: 9단 + 계단참 + 12단)
  // — 마지막 단이 광장 경계(반지름 12.0)에서 정확히 광장 높이(10.56m)에 닿아 단차 없이 이어진다
  ['s', -60.82, -35.25, -61.237, -38.845, 5.52, 7.68, 1.12],
  ['f', -61.237, -38.845, -60.37, -39.743, 7.68, 7.68, 1.36],
  ['s', -60.37, -39.743, -57.836, -42.368, 7.68, 10.56, 1.18]
];

/* 다보산 구역 안내 표지·기둥 장애물 (산문 기둥 · 석등 · 표지판 · 광장 석등 · 꽃 화분) */
export const DABO_OBSTACLES = (() => {
  const G = DABO.gate, o = [];
  [-1, 1].forEach((sd) => o.push({ x: G.x + sd * G.half, z: G.z, r: 0.62 }));
  G.lanterns.forEach(([x, z]) => o.push({ x, z, r: 0.55 }));
  o.push({ x: G.sign.x, z: G.sign.z, r: 0.5 });
  DABO.lanterns.forEach(([x, z]) => o.push({ x, z, r: 0.64 }));
  DABO.maae.pots.forEach(([x, z]) => o.push({ x, z, r: 0.36 }));      // v3.15.1: 제단 앞 꽃 공양 화분
  return o;
})();

/** v3.15.1 — 통합 광장 경계의 부호 있는 거리(음수 = 광장 안). 원형 광장(다보탑)과 동쪽 마애불 참배 마당(타원 · 동쪽 절단선)의 스무스 유니온 */
export function daboPlazaSDF(x, z) {
  const P = DABO, c = P.court;
  const dA = Math.hypot(x - P.x, z - P.z) - P.r;
  const eb = (Math.hypot((x - c.cx) / c.rx, (z - c.cz) / c.rz) - 1) * Math.min(c.rx, c.rz);
  const dB = Math.max(eb, x - c.east);               // 동쪽은 제단·절벽 뒤로 더 나가지 않게 자른다
  const k = c.k;
  const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (dB - dA) / k));
  return dB * (1 - h) + dA * h - k * h * (1 - h);
}

/** 광장 안쪽 판정 — inset 만큼 가장자리에서 들어온 곳(기본 0.62 = 돌담 안쪽 통행 한계). 남서 입구는 돌담 구간도 트여 있다 */
export function daboPlazaInside(x, z, inset = DABO.walkInset) {
  const s = daboPlazaSDF(x, z);
  if (s <= -inset) return true;
  if (inset < 0.5 && s <= 0.02) {
    const ang = Math.atan2(z - DABO.z, x - DABO.x) * 180 / Math.PI;
    return Math.abs(ang - DABO.gapS.ang) <= DABO.gapS.half;
  }
  return false;
}

/** 광장 중심(plazaPivot)에서 각도 th 방향으로 광장 경계(sdf = target)까지의 점 — 경계 표본·옹벽·돌담·석판 바닥에 쓴다 */
export function daboEdgePoint(th, target = 0) {
  const P = DABO.plazaPivot;
  let lo = 0.2, hi = 26;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (daboPlazaSDF(P.x + Math.cos(th) * mid, P.z + Math.sin(th) * mid) < target) lo = mid; else hi = mid;
  }
  const r = (lo + hi) / 2;
  return [P.x + Math.cos(th) * r, P.z + Math.sin(th) * r];
}

/** 오솔길 위 가장 가까운 점 — { y, d, leg, i, t } (d = 중심선까지 거리) */
export function daboTrailNearest(x, z) {
  let best = null, bd = Infinity;
  for (let i = 0; i < DABO_TRAIL.length; i++) {
    const L = DABO_TRAIL[i];
    const dx = L[3] - L[1], dz = L[4] - L[2];
    const l2 = dx * dx + dz * dz;
    let t = ((x - L[1]) * dx + (z - L[2]) * dz) / l2;
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
    const px = L[1] + dx * t, pz = L[2] + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < bd) { bd = d; best = { y: L[5] + (L[6] - L[5]) * t, d, leg: L, i, t }; }
  }
  return best;
}

/** 다보산 산 지형의 자연 높이 (발끝에서 바다로 잠긴다) */
export function daboHillNat(x, z) {
  const dx = x - DABO.x, dz = z - DABO.z;
  const d = Math.hypot(dx, dz);
  const th = Math.atan2(dz, dx);
  const Rf = DABO.hillR * (1 + 0.05 * Math.sin(th * 5 + 0.7) + 0.03 * Math.sin(th * 9 + 2.1));
  const D0 = DABO.hillD0, HT = DABO.y - 0.5;
  let h;
  if (d <= DABO.hillTop) h = HT;
  else if (d <= D0) { const t = (d - DABO.hillTop) / (D0 - DABO.hillTop); h = HT * Math.pow(1 - t, 1.16); }
  else if (d < Rf) { const u = (d - D0) / (Rf - D0); h = -15.5 * Math.pow(u, 1.24); }
  else h = -15.5;
  // 바위 비탈의 굴곡 (꼭대기·발끝에서는 0)
  const env = Math.sin(Math.PI * Math.max(0, Math.min(1, (d - DABO.hillTop) / (Rf - DABO.hillTop))));
  h += (Math.sin(x * 0.63 + 1.1) * Math.cos(z * 0.51 + 0.4) + 0.6 * Math.sin(x * 1.37 + z * 0.83)) * 0.55 * env;
  return h;
}

/** 다보산 지형 메시 높이 — 산 자연 높이를 오솔길 테라스(계단 자리)로 깎아 이어 붙인다 */
export function daboMeshHeight(x, z) {
  const nat = daboHillNat(x, z);
  const nt = daboTrailNearest(x, z);
  const hw = nt.leg[7];
  const cut = nt.y - 0.42;
  const k = Math.max(0, Math.min(1, (nt.d - (hw + 0.55)) / 6.2));
  const s = k * k * (3 - 2 * k);
  let h = cut + (nat - cut) * s;
  // v3.15.1: 통합 광장(원형 광장 + 마애불 참배 마당) 석판 밑은 석판 아랫면(H − 0.5)을 넘지 않는다
  if (daboPlazaSDF(x, z) <= 0.12) h = Math.min(h, DABO.y - 0.5);
  return h;
}

/** 마애불 제단 단·계단 높이 (마당 바닥 기준) */
function daboMaaeStepY(x, z) {
  const m = DABO.maae;
  if (Math.abs(z - m.cz) > m.steps.hz) return m.y;
  if (x >= m.steps.x0 && x < m.terrace.x0) {
    const k = Math.min(3, Math.ceil((x - m.steps.x0) / ((m.terrace.x0 - m.steps.x0) / 3) - 1e-6));
    return m.y + (m.rise / 3) * k;
  }
  return m.y;
}

/** 다보산 보행 표면 높이 (걸을 수 있는 곳이 아니면 null) */
export function daboWalkYAt(x, z) {
  const P = DABO, m = P.maae;
  // 1) 마애불 제단 단 · 앞 계단 (통합 광장 동쪽 참배 마당 위에 솟은 단)
  if (x >= m.steps.x0 && x <= m.terrace.x1 && Math.abs(z - m.cz) <= m.terrace.hz) {
    if (x >= m.terrace.x0) return m.y + m.rise;
    if (Math.abs(z - m.cz) <= m.steps.hz) return daboMaaeStepY(x, z);
  }
  // 2) 통합 광장 (원형 광장 + 참배 마당이 빈틈없이 같은 높이) — 남서 입구 돌담 구간도 광장 높이
  if (daboPlazaInside(x, z, 0)) return P.y;
  // 3) 오솔길 (입구 길 · 계단 · 계단참)
  const nt = daboTrailNearest(x, z);
  if (nt.d <= nt.leg[7]) return nt.y;
  return null;
}

/** 다보산 구역 지형 높이 (groundHeightAt 용) — 걸을 수 있는 곳은 표면, 그 밖은 0.5m 넘는 산비탈만 */
export function daboGroundAt(x, z) {
  if (x > -27) return null;
  const wy = daboWalkYAt(x, z);
  if (wy !== null) return wy;
  const h = daboMeshHeight(x, z);
  return h > 0.5 ? h : null;
}

/** 다보산 구역 보행 판정 — null 이면 다보산 구역 밖(기존 규칙에 맡긴다) */
export function daboCanStandAt(x, z) {
  if (x > -27) return null;
  const P = DABO, m = P.maae;
  for (const o of DABO_OBSTACLES) {
    const dx = x - o.x, dz = z - o.z;
    if (dx * dx + dz * dz < o.r * o.r) return false;
  }
  // 1) 마애불 제단 단 · 앞 계단 (제단 상은 통행 불가 · 앞쪽 단만 오른다)
  if (x >= m.steps.x0 - 0.05 && x <= m.terrace.x1 && Math.abs(z - m.cz) <= m.terrace.hz) {
    if (x >= m.terrace.x0 - 0.02) {
      if (Math.abs(x - m.table.x) < 0.66 && Math.abs(z - m.table.z) < m.table.hz + 0.15) return false;      // 제단 상 장애
      return true;
    }
    if (Math.abs(z - m.cz) <= m.steps.hz + 0.05) return true;                                             // 제단 앞 계단
  }
  // 2) 통합 광장 (돌담 안쪽 · 남서 입구 돌담 구간 통과) — 다보탑 기단·계단은 막힘
  if (daboPlazaInside(x, z)) {
    if (Math.hypot(x - P.x, z - P.z) <= P.pagodaR) return false;
    return true;
  }
  // 3) 오솔길 (입구 길 · 계단 · 계단참)
  const nt = daboTrailNearest(x, z);
  if (nt.d <= nt.leg[7]) return true;
  return null;
}

/* v3.5.0: 다리 상판·난간 안쪽·어귀 통로 위로 바위·지형이 침범하지 않도록 비울 구역 판정.
   모든 다리(BRIDGE1~4) 축에서 outerHalf + 4.2m 안쪽은 가장자리 바위를 놓지 않는다. */
const BRIDGE_CLEAR_ZONES = [
  [BRIDGE.x0, BRIDGE.z, BRIDGE.x1, BRIDGE.z, BRIDGE.outerHalf + 4.2],
  [BRIDGE2.x0, BRIDGE2.z, BRIDGE2.x1, BRIDGE2.z, BRIDGE2.outerHalf + 4.2],
  [BRIDGE3.x, BRIDGE3.z0, BRIDGE3.x, BRIDGE3.z1, BRIDGE3.outerHalf + 4.2],
  [BRIDGE4.x0, BRIDGE4.z, BRIDGE4.x1, BRIDGE4.z, BRIDGE4.outerHalf + 4.2]
];
export function nearBridgeCorridor(x, z, pad = 0) {
  for (const [x0, z0, x1, z1, hw] of BRIDGE_CLEAR_ZONES) {
    const dx = x1 - x0, dz = z1 - z0;
    const l2 = dx * dx + dz * dz;
    let t = ((x - x0) * dx + (z - z0) * dz) / l2;
    t = Math.max(0, Math.min(1, t));
    const px = x0 + dx * t, pz = z0 + dz * t;
    if (Math.hypot(x - px, z - pz) < hw + pad) return true;
  }
  return false;
}

/* 산언덕 꼭대기 장애물 (소원 돌탑 · 전망 표지석 · 돌벤치 · 석등) — v3.11.0 확장 광장에 맞춰 재배치 */
export const HILL_OBSTACLES = [
  { x: STONE_TOWER.x, z: STONE_TOWER.z, r: 1.15 },
  { x: 80.5, z: -4.6, r: 0.55 },          // 해돋이 전망 표지석
  { x: 83.6, z: -6.6, r: 0.85 },          // 전망대 돌벤치
  { x: 80.4, z: -1.0, r: 0.5 },           // 해탈문 안쪽 북쪽 석등
  { x: 80.4, z: 4.0, r: 0.5 },            // 해탈문 안쪽 남쪽 석등
  { x: 87.2, z: -12.6, r: 0.5 },          // v3.14.6: 소원 돌탑 북쪽 석등 — (86.2,-8.2)에서 옮김(돌탑 연출 카메라 가림 방지) · 0.57m 겹쳐 있던 중복 석등(80.8,4.4) 정리
  { x: 94.4, z: 14.4, r: 0.5 }, { x: 104.5, z: 12.6, r: 0.5 },      // 남쪽 난간가 석등
  { x: 113.0, z: -8.5, r: 0.5 }, { x: 113.0, z: 3.5, r: 0.5 },      // 제3대웅전 동쪽(뒤) 석등
  { x: 79.8, z: -3.6, r: 0.45 }, { x: 84.2, z: 12.6, r: 0.45 },      // 산언덕 안내 표지판
  { x: 87.0, z: 14.2, r: 0.45 },                                    // 12지신 광장 다리 어귀 표지판
  // 해탈문 2단 석조 기단 (좌우 페데스탈: z 1.5±[2.2, 4.0] · x GATE3.x±[0.45, 2.2])
  { x: 77.15, z: -1.6, r: 0.9 }, { x: 77.6, z: -1.6, r: 0.9 }, { x: 78.05, z: -1.6, r: 0.9 },
  { x: 77.15, z: 4.6, r: 0.9 }, { x: 77.6, z: 4.6, r: 0.9 }, { x: 78.05, z: 4.6, r: 0.9 }
];

/* 제2대웅전 방석 — 좌우 4열 × 5행 (가운데 통로 · 40석) */
export const CUSHION_GRID2 = {
  rows: 5, cols: 4,
  rowStartZ: -4.4, rowGap: 1.45,
  colX: [2.3, 4.0, 5.7, 7.4], cx: 39,
  y: 0.9
};

/* ── 부처님 입상 광장 (v3.3.1) — 계단식 석조 기단 + 연화대좌 + 기도 자리 ──
   STATUE_PED: 입상 기단 중심과 회전(로컬 +Z = 입상이 바라보는 광장 방향)
   PRAY_ROWS/COLS: 기단 앞 기도 방석 8석의 로컬 배치(전진 거리 lz × 좌우 lx) */
export const STATUE_PED = { x: 44, z: 9.5, ry: -1.98 };
export const PRAY_ROWS = [6.55, 7.85];
export const PRAY_COLS = [-1.95, -0.65, 0.65, 1.95];
export const PRAY_RUG = { lz: 7.2, hw: 2.85, hd: 1.5 };
export const PRAY_CUSHION_TOP = 0.165;
export const PRAY_CUSHIONS = (() => {
  const c = Math.cos(STATUE_PED.ry), s = Math.sin(STATUE_PED.ry);
  const out = [];
  PRAY_ROWS.forEach((lz, r) => PRAY_COLS.forEach((lx, k) => {
    out.push({
      id: `pray-${String(r * PRAY_COLS.length + k + 1).padStart(2, '0')}`,
      index: 200 + r * PRAY_COLS.length + k,
      lx, lz, row: r, kind: 'pray',
      x: STATUE_PED.x + lx * c + lz * s,
      z: STATUE_PED.z - lx * s + lz * c,
      y: 0, floorY: 0,
      facing: STATUE_PED.ry + Math.PI     // 입상을 바라보는 방향
    });
  }));
  return out;
})();
/** 입상 앞 기도 방석 위인지 (방석 회전을 반영한 로컬 판정) */
export function prayCushionAt(x, z, tol = 0.46) {
  for (const c of PRAY_CUSHIONS) {
    const dx = x - c.x, dz = z - c.z;
    const cs = Math.cos(c.facing), sn = Math.sin(c.facing);
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    if (Math.abs(lx) <= tol && Math.abs(lz) <= tol) return c;
  }
  return null;
}

/* 불전함 위치 — 제1대웅전 안 · 부처님 입상 광장(기도 자리 옆) · 제2대웅전 앞 · 제3대웅전 안 */
export const DONATION_BOXES = [
  { id: 'hall1', x: 4.7, z: -17.2, y: 0.9, rot: -0.3, scale: 1.45, label: '제1대웅전' },
  { id: 'statue', x: 35.9, z: 10.1, y: 0, rot: 2.73, scale: 0.85, label: '부처님 입상 앞' },
  { id: 'hall2', x: 43.3, z: -1.35, y: 0.86, rot: 0, scale: 1.05, label: '제2대웅전' },
  { id: 'hall3', x: HALL3.donate.x, z: HALL3.donate.z, y: HALL3.floorY, rot: -Math.PI / 2, scale: 1.45, label: '제3대웅전' },
  // v3.18.0 — 해상 광장 바다 복전함 (기존 불전함 공양과 같은 흐름 · 앞면 +z 로컬이 광장 안쪽을 본다)
  { id: 'sea', x: 12.6, z: 85.2, y: 0, rot: -1.076, scale: 1.45, label: '해상 광장' }
];

/* 섬 광장의 장애물 (석조 기단 · 불전함 · 석등 · 표지판) */
export const ISLAND_OBSTACLES = [
  { x: 44, z: 9.5, r: 5.05 },                                  // 부처님 입상 계단식 기단
  { x: 35.9, z: 10.1, r: 0.72 },                               // 입상 광장 불전함 (v3.11.0: 참배 매트 오른쪽으로 옮기고 축소)
  { x: 43.3, z: -1.35, r: 0.70 },                              // 제2대웅전 앞 불전함 (v3.11.0: 다리 입구에서 비켜 법당 앞 porch 로)
  { x: 31.8, z: 8.2, r: 0.62 }, { x: 49.6, z: 10.8, r: 0.62 },   // 광장 석등
  { x: 47.3, z: 14.4, r: 0.62 }, { x: 40.5, z: 14.3, r: 0.62 },
  { x: 32.2, z: 0.6, r: 0.62 }, { x: 46.4, z: 0.6, r: 0.62 },      // 제2대웅전 앞 석등
  { x: 24.0, z: 3.7, r: 0.52 },                                 // 섬 입구 표지판
  { x: 53.5, z: 4.7, r: 0.65 }, { x: 53.0, z: 6.9, r: 0.7 },   // 소원 연못 거북·복주머니 석상
  { x: 47.5, z: 5.0, r: 0.45 }                                 // 소원 연못·제3대웅전 가는 길 표지판 (v3.11.0: 다리 어귀에서 비킴)
];

/* ── v3.8.0: 공양품점(법물점) — 제1대웅전 앞마당 남동쪽 모서리의 기와 한옥 상점 ──
   로컬 +z 가 정면(세계 −x · 마당 안쪽), 로컬 +x 가 세계 +z(남쪽) — ry = −π/2 (제3대웅전과 같은 방식).
   연못(8.2, 5.6 · rx3.2 rz2.35) 남쪽 · 마당 동쪽 모서리라 기존 다리·건물·보행 동선과 겹치지 않는다. */
export const SHOP = {
  x: 9.75, z: 11.45, ry: -Math.PI / 2,
  w: 4.9, d: 3.0,                     // 로컬 x 폭(세계 z) · 로컬 z 깊이(세계 x)
  door: { x: 8.15, z: 11.45 },        // 상점 앞문(정면 가운데) — 프롬프트·자동 열림 기준점
  promptR: 4.4,                       // 이 안에 들어오면 상점 안내 프롬프트
  openR: 1.45,                        // 정문 앞 이 거리 안이면 상점 시트 자동 열림
  sign: { x: 8.25, z: 14.5, ry: -2.4 },          // 안내판 (상점 남서쪽 잔디)
  attendee: { x: 6.6, z: 12.3, rot: -2.2 }        // 상점 안내 도반
};
SHOP.door.x = SHOP.x - 1.6;
SHOP.door.z = SHOP.z;
export const SHOP_OBSTACLES = [
  { x: SHOP.x, z: SHOP.z, r: 2.55 },              // 건물 + 진열대 (앞 카운터 포함)
  { x: 7.9, z: 8.7, r: 0.8 },                     // 기단 북서쪽 모서리
  { x: SHOP.sign.x, z: SHOP.sign.z, r: 0.8 }      // 안내판
];

/* ── v3.9.0: 야외 공양단(향·꽃·차 올리기) — 제1대웅전 앞마당 남서쪽, 산책로 왼편의 석재·목재 제단 ──
   로컬 +z 가 정면(세계 +x · 산책로 쪽) — ry = +π/2.
   범종각(기단 z 2.3~6.5) 남쪽 · 마당 남쪽 테두리(z 12.95) 앞 · 산책로(x ±2.35) 왼쪽으로 겹치지 않는 자리. */
export const ALTAR = {
  x: -5.4, z: 9.6, ry: Math.PI / 2,
  promptR: 3.3,                       // 이 안에 들어오면 공양단 프롬프트
  sign: { x: -7.6, z: 12.15, ry: 2.35 },   // 안내판 (공양단 남서쪽 — 산책로에서 읽히게)
  kinds: ['incense', 'flower', 'tea'],
  merit: 10, dailyBonus: 15
};
export const ALTAR_OBSTACLES = [
  { x: ALTAR.x, z: ALTAR.z, r: 1.55 },           // 공양단 본체(기단 포함)
  { x: ALTAR.sign.x, z: ALTAR.sign.z, r: 0.72 }  // 안내판
];
/* v3.10.1 — 야외 공양단 3D 연출: 공양물이 놓이는 자리(세계 좌표 · 제단 상판 y≈1.01)와 아바타가 서는 자리.
   로컬(lx, lz) → 세계 x = ALTAR.x + lz, 세계 z = ALTAR.z − lx (ry = +π/2). */
export function altarSpotWorld(lx, lz, y) { return { x: ALTAR.x + lz, z: ALTAR.z - lx, y }; }
export const ALTAR_SHOW_SPOTS = {
  censer: altarSpotWorld(0, -0.12, 1.74),      // 청동 향로 위 향 세 자루 끝
  lotus: altarSpotWorld(-0.98, -0.08, 1.58),   // 연꽃 꽃병
  chrys: altarSpotWorld(0.98, -0.08, 1.58),    // 국화 꽃병
  tea: altarSpotWorld(0.86, 0.52, 1.14),       // 찻잔 올림대
  stand: altarSpotWorld(0.55, 1.58, 0)         // 아바타가 서는 자리 (제단 정면 앞 · 약간 오른쪽)
};

/* ── v3.10.1: 야외 공양단 뒤 포대화상(미륵보살 좌상) — 공양단 바로 너머(서쪽)에 모셔 참배객을 환히 맞이한다 ──
   로컬 +z 가 정면(세계 +x · 공양단·참배객 쪽) — ry = +π/2.  사진 크롭 1323×1124 비율. */
export const HOTEI = {
  x: -8.72, z: 9.6, ry: Math.PI / 2,
  w: 3.30, h: 3.30 * 1124 / 1323,     // 3.30 × 2.803m
  depthFront: 0.50, depthBack: 0.60,
  headU: 0.412, headV: 0.828, haloR: 0.60,
  daisTop: 1.06, daisW: 4.05, daisD: 2.4,
  obstacleR: 2.2
};

/* ── v3.9.0: 사찰 공양간(다실·쉼터) — 산책로 오른편(동쪽)의 따뜻한 한옥 건물 ──
   로컬 +z 가 정면(세계 −x · 산책로 쪽) — ry = −π/2 (공양품점과 같은 방식).
   마당(남쪽 테두리 z 12.95) 아래 · 공양품점 안내판(8.25, 14.5) 남쪽 · 해안 절벽 안쪽. */
export const REST = {
  x: 8.95, z: 18.9, ry: -Math.PI / 2,
  w: 5.5, d: 3.8,                      // 로컬 x 폭(세계 z) · 로컬 z 깊이(세계 x)
  front: 5.85,                         // 툇마루 앞 끝(세계 x)
  door: { x: 5.55, z: 18.9 },          // 상호작용 기준점(툇마루 앞 가운데)
  promptR: 3.6,
  sign: { x: 3.35, z: 16.1, ry: -1.92 },        // 안내판 (쉼터 북서쪽 — 산책로에서 보이는 길가)
  attendee: { x: 6.65, z: 20.35, rot: 2.5 }     // 공양간 도반 (툇마루 남쪽 앞)
};
export const REST_AREA = { minX: 2.0, maxX: 5.3, minZ: 15.9, maxZ: 21.9 };   // 공양간 앞마당 (산책로와 이어짐 · 디딤돌 앞까지)
export const REST_OBSTACLES = [
  { x: REST.sign.x, z: REST.sign.z, r: 0.66 },   // 안내판
  { x: 5.5, z: 16.35, r: 0.5 },                  // 앞마당 석등 (북)
  { x: 5.5, z: 21.45, r: 0.5 }                   // 앞마당 석등 (남)
];

/* ── v3.10.1: 사찰 공양간 3D 연출 좌석 — 아바타가 앉아 연잎차·공양·쉼을 행하는 자리 ──
   lx·lz 는 restGroup 로컬 좌표 (세계 x = REST.x − lz, 세계 z = REST.z + lx).
   y 는 방석 윗면 높이. facing 은 앉아서 바라보는 방향(monk.group.rotation.y = rot · 전방 = (sin rot, cos rot)). */
export const REST_SEATS = {
  tea:  { lx: 0, lz: 1.02, y: 0.53, facing: Math.PI / 2 },        // 다과상 앞 방석 — 건물 안에서 다과상(세계 +x)을 바라봄
  bowl: { lx: 0, lz: 1.02, y: 0.53, facing: Math.PI / 2 },        // 같은 자리 — 공양 한 상
  rest: { lx: -1.55, lz: 2.42, y: 0.56, facing: -Math.PI / 2 }    // 툇마루 북쪽 방석 — 마당(세계 −x)을 바라봄
};
export function restSeatWorld(kind) {
  const s = REST_SEATS[kind] || REST_SEATS.tea;
  return { x: REST.x - s.lz, z: REST.z + s.lx, y: s.y, facing: s.facing, lx: s.lx, lz: s.lz };
}

/* ── v3.9.0: 광장 공동 발원 — 제1대웅전 앞마당 한가운데의 원형 발원석(연꽃 문양) ── */
export const VOW_SPOT = { x: 0.0, z: 9.4, r: 1.55, promptR: 2.9 };

/* 방석 배치 — 좌우 4열 × 8행 (가운데 큰 통로 · 64석) */
export const CUSHION_GRID = {
  rows: 8,
  cols: 4,
  rowStartZ: -6.9,
  rowGap: 1.42,
  colX: [2.55, 4.25, 5.95, 7.65],   // 오른쪽 4열(왼쪽은 부호 반전)
  y: 0.9
};

// 방석 윗면 높이(마루 기준): 받침 0.07 + 상판 0.085 → 0.1425
export const CUSHION_TOP_OFFSET = 0.1425;
export function onCushionAt(x, z) {
  if (z < MAP.hall.frontZ && Math.abs(x) <= MAP.hall.maxX) {
    const G = CUSHION_GRID;
    const dz = G.rowStartZ - z;
    if (dz < -0.41 || dz > (G.rows - 1) * G.rowGap + 0.41) return false;
    const r = Math.round(dz / G.rowGap);
    if (r < 0 || r >= G.rows || Math.abs(dz - r * G.rowGap) > 0.41) return false;
    for (const cx of G.colX) {
      if (Math.abs(Math.abs(x) - cx) <= 0.41) return true;
    }
    return false;
  }
  if (x >= HALL2.minX && x <= HALL2.maxX && z >= HALL2.minZ && z <= HALL2.frontZ) {
    const G = CUSHION_GRID2;
    const dz = G.rowStartZ - z;
    if (dz < -0.41 || dz > (G.rows - 1) * G.rowGap + 0.41) return false;
    const r = Math.round(dz / G.rowGap);
    if (r < 0 || r >= G.rows || Math.abs(dz - r * G.rowGap) > 0.41) return false;
    for (const cx of G.colX) {
      if (Math.abs(Math.abs(x - G.cx) - cx) <= 0.41) return true;
    }
  }
  // 제3대웅전 방석 (회전된 로컬 좌표)
  const h3 = hall3Local(x, z);
  if (Math.abs(h3.lx) <= HALL3.w / 2 && h3.lz >= HALL3.hBack && h3.lz <= HALL3.hFront) {
    const G = CUSHION_GRID3;
    const dl = G.rowStartLz - h3.lz;
    if (dl < -0.41 || dl > (G.rows - 1) * G.rowGap + 0.41) return false;
    const r = Math.round(dl / G.rowGap);
    if (r < 0 || r >= G.rows || Math.abs(dl - r * G.rowGap) > 0.41) return false;
    for (const cx of G.colX) {
      if (Math.abs(Math.abs(h3.lx) - cx) <= 0.41) return true;
    }
  }
  return false;
}

/** 아치 다리 마루 높이 */
export function bridgeHeightAt(x) {
  const t = Math.max(0, Math.min(1, (x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0)));
  return BRIDGE.arch * Math.sin(Math.PI * t);
}

/** 어느 법당 안인지: 1 = 제1대웅전, 2 = 제2대웅전, 3 = 제3대웅전(산언덕), 0 = 바깥 */
export function hallAt(x, z) {
  if (x < 20 && z < MAP.hall.frontZ && Math.abs(x) <= 11.4) return 1;
  if (x >= HALL2.minX - 0.4 && x <= HALL2.maxX + 0.4 && z >= HALL2.minZ - 0.3 && z <= HALL2.frontZ + 0.15) return 2;
  if (x > 88) {
    const h3 = hall3Local(x, z);
    if (Math.abs(h3.lx) <= HALL3.w / 2 + 0.4 && h3.lz >= HALL3.hBack - 0.3 && h3.lz <= HALL3.hFront + 0.15) return 3;
  }
  return 0;
}

export function groundHeightAt(x, z) {
  // v3.18.0 — 해상 돌다리 · 바다 광장 (일주문 너머)
  {
    const sy = seaWalkYAt(x, z);
    if (sy !== null) return sy;
  }
  // 제1대웅전 마루 · 계단
  if (x < 20 && z < MAP.hall.frontZ && Math.abs(x) <= MAP.hall.maxX) {
    return MAP.hall.floorY + (onCushionAt(x, z) ? CUSHION_TOP_OFFSET : 0);
  }
  if (x < 20 && Math.abs(x) <= MAP.steps.half && z >= MAP.steps.zTop && z <= MAP.steps.zBottom) {
    const t = (MAP.steps.zBottom - z) / (MAP.steps.zBottom - MAP.steps.zTop);
    return MAP.hall.floorY * Math.max(0, Math.min(1, t));
  }
  // 전통 아치 다리 마루
  if (x >= BRIDGE.x0 && x <= BRIDGE.x1 && Math.abs(z - BRIDGE.z) <= BRIDGE.outerHalf + 0.05) {
    return bridgeHeightAt(x);
  }
  // 제2대웅전 계단 · 마루 (v3.4.2: 기단 앞면 밖으로 삐져나온 3단 석조 계단 — HALL3과 같은 단면 높이)
  if (x >= HALL2.cx - HALL2.steps.half && x <= HALL2.cx + HALL2.steps.half && z > HALL2.frontZ && z <= HALL2.steps.zBottom + 1e-6) {
    if (z <= HALL2.platFrontZ) return HALL2.floorY;                        // 기단 앞뜰 (마루 높이)
    const k = Math.min(3, Math.ceil((z - HALL2.platFrontZ) / HALL2.steps.tread - 1e-6));
    return HALL2.floorY - HALL2.steps.rise * k;                            // 1단 0.675 · 2단 0.45 · 3단 0.225
  }
  if (x >= HALL2.minX - 0.15 && x <= HALL2.maxX + 0.15 && z >= HALL2.backZ && z <= HALL2.frontZ) {
    return HALL2.floorY + (onCushionAt(x, z) ? CUSHION_TOP_OFFSET : 0);
  }
  // 부처님 입상 앞 기도 방석
  if (x > 20.5 && prayCushionAt(x, z)) return PRAY_CUSHION_TOP;
  // 두 번째 다리 (산언덕 오르막 아치 목교)
  if (x >= BRIDGE2.x0 && x <= BRIDGE2.x1 && Math.abs(z - BRIDGE2.z) <= BRIDGE2.outerHalf + 0.05) {
    return bridge2HeightAt(x);
  }
  // 세 번째 다리 (산언덕 남쪽 가장자리 ↔ 12지신 광장 아치 목교 · v3.4.3)
  if (Math.abs(x - BRIDGE3.x) <= BRIDGE3.outerHalf + 0.05 && z >= BRIDGE3.z0 - 0.15 && z <= BRIDGE3.z1 + 0.05) {
    return bridge3HeightAt(z);
  }
  // 12지신 광장 바닥 (v3.4.3)
  if (zodiacQ(x, z) <= 1.02) return ZODIAC.y;
  // 네 번째 다리 (제1대웅전 서쪽 ↔ 치유의 공원 아치 목교 · v3.5.0)
  if (x <= BRIDGE4.x0 + 0.1 && x >= BRIDGE4.x1 - 0.3 && Math.abs(z - BRIDGE4.z) <= BRIDGE4.outerHalf + 0.05) {
    return bridge4HeightAt(x);
  }
  // v3.14.5: 제3대웅전 오름길 넓은 돌계단 — 디딤판 단차(33단) · 상단 돌 참
  {
    const st = hillStairTopAt(x, z);
    if (st != null) return st;
  }
  // 산언덕 지형 · 제3대웅전 · 범종각 기단
  if (x > 60 && hillQ(x, z) < 1) {
    const h3 = hall3Local(x, z);
    const h3Out = Math.max(HALL3.platHalfZ, HALL3.steps.zBottom) + 0.1;
    if (Math.abs(h3.lx) <= HALL3.platHalfX + 0.1 && h3.lz >= HALL3.hBack - 0.1 && h3.lz <= h3Out) {
      // 계단 (기단 앞뜰 + 기단 앞으로 삐져나온 3단 돌계단 — v3.4.1)
      if (Math.abs(h3.lx) <= HALL3.steps.half && h3.lz > HALL3.hFront && h3.lz <= HALL3.steps.zBottom + 1e-6) {
        if (h3.lz <= HALL3.platHalfZ) return HILL.H + 0.9;                       // 기단 앞뜰 (마루 높이)
        const k = Math.min(3, Math.ceil((h3.lz - HALL3.platHalfZ) / HALL3.steps.tread - 1e-6));
        return HILL.H + 0.9 - HALL3.steps.rise * k;                             // 1단 0.675 · 2단 0.45 · 3단 0.225
      }
      // 마루
      if (Math.abs(h3.lx) <= HALL3.w / 2 + 0.15 && h3.lz >= HALL3.hBack && h3.lz <= HALL3.hFront) {
        return HALL3.floorY + (onCushionAt(x, z) ? CUSHION_TOP_OFFSET : 0);
      }
      if (h3.lz > HALL3.platHalfZ) return hillHeightAt(x, z);   // 계단 옆 기단 밖 땅
      return HILL.H + 0.9;      // 기단 가장자리(서 있을 수 없는 곳 — 카메라 기준)
    }
    // 범종각 기단
    if (Math.abs(x - BELL3.x) <= BELL3.half + 0.15 && Math.abs(z - BELL3.z) <= BELL3.half + 0.15) {
      return HILL.H + BELL3.baseTop;
    }
    return hillHeightAt(x, z);
  }
  // v3.15.0 — 뒷산 다보산: 산문 길 · 연등 오솔길 · 다보탑 광장 · 마애불 마당 (그 밖에는 카메라 클램프용 산비탈 높이)
  if (x < -27) {
    const dg = daboGroundAt(x, z);
    if (dg !== null) return dg;
  }
  return 0;
}

export function canStand(x, z) {
  const H = MAP.hall, C = MAP.court, S = MAP.steps, P = MAP.path, BR = BRIDGE, H2 = HALL2;
  // v3.15.0 — 뒷산 다보산 구역(산문·오솔길·다보탑 광장·마애불 마당)이면 그 판정을 먼저 따른다
  if (x < -27) {
    const ds = daboCanStandAt(x, z);
    if (ds !== null) return ds;
  }
  // v3.18.0 — 해상 돌다리 · 바다 광장 구역이면 그 판정을 먼저 따른다
  {
    const ss = seaCanStandAt(x, z);
    if (ss !== null) return ss;
  }
  // ── 제1대웅전 안 ── (v3.5.0: 서쪽 치유의 공원은 z<−4.7 구역도 있으므로 본섬 법당 범위로 한정)
  if (x > -11.5 && x < 20 && z < H.frontZ) {
    if (z < H.minZ || Math.abs(x) > H.maxX) return false;
    for (const [cx, cz] of MAP.columns) {
      if ((x - cx) * (x - cx) + (z - cz) * (z - cz) < 0.55 * 0.55) return false;
    }
    const dn = MAP.donation;
    if (dn && (x - dn.x) * (x - dn.x) + (z - dn.z) * (z - dn.z) < 0.95 * 0.95) return false;
    return true;
  }
  // 제1대웅전 계단
  if (x < 20 && Math.abs(x) <= S.half && z <= S.zBottom + 0.02 && z >= H.frontZ) return true;
  // 마당
  if (x >= C.minX && x <= C.maxX && z >= C.minZ && z <= C.maxZ) {
    const pd = ((x - MAP.pond.x) / MAP.pond.rx) ** 2 + ((z - MAP.pond.z) / MAP.pond.rz) ** 2;
    if (pd < 1) return false;
    const b = MAP.bellBox;
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return false;
    for (const [sx, sz] of MAP.stoneLanterns) {
      if ((x - sx) ** 2 + (z - sz) ** 2 < 0.56 * 0.56) return false;
    }
    // v3.8.0 공양품점 건물·진열대·안내판
    for (const o of SHOP_OBSTACLES) {
      if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return false;
    }
    // v3.9.0 야외 공양단 · 안내판
    for (const o of ALTAR_OBSTACLES) {
      if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return false;
    }
    // v3.10.1 야외 공양단 뒤 포대화상 좌대
    if ((x - HOTEI.x) ** 2 + (z - HOTEI.z) ** 2 < HOTEI.obstacleR * HOTEI.obstacleR) return false;
    return true;
  }
  // 산책로
  if (Math.abs(x) <= P.half && z > C.maxZ && z <= P.maxZ) return true;
  // v3.9.0 사찰 공양간(쉼터) 앞마당 — 산책로 오른편(동쪽)과 이어진다
  if (x >= REST_AREA.minX && x <= REST_AREA.maxX && z >= REST_AREA.minZ && z <= REST_AREA.maxZ) {
    for (const o of REST_OBSTACLES) {
      if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return false;
    }
    return true;
  }
  // ── 다리 어귀 (마당 동쪽 → 다리) ──
  if (x >= 11.0 && x <= 15.6 && z >= BR.z - BR.half && z <= BR.z + BR.half) return true;
  // ── 아치 다리 위 (난간 안쪽) ──
  if (x > 15.3 && x <= BR.x1 + 0.45 && z >= BR.z - BR.half && z <= BR.z + BR.half) return true;
  // ── v3.5.0: 제1대웅전 서쪽 → 네 번째 다리 → 천왕문 → 치유의 공원 ──
  // v3.9.0: 앞마당이 −13.2까지 넓어져 다리 어귀를 그만큼 더 겹쳐 이어 준다
  if (x <= -11.15) {
    const B4 = BRIDGE4, CW = CHEONWANG;
    // 마당 서쪽 가장자리 → 다리 어귀
    if (x >= B4.x0 - 0.8 && Math.abs(z - B4.z) <= B4.half) return true;
    // 네 번째 아치 다리 위 (난간 안쪽)
    if (x <= B4.x0 + 0.25 && x >= B4.x1 - 0.75 && Math.abs(z - B4.z) <= B4.half) return true;
    // ── 치유의 공원 섬 ──
    if (x < -27 && parkQ(x, z) <= 1.06) {
      const dx = x - PARK.cx, dz = z - PARK.cz;
      const r = Math.hypot(dx, dz), th = Math.atan2(dz, dx);
      if (r > parkR(th) - 1.55) return false;                       // 해안 절벽 안전 여백
      if (r < HEAL_POND.rim + 0.35) return false;                   // 중앙 연못(돌 테두리 포함)
      // 천왕문 좌우 2단 석조 기단 — 중앙 통로(반폭 2.05m · 실폭 4.1m)는 트여 있다
      const gdx = Math.abs(x - CW.x), gdz = Math.abs(z - CW.z);
      if (gdx <= CW.depthHalf + 0.1 && gdz > CW.passHalf - 0.05 && gdz <= CW.pedOuter + 0.15) return false;
      for (const o of PARK_OBSTACLES) {
        if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < o.r * o.r) return false;
      }
      return true;
    }
    return false;
  }
  // ── 제2대웅전 섬 ──
  if (x > 20.5) {
    // ── 세 번째 다리(산언덕 남쪽 → 12지신 광장) · 12지신 광장 (v3.4.3) ──
    // v3.11.1: 다리 끝(z1 24.4 + 0.65 = 25.05)과 광장 보행 원(북쪽 경계 z 25.15) 사이에 0.1m 틈이 생겨
    //           다리에서 광장으로 들어서는 길이 막히던 문제 수정 — 다리 보행 영역을 광장 안쪽까지(25.75) 겹치게 이어 준다.
    if (Math.abs(x - BRIDGE3.x) <= BRIDGE3.half && z >= BRIDGE3.z0 - 0.9 && z <= BRIDGE3.z1 + 1.35) return true;
    if (zodiacQ(x, z) <= ZODIAC.walkQ) {
      const ddx = x - ZODIAC.cx, ddz = z - ZODIAC.cz, dr = Math.hypot(ddx, ddz), dth = Math.atan2(ddz, ddx);
      // 12지신 기단(석조 단상)은 걸어 올라갈 수 없다 — 앞에서 올려다보며 참배
      if (dr >= ZODIAC.rPlat0 - 0.3 && dr <= ZODIAC.rPlat1 + 0.2 && dth >= ZODIAC.thEnd - 0.16 && dth <= ZODIAC.thStart + 0.16) return false;
      if (dr <= ZODIAC.altarR + 0.35) return false;   // 중앙 제단
      for (const o of ZODIAC.obstacles) {
        if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return false;
      }
      return true;
    }
    // ── 두 번째 다리(산언덕 오르막 다리) 위 ──
    if (x >= BRIDGE2.x0 - 0.2 && x <= BRIDGE2.x1 + 0.6 && Math.abs(z - BRIDGE2.z) <= BRIDGE2.half) return true;
    // ── 산언덕 (제3대웅전 · 큰 범종각 · 전망대 · 이벤트 스팟) ──
    if (x > 60 && hillQ(x, z) < 1) {
      const qh = hillQ(x, z);
      // v3.14.5: 제3대웅전 오름길 넓은 돌계단 — 디딤판(순폭 7.04m) 좌우 어디로든 막힘없이 오르내린다
      {
        const S = HILL_STAIRS, dz = Math.abs(z - S.zc);
        if (x >= S.x0 - 0.95 && x <= S.x1) {
          if (dz <= S.halfW - 0.05) return true;                 // 계단 디딤판 안 — 전체 폭 통행
          if (dz <= S.cheekOut + 0.25) return false;              // 좌우 소맷돌·경계석 위
        } else if (x > S.x1 && x <= S.landingX1 + 0.02) {
          if (dz <= S.cheekOut - 0.06) return true;               // 상단 돌 참
        }
      }
      if (qh >= 0.95) return false;                                  // 산기슭 여백
      // 제3대웅전 (기단 · 마루 · 계단 · 회전된 로컬 좌표)
      const h3 = hall3Local(x, z);
      const h3Out = Math.max(HALL3.platHalfZ, HALL3.steps.zBottom) + 0.05;
      if (Math.abs(h3.lx) <= HALL3.platHalfX + 0.15 && h3.lz >= HALL3.hBack - 0.15 && h3.lz <= h3Out) {
        // 법당 안 (좌우 벽 안쪽 · 뒤벽 앞쪽까지만)
        if (Math.abs(h3.lx) <= HALL3.w / 2 - 0.5 && h3.lz >= HALL3.hBack + 0.25 && h3.lz <= HALL3.hFront) {
          for (const [cx3, cz3] of HALL3.columns) {
            if ((h3.lx - cx3) ** 2 + (h3.lz - cz3) ** 2 < 0.52 * 0.52) return false;
          }
          const dnx = HALL3.donate.x, dnz = HALL3.donate.z;
          if ((x - dnx) ** 2 + (z - dnz) ** 2 < 0.95 * 0.95) return false;
          if (Math.abs(h3.lx) <= 7.35 && h3.lz <= -2.28) return false;   // 불단(수미단)+촛불 아래 단 앞선(−2.32) 안으로는 들어가지 않는다 (v3.11.0)
          return true;
        }
        // 기단 앞뜰 + 기단 밖으로 삐져나온 계단 (v3.4.1 — v3.4.0의 진입 불가 틈 제거)
        if (Math.abs(h3.lx) <= HALL3.steps.half && h3.lz > HALL3.hFront && h3.lz <= HALL3.steps.zBottom + 0.05) return true;
        return false;   // 기단 가장자리 · 계단 옆
      }
      // 큰 범종각 기단 위 (기둥만 피해 오를 수 있다)
      if (Math.abs(x - BELL3.x) <= BELL3.half + 0.1 && Math.abs(z - BELL3.z) <= BELL3.half + 0.1) {
        for (const [px, pz] of BELL3.pillars) {
          if ((x - px) ** 2 + (z - pz) ** 2 < 0.45 * 0.45) return false;
        }
        return true;
      }
      // 돌난간(산꼭대기 가장자리) — 서쪽 해탈문 개구부와 남쪽 12지신 광장 다리 어귀만 열어 둔다 (v3.4.1 · v3.4.3 · v3.4.4)
      const qr3 = hillRailQ(x, z);
      if (qr3 >= 0.968 && qr3 <= 1.13) {
        const gateOpen = ((z >= GATE3.z - GATE3.halfW && z <= GATE3.z + GATE3.halfW) || Math.abs(z - HILL_STAIRS.zc) <= HILL_STAIRS.cheekOut) && x < HILL.cx;
        const bridge3Open = z > HILL.cz && Math.abs(x - BRIDGE3.x) <= BRIDGE3.half + 0.05;
        if (!gateOpen && !bridge3Open) return false;
      }
      // 이벤트 스팟 · 석등 장애물
      for (const o of HILL_OBSTACLES) {
        if ((x - o.x) ** 2 + (z - o.z) ** 2 < o.r * o.r) return false;
      }
      return true;
    }
    // 법당 안
    if (x >= H2.minX && x <= H2.maxX && z >= H2.minZ && z <= H2.frontZ) {
      for (const [cx, cz] of H2.columns) {
        if ((x - cx) * (x - cx) + (z - cz) * (z - cz) < 0.56 * 0.56) return false;
      }
      return true;
    }
    // 제2대웅전 계단 (기단 앞뜰 + 기단 앞면 밖으로 삐져나온 3단 석조 계단 — v3.4.2)
    if (x >= H2.cx - H2.steps.half && x <= H2.cx + H2.steps.half && z >= H2.frontZ && z <= H2.steps.zBottom + 0.05) return true;
    // 다리에서 섬으로 내려서는 자리
    if (x <= 27.0 && z >= BR.z - BR.half && z <= BR.z + BR.half) {
      const r0 = Math.hypot(x - ISLAND.cx, z - ISLAND.cz), th0 = Math.atan2(z - ISLAND.cz, x - ISLAND.cx);
      if (r0 <= islandR(th0) - 0.55) return true;
    }
    // 섬 안쪽(해안 절벽에서 1.2m 안전 여백)
    const dx = x - ISLAND.cx, dz = z - ISLAND.cz;
    const r = Math.hypot(dx, dz), th = Math.atan2(dz, dx);
    if (r > islandR(th) - 1.2) return false;
    // 제2대웅전 기단 위(계단·법당 밖)는 오를 수 없다
    if (x >= H2.cx - 10.5 && x <= H2.cx + 10.5 && z >= H2.cz - 7.7 && z <= H2.cz + 7.7) return false;
    // 행운의 소원 연못 (연못 수면 · 돌 테두리)
    if (((x - COIN_POND.x) / (COIN_POND.rx + 0.35)) ** 2 + ((z - COIN_POND.z) / (COIN_POND.rz + 0.35)) ** 2 < 1) return false;
    for (const o of ISLAND_OBSTACLES) {
      if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < o.r * o.r) return false;
    }
    return true;
  }
  return false;
}

/* ──────────────────────────────────────────────── */

export function createWorld(THREE, renderer, opts = {}) {
  const root = new THREE.Group();
  const hitMeshes = [];
  // v3.12.0: 텍스처 anisotropy 최대치 적용 — 비스듬히 내려다보는 명패·안내판 글자가 모바일에서도 칼같이 선명하다
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const dummy = new THREE.Object3D();

  /* ══════════ 캔버스 텍스처 ══════════ */
  function canvasTex(w, h, draw, repX = 1, repY = 1) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    if (repX !== 1 || repY !== 1) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repX, repY);
    }
    return t;
  }

  /* ══════════ v3.5.3 — 안내판 글자 자동 맞춤 도구 ══════════
     캔버스 폭을 넘어가던 고정 폰트 크기(제목·본문이 양옆으로 잘리던 문제)를 없애기 위해
     모든 줄이 좌우 여백(maxW) 안에, 전체 높이가 상하 여백(availH) 안에 들어오도록
     블록 글자 크기를 한꺼번에 줄여 그린다. (고정 px 대신 measureText 기반 자동 축소) */
  const boardFont = (size, weight = 800) => `${weight} ${size}px "TempleSerif", "Noto Serif KR", serif`;

  /* blocks: [{ lines:['…'], size: 최대 글자 크기(px), weight, color, lh: 줄 높이 배수(기본 1.3), gap: 다음 블록과의 간격(px) }]
     v3.12.0: 모바일에서 본문 줄이 흐리게 번지던 문제 — 기본 굵기 700→800, 더 진한 먹빛,
     밝은 한지 위에서도 글자가 또렷하도록 얇은 밝은 테두리(halo) + 진한 그림자 + 굵은 획으로 그린다. */
  function drawBoardText(c, w, h, blocks, opt = {}) {
    const padX = opt.padX != null ? opt.padX : Math.round(w * 0.06);
    const padY = opt.padY != null ? opt.padY : Math.round(h * 0.055);
    const maxW = w - padX * 2, availH = h - padY * 2;
    const layout = (k) => {
      let total = 0;
      for (const b of blocks) {
        const s = Math.max(10, Math.round(b.size * k));
        c.font = boardFont(s, b.weight);
        const widest = Math.max(...b.lines.map((t) => c.measureText(t).width));
        if (widest > maxW) return null;
        total += b.lines.length * s * (b.lh || 1.3) + (b.gap || 0) * k;
      }
      return total;
    };
    let k = 1, total = layout(1);
    while (total === null && k > 0.3) { k -= 0.02; total = layout(k); }
    if (total === null) { k = 0.3; total = layout(k) || availH; }
    let y = padY + Math.max(0, (availH - total) / 2);
    for (const b of blocks) {
      const s = Math.max(10, Math.round(b.size * k));
      c.font = boardFont(s, b.weight);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineJoin = 'round';
      const lh = s * (b.lh || 1.3);
      const ink = b.color || '#1d1003';
      for (const t of b.lines) {
        const xx = w / 2, yy = y + lh / 2;
        // ① 밝은 한지빛 테두리로 글자 주위를 받쳐 어두운 획과 분리한다
        c.save();
        c.lineWidth = Math.max(4, s * 0.11);
        c.strokeStyle = 'rgba(255,250,232,0.92)';
        c.strokeText(t, xx, yy);
        c.restore();
        // ② 진한 먹빛 글씨 + 은은한 아래 그림자
        c.save();
        c.shadowColor = 'rgba(30,16,4,0.35)';
        c.shadowBlur = Math.max(2, s * 0.05);
        c.shadowOffsetX = 0;
        c.shadowOffsetY = Math.max(1, s * 0.03);
        c.fillStyle = ink;
        c.fillText(t, xx, yy);
        c.restore();
        y += lh;
      }
      y += (b.gap || 0) * k;
    }
    return k;
  }

  /* 안내판 한지 바탕 + 두 겹 목재 테두리 (v3.5.3: 1024px 캔버스 기준 굵기 · v3.12.0: 밝은 한지 톤) */
  function boardFrame(c, w, h, bg = '#fbf0d2') {
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6a3e10'; c.lineWidth = Math.max(8, Math.round(w * 0.016));
    const o = Math.round(w * 0.012);
    c.strokeRect(o, o, w - o * 2, h - o * 2);
    c.strokeStyle = 'rgba(106,62,16,0.55)'; c.lineWidth = Math.max(2, Math.round(w * 0.003));
    const i2 = Math.round(w * 0.03);
    c.strokeRect(i2, i2, w - i2 * 2, h - i2 * 2);
  }

  const texStone = canvasTex(256, 256, (g) => {
    g.fillStyle = '#a89f8d'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const v = 158 + Math.floor(Math.random() * 20);
        g.fillStyle = `rgb(${v + 10},${v + 2},${v - 14})`;
        g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
        for (let k = 0; k < 14; k++) {
          g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(80,70,55,0.08)';
          g.fillRect(i * 64 + 4 + Math.random() * 54, j * 64 + 4 + Math.random() * 54, 2 + Math.random() * 5, 2);
        }
      }
    }
    g.strokeStyle = '#7d7563'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke();
    }
  }, 1, 1);

  const texWood = canvasTex(256, 256, (g) => {
    g.fillStyle = '#9c673a'; g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 8; j++) {
      const tone = 140 + Math.floor(Math.random() * 30);
      g.fillStyle = `rgb(${tone + 22},${tone - 30},${tone - 70})`;
      g.fillRect(0, j * 32 + 1, 256, 30);
      for (let k = 0; k < 10; k++) {
        g.strokeStyle = 'rgba(70,40,15,0.22)';
        g.lineWidth = 1.4;
        const y = j * 32 + 4 + Math.random() * 24;
        g.beginPath(); g.moveTo(0, y);
        g.bezierCurveTo(80, y + Math.random() * 4 - 2, 170, y - Math.random() * 4, 256, y);
        g.stroke();
      }
      g.fillStyle = '#5d3a1b'; g.fillRect(0, j * 32, 256, 2);
    }
  }, 1, 1);

  const texRoof = canvasTex(256, 256, (g) => {
    g.fillStyle = '#59646c'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      const gr = g.createLinearGradient(x, 0, x + 16, 0);
      gr.addColorStop(0, '#363e44');
      gr.addColorStop(0.35, '#76838b');
      gr.addColorStop(0.6, '#8a979f');
      gr.addColorStop(1, '#333a40');
      g.fillStyle = gr; g.fillRect(x, 0, 16, 256);
    }
    g.strokeStyle = 'rgba(20,24,28,0.55)'; g.lineWidth = 3;
    for (let y = 20; y < 256; y += 44) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
    }
    for (let y = 0; y < 256; y += 44) {
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, y + 3, 256, 3);
    }
  }, 1, 1);
  texRoof.wrapS = texRoof.wrapT = THREE.RepeatWrapping;

  const texDancheong = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#1c6650'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const cx = i * 64 + 32;
      g.fillStyle = '#b8372a';
      g.beginPath(); g.arc(cx, h - 2, 22, Math.PI, 0); g.fill();
      g.fillStyle = '#1d5b8a';
      g.beginPath(); g.arc(cx - 15, h - 2, 13, Math.PI, 0); g.fill();
      g.beginPath(); g.arc(cx + 15, h - 2, 13, Math.PI, 0); g.fill();
      g.fillStyle = '#e3b345';
      g.beginPath(); g.arc(cx, h - 8, 9, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#f4ecd8'; g.lineWidth = 2.2;
      g.beginPath(); g.arc(cx, h - 8, 9, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, 14, 7, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#e3b345';
      g.beginPath(); g.arc(cx, 14, 3.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f4ecd8';
      g.beginPath(); g.arc(cx + 32, 12, 2.4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(cx + 32, h - 12, 2.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#143f33'; g.fillRect(i * 64, 0, 2, h);
    }
  }, 1, 1);
  texDancheong.wrapS = texDancheong.wrapT = THREE.RepeatWrapping;
  texDancheong.repeat.set(6, 1);

  const texGrass = canvasTex(256, 256, (g) => {
    g.fillStyle = '#5f9f5b'; g.fillRect(0, 0, 256, 256);
    const cols = ['#4e8c4d', '#6cae63', '#7ab86b', '#438244', '#66a85f'];
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = cols[i % cols.length];
      g.globalAlpha = 0.5 + Math.random() * 0.4;
      g.lineWidth = 1.6;
      const x = Math.random() * 256, y = Math.random() * 256;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() * 4 - 2), y - 3 - Math.random() * 4); g.stroke();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = 'rgba(40,90,45,0.10)';
      g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 30 + Math.random() * 30, 18 + Math.random() * 20, 0, 0, Math.PI * 2); g.fill();
    }
  });

  const texBackdrop = canvasTex(512, 512, (g) => {
    const gr = g.createRadialGradient(256, 250, 20, 256, 256, 300);
    gr.addColorStop(0, '#fff6cf');
    gr.addColorStop(0.28, '#ffd97e');
    gr.addColorStop(0.58, '#e79b3a');
    gr.addColorStop(0.82, '#b25f22');
    gr.addColorStop(1, '#6f3512');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    // 후광 광선
    g.strokeStyle = 'rgba(255,246,205,0.35)'; g.lineWidth = 3;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      g.beginPath(); g.moveTo(256 + Math.cos(a) * 95, 250 + Math.sin(a) * 95);
      g.lineTo(256 + Math.cos(a) * 320, 250 + Math.sin(a) * 320); g.stroke();
    }
    // 연꽃 만다라
    g.strokeStyle = 'rgba(120,55,10,0.5)'; g.lineWidth = 4;
    for (const r of [90, 150, 205]) { g.beginPath(); g.arc(256, 250, r, 0, Math.PI * 2); g.stroke(); }
    for (let ring = 0; ring < 2; ring++) {
      const n = ring ? 16 : 12, rr = ring ? 172 : 118;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.2;
        g.save();
        g.translate(256 + Math.cos(a) * rr, 250 + Math.sin(a) * rr);
        g.rotate(a + Math.PI / 2);
        g.fillStyle = ring ? 'rgba(255,225,150,0.30)' : 'rgba(255,238,180,0.42)';
        g.strokeStyle = 'rgba(130,60,12,0.5)'; g.lineWidth = 3;
        g.beginPath(); g.ellipse(0, 0, 17, 38, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();
      }
    }
    g.fillStyle = 'rgba(255,250,225,0.55)';
    g.beginPath(); g.arc(256, 250, 46, 0, Math.PI * 2); g.fill();
  });

  const texGlow = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });

  const texFlameGlow = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,246,200,1)');
    gr.addColorStop(0.3, 'rgba(255,196,90,0.75)');
    gr.addColorStop(0.65, 'rgba(255,140,40,0.25)');
    gr.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });

  // 연등 소원패 — 짙은 자주빛 옻칠 목판 + 금빛 이중 테두리 + 굵은 금백색 글씨 (법당 어디서든 또렷하게)
  const texName = (name) => canvasTex(512, 192, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 32);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#86182b'); bg.addColorStop(0.5, '#630e20'); bg.addColorStop(1, '#400815');
    g.fillStyle = bg; g.fill();
    g.lineWidth = 13; g.strokeStyle = '#ffd36a'; g.stroke();
    g.beginPath(); g.roundRect(21, 21, w - 42, h - 42, 22);
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,231,165,0.9)'; g.stroke();
    const s = String(name || '').trim().slice(0, 10) || '소원';
    let size = 108;
    g.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`;
    while (g.measureText(s).width > w - 92 && size > 36) { size -= 4; g.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = 'rgba(38,4,10,0.92)'; g.lineJoin = 'round';
    g.strokeText(s, w / 2, h / 2 + 4);
    g.fillStyle = '#fff5d2';
    g.fillText(s, w / 2, h / 2 + 4);
  });

  /* v3.12.0: 현판 — 512×168 고해상도 · 굵은 900 굵기 먹빛 글씨(밝은 테두리 보강) */
  const texPlaque = (name) => canvasTex(512, 168, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffe8a4'); gr.addColorStop(0.5, '#f3c766'); gr.addColorStop(1, '#d29a3a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.lineWidth = 10; g.strokeStyle = '#7a4a12'; g.strokeRect(5, 5, w - 10, h - 10);
    g.lineWidth = 3; g.strokeStyle = 'rgba(110,70,20,0.6)'; g.strokeRect(20, 20, w - 40, h - 40);
    const s = String(name || '').trim().slice(0, 8) || '기원';
    let size = 88;
    g.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`;
    while (g.measureText(s).width > w - 80 && size > 40) { size -= 4; g.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = Math.max(6, size * 0.10); g.strokeStyle = 'rgba(255,248,224,0.85)';
    g.strokeText(s, w / 2, h / 2 + 4);
    g.fillStyle = '#241203';
    g.fillText(s, w / 2, h / 2 + 4);
  });

  /* v3.12.0 — 수능기원 촛불 앞 명패: 대표님 제보(밝은 바탕 + 얇은 금색 글씨가 촛불 빛·반사와 겹쳐 흐리게 뭉개짐)로 전면 재설계
     · 짙은 옻칠 흑갈색 바탕 + 금빛 이중 테두리 · 768×240 고해상도 · 굵은 900 금백색 글씨 + 검은 외곽선
     · 어느 각도·어느 촛불 아래에서도 또렷하게 읽힌다 */
  const texCandlePlaque = (name) => canvasTex(768, 240, (g, w, h) => {
    // 옻칠 흑갈색 바탕
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3e210d'); gr.addColorStop(0.5, '#25120a'); gr.addColorStop(1, '#140906');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // 금빛 이중 테두리
    g.lineWidth = 16; g.strokeStyle = '#e8b54a'; g.strokeRect(8, 8, w - 16, h - 16);
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,228,160,0.78)'; g.strokeRect(28, 28, w - 56, h - 56);
    // 위쪽 은은한 옻칠 광택
    const sheen = g.createLinearGradient(0, 30, 0, h * 0.5);
    sheen.addColorStop(0, 'rgba(255,214,130,0.20)'); sheen.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = sheen; g.fillRect(34, 34, w - 68, h * 0.42);
    const s = String(name || '').trim().slice(0, 8) || '기원';
    let size = 150;
    g.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`;
    while (g.measureText(s).width > w - 112 && size > 64) { size -= 8; g.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // 검은 외곽선 위에 밝은 금백색 글씨(고대비)
    g.lineWidth = Math.max(12, size * 0.15); g.strokeStyle = 'rgba(6,2,0,0.95)';
    g.strokeText(s, w / 2, h / 2 + 6);
    const tg = g.createLinearGradient(0, h / 2 - size * 0.52, 0, h / 2 + size * 0.52);
    tg.addColorStop(0, '#fffdf0'); tg.addColorStop(0.55, '#ffeaa8'); tg.addColorStop(1, '#ffd166');
    g.fillStyle = tg;
    g.fillText(s, w / 2, h / 2 + 6);
  });

  /* ══════════ 하늘 · 환경 (해돋이 수평선 · 바다가 내려다보이는 해안 사찰) ══════════ */
  const SUN_DIR = new THREE.Vector3(0.5, 0.14, 0.85).normalize();   // 앞(+z) 오른쪽 수평선 위 해돋이
  /* v3.12.0 — 낮 · 노을 · 밤 시간대. 노을 해는 지평선 가까이 낮게, 밤 달은 북서쪽 하늘에 뜬다 */
  const SUNSET_DIR = new THREE.Vector3(0.40, 0.035, 0.92).normalize();
  const MOON_DIR = new THREE.Vector3(-0.36, 0.42, 0.76).normalize();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x2366bd) },
      mid: { value: new THREE.Color(0x8ac6ee) },
      bot: { value: new THREE.Color(0xe8f1ee) },
      sunDir: { value: SUN_DIR.clone() },
      uTime: { value: 0 },
      uNight: { value: 0 },                                                   // 별빛·밤하늘 세기 (0 낮 ~ 1 밤)
      uWarmCol: { value: new THREE.Color(0xffcc8a) },
      uWarmAmt: { value: 0.72 },
      uGlowCol: { value: new THREE.Color(0xffb861) },
      uGlowAmt: { value: 0.42 },
      uCoreCol: { value: new THREE.Color(0xffdb99) },
      uCoreAmt: { value: 0.55 },
      uHorizon: { value: new THREE.Color(0xccdbdf) }
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir;
      uniform float uTime; uniform float uNight; uniform vec3 uWarmCol; uniform float uWarmAmt;
      uniform vec3 uGlowCol; uniform float uGlowAmt; uniform vec3 uCoreCol; uniform float uCoreAmt; uniform vec3 uHorizon;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vPos);
        float h = d.y;
        vec3 c = mix(bot, mid, smoothstep(-0.02, 0.24, h));
        c = mix(c, top, smoothstep(0.16, 0.78, h));
        // 해돋이 · 노을 · 달 방향의 은은한 기운 — 지평선 근처가 가장 짙게 물든다
        vec2 dh = normalize(vec2(d.x, d.z) + 1e-5);
        vec2 sh = normalize(vec2(sunDir.x, sunDir.z));
        float az = dot(dh, sh);
        float warm = smoothstep(-0.45, 1.0, az) * exp(-abs(h - 0.02) * 8.0);
        c = mix(c, uWarmCol, warm * uWarmAmt);
        // 해 · 달 주변의 광휘
        float s = max(dot(d, sunDir), 0.0);
        c += uGlowCol * pow(s, 8.0) * uGlowAmt;
        c += uCoreCol * pow(s, 48.0) * uCoreAmt;
        // v3.12.0 — 밤하늘 별빛(반짝임) · 지평선 위로만 보인다
        if (uNight > 0.002) {
          vec2 sp = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0)));
          vec2 g = sp * vec2(64.0, 46.0);
          vec2 id = floor(g); vec2 f = fract(g) - 0.5;
          float h1 = h21(id);
          float h2 = h21(id + 7.13);
          float h3 = h21(id + 19.7);
          vec2 off = (vec2(h3, fract(h3 * 17.3)) - 0.5) * 0.62;
          float d2 = length(f - off);
          float bright = step(0.80, h1);
          float sz = mix(0.055, 0.12, h2);
          float star = smoothstep(sz, 0.0, d2) * bright;
          float tw = 0.62 + 0.38 * sin(uTime * (1.2 + h2 * 2.8) + h1 * 40.0);
          float horizonFade = smoothstep(0.015, 0.22, d.y);
          c += vec3(0.82, 0.90, 1.0) * star * tw * uNight * horizonFade * (0.5 + 0.5 * step(0.94, h2));
        }
        // 지평선 너머는 옅은 물안개(밤에는 어두운 물안개)색으로
        c = mix(c, uHorizon, smoothstep(0.005, -0.07, h) * 0.8);
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 24, 16), skyMat);
  sky.frustumCulled = false;
  root.add(sky);

  // 환경 반사 맵 (금동불상·청동 범종 광택용)
  function makeEnvCube() {
    const faces = [];
    for (let i = 0; i < 6; i++) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d');
      if (i === 2) { g.fillStyle = '#e6f5ff'; g.fillRect(0, 0, 64, 64); }
      else if (i === 3) { g.fillStyle = '#5c8f51'; g.fillRect(0, 0, 64, 64); }
      else {
        const gr = g.createLinearGradient(0, 0, 0, 64);
        gr.addColorStop(0, '#bfe6ff'); gr.addColorStop(0.5, '#fff4dc');
        gr.addColorStop(0.6, '#7fae62'); gr.addColorStop(1, '#3f6b3a');
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      }
      faces.push(c);
    }
    const t = new THREE.CubeTexture(faces);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }

  /* ══════════ 조명 ══════════ */
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x3f6b3c, 1.0);
  root.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.75);
  sun.position.set(26, 40, 24);
  sun.target.position.set(0, 0, -6);
  const SHADOW_SIZE = Math.max(256, Math.min(2048, Math.round(Number(opts.shadowSize) || 1024)));  // v3.14.10 — 모바일은 512로 시작
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -32;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 130;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  root.add(sun, sun.target);

  const hallLight = new THREE.PointLight(0xffc673, 38, 42, 1.5);
  hallLight.position.set(0, 9.5, -19.0);
  root.add(hallLight);
  const lanternLight = new THREE.PointLight(0xffd9a6, 20, 30, 1.7);
  lanternLight.position.set(0, 10.5, -10.5);
  root.add(lanternLight);
  const candleLight = new THREE.PointLight(0xffa64d, 4.6, 11, 1.7);
  candleLight.position.set(0, 3.4, -18.9);
  root.add(candleLight);
  const baseCandleLight = 4.6;

  /* 금빛 스포트라이트 3개 — 금동불좌상에 입체적인 금속 광택 */
  const buddhaSpots = [];
  [
    [-6.0, 11.2, -13.0, 56, 0xffc98a],
    [0, 11.6, -11.8, 68, 0xffd8a0],
    [6.0, 11.2, -13.0, 56, 0xffc98a]
  ].forEach(([x, y, z, power, color]) => {
    const sp = new THREE.SpotLight(color, power, 46, 0.52, 0.62, 1.35);
    sp.position.set(x, y, z);
    sp.target.position.set(0, 5.8, -22.4);
    sp.userData.base = power;
    root.add(sp, sp.target);
    buddhaSpots.push(sp);
  });
  // 후광 뒤 은은한 역광
  const backGlowLight = new THREE.PointLight(0xffbe62, 11, 20, 1.8);
  backGlowLight.position.set(0, 7.0, -24.0);
  root.add(backGlowLight);

  /* v3.14.11 — 공양 연출 전용 조명 1기 (불전함 · 대불 참배 · 관불의식 공용)
     PointLight 를 새로 켜고 끄면 라이트 수가 바뀌어 three.js 가 씬의 모든 MeshStandardMaterial 셰이더를
     다시 컴파일한다 → 불전함에 봉투를 넣는 순간 "잠시 멈춤"의 원인. 그래서 이 1기를 처음부터
     항상 켜진 상태(강도 0 · alwaysOn)로 두고, 연출 때 위치·색·강도만 바꿔 재사용한다(라이트 수 고정). */
  const fxLight = new THREE.PointLight(0xffc46a, 0, 6, 1.8);
  fxLight.position.set(0, 3.0, 0);
  fxLight.userData.alwaysOn = true;
  root.add(fxLight);
  const fxLightCtl = { I: 0, x: 0, y: 3, z: 0, color: 0xffc46a, dist: 6 };
  function wantFxLight(I, x, y, z, color, dist) {
    if (I <= fxLightCtl.I) return;
    fxLightCtl.I = I; fxLightCtl.x = x; fxLightCtl.y = y; fxLightCtl.z = z; fxLightCtl.color = color; fxLightCtl.dist = dist;
  }

  // 해돋이 — 수평선 위로 떠오르는 태양 (은은한 광휘 + 밝은 핵)
  const sunPos = SUN_DIR.clone().multiplyScalar(206);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffc987, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunGlow.position.copy(sunPos);
  sunGlow.scale.set(86, 86, 1);
  root.add(sunGlow);
  const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xfff1cf, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
  sunCore.position.copy(sunPos);
  sunCore.scale.set(24, 24, 1);
  root.add(sunCore);

  /* ══════════ 재질 ══════════ */
  const M = {
    stone: new THREE.MeshStandardMaterial({ map: texStone, roughness: 0.95 }),
    stonePlain: new THREE.MeshStandardMaterial({ color: 0xbdb5a2, roughness: 0.95 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x8f8877, roughness: 0.95 }),
    woodFloor: new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.82 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x5a341c, roughness: 0.8 }),
    woodRed: new THREE.MeshStandardMaterial({ color: 0x9c3323, roughness: 0.62 }),
    woodRedDark: new THREE.MeshStandardMaterial({ color: 0x7a2418, roughness: 0.7 }),
    dancheong: new THREE.MeshStandardMaterial({ map: texDancheong, roughness: 0.75 }),
    dancheongSide: new THREE.MeshStandardMaterial({ map: texDancheong, roughness: 0.75, side: THREE.DoubleSide }),
    roof: new THREE.MeshStandardMaterial({ map: texRoof, roughness: 0.86, metalness: 0.06, side: THREE.DoubleSide }),
    roofRidge: new THREE.MeshStandardMaterial({ color: 0x363e43, roughness: 0.85 }),
    eaveTrim: new THREE.MeshStandardMaterial({ color: 0x235c49, roughness: 0.7, side: THREE.DoubleSide }),
    plaster: new THREE.MeshStandardMaterial({ color: 0xece0c8, roughness: 0.95 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xe6b048, metalness: 0.65, roughness: 0.3, emissive: 0x4a2e07, emissiveIntensity: 0.4 }),
    goldLight: new THREE.MeshStandardMaterial({ color: 0xf7d070, metalness: 0.55, roughness: 0.32, emissive: 0x6b4a10, emissiveIntensity: 0.35 }),
    goldDark: new THREE.MeshStandardMaterial({ color: 0xb98a33, metalness: 0.6, roughness: 0.42, emissive: 0x33200a, emissiveIntensity: 0.3 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x9c7632, metalness: 0.72, roughness: 0.38, emissive: 0x241604, emissiveIntensity: 0.25 }),
    cushion: new THREE.MeshStandardMaterial({ color: 0x9e2f2b, roughness: 0.85 }),
    grass: new THREE.MeshStandardMaterial({ map: texGrass, roughness: 1, color: 0xffffff }),
    leafPine: new THREE.MeshStandardMaterial({ color: 0x2c7357, roughness: 0.9, flatShading: true }),
    leafRound: new THREE.MeshStandardMaterial({ color: 0x5aa958, roughness: 0.9, flatShading: true }),
    bark: new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.95 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf3ead7, roughness: 0.8 })
  };

  /* ══════════ 해안 절벽 위 터(풀밭) · 절벽 · 바다 · 기암괴석 ══════════ */
  const SEA_Y = -12.0;
  // 절벽 위 터(반도)의 해안선 반지름 — 앞(+z) 33.5m · 뒤(−z) 37m · 좌우 ±15.8m (둥근 초타원 + 굴곡)
  function coastR(th) {
    const c = Math.cos(th), s = Math.sin(th);
    const A = 15.2, Bf = 31.0, Bb = 35.0, p = 2.8;
    const B = s >= 0 ? Bf : Bb;
    let r = 1 / Math.pow(Math.pow(Math.abs(c) / A, p) + Math.pow(Math.abs(s) / B, p), 1 / p);
    r *= 1 + 0.04 * Math.sin(th * 5 + 0.7) + 0.028 * Math.sin(th * 9 + 2.1) + 0.016 * Math.sin(th * 15 + 0.4);
    return r;
  }
  const COAST_GLSL = `float coastR(float th){
    float c = cos(th), s = sin(th);
    float A = 15.2, Bf = 31.0, Bb = 35.0, p = 2.8;
    float B = s >= 0.0 ? Bf : Bb;
    float r = 1.0 / pow(pow(abs(c)/A, p) + pow(abs(s)/B, p), 1.0/p);
    r *= 1.0 + 0.04*sin(th*5.0+0.7) + 0.028*sin(th*9.0+2.1) + 0.016*sin(th*15.0+0.4);
    return r;
  }`;

  // 바위(화강암) 캔버스 텍스처
  const texRock = canvasTex(256, 256, (g) => {
    g.fillStyle = '#9d907c'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 256, y = Math.random() * 256, r = 6 + Math.random() * 24;
      const dark = Math.random() > 0.5;
      g.fillStyle = dark ? `rgba(70,58,44,${0.05 + Math.random() * 0.12})` : `rgba(228,214,188,${0.05 + Math.random() * 0.12})`;
      g.beginPath(); g.ellipse(x, y, r, r * (0.4 + Math.random() * 0.6), Math.random() * 3, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(52,42,30,0.3)'; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      let x = Math.random() * 256, y = Math.random() * 256;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (Math.random() - 0.5) * 70; y += 18 + Math.random() * 30; g.lineTo(x, y); }
      g.stroke();
    }
  }, 1, 1);

  // ── 절벽 위 풀밭 터 (해안선 모양 그대로) ──
  {
    const N = 112, RINGS = [0, 0.4, 0.75, 1.0];
    const pos = [], uv = [], idx = [];
    pos.push(0, -0.03, 0); uv.push(0, 0);
    for (let k = 1; k < RINGS.length; k++) {
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2, r = coastR(th) * RINGS[k];
        const x = Math.cos(th) * r, z = Math.sin(th) * r;
        pos.push(x, -0.03, z); uv.push(x / 3.65, z / 3.65);
      }
    }
    for (let i = 0; i < N; i++) idx.push(0, 1 + ((i + 1) % N), 1 + i);
    for (let k = 1; k < RINGS.length - 1; k++) {
      const base = 1 + (k - 1) * N, next = base + N;
      for (let i = 0; i < N; i++) {
        const a = base + i, b = base + ((i + 1) % N), c = next + i, d = next + ((i + 1) % N);
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const plateau = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texGrass, roughness: 1 }));
    plateau.receiveShadow = true;
    root.add(plateau);
  }

  // ── 해안 절벽면 (위 터 가장자리 → 바다 밑까지, 울퉁불퉁한 바위 절벽) ──
  {
    const N = 112;
    const sp = [-0.3, 1.3, 3.9, 7.4, 10.5];
    const ys = [-0.02, -2.4, -5.6, -9.2, SEA_Y - 2.5];
    const pos = [], uv = [], idx = [];
    for (let k = 0; k < sp.length; k++) {
      for (let i = 0; i <= N; i++) {
        const th = ((i % N) / N) * Math.PI * 2;
        const R0 = coastR(th);
        const jag = Math.sin(th * 13 + k * 1.7) * 0.6 + Math.sin(th * 23 + k * 0.9) * 0.4;
        const r = R0 + sp[k] + (k > 0 ? sp[k] * 0.22 * jag : 0);
        const y = ys[k] + (k > 0 && k < sp.length - 1 ? 0.9 * jag : 0);
        pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
        uv.push((th / (Math.PI * 2)) * 26, (k / (sp.length - 1)) * 3.2);
      }
    }
    for (let k = 0; k < sp.length - 1; k++) {
      for (let i = 0; i < N; i++) {
        const a = k * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const cliff = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texRock, color: 0xd8cdb8, roughness: 0.96, flatShading: true }));
    cliff.receiveShadow = true;
    root.add(cliff);
  }

  // ── 바다 — 잔잔히 일렁이는 푸른 물결 · 해돋이 금빛 윤슬 · 절벽 아래 백파 포말 ──
  const seaMat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: SUN_DIR },
      uDeep: { value: new THREE.Color(0x135a8a) },
      uShallow: { value: new THREE.Color(0x3cb6d2) },
      uSunCol: { value: new THREE.Color(0xffd592) },
      uFoamCol: { value: new THREE.Color(0xfffaf0) },
      uHazeWarm: { value: new THREE.Color(0xffdcae) },
      uHazeCool: { value: new THREE.Color(0xcfe4ee) }
    },
    vertexShader: `varying vec3 vW;
      void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uSunDir; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSunCol;
      uniform vec3 uFoamCol; uniform vec3 uHazeWarm; uniform vec3 uHazeCool;
      varying vec3 vW;
      ${COAST_GLSL}
      float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        float a = hash21(i), b = hash21(i+vec2(1.0,0.0)), c = hash21(i+vec2(0.0,1.0)), d = hash21(i+vec2(1.0,1.0));
        return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
      void main(){
        vec2 p = vW.xz;
        float t = uTime;
        float dCam = length(p - cameraPosition.xz);
        // 잔잔히 일렁이는 물결 법선
        vec2 g = vec2(0.0);
        g += vec2(0.85, 0.3) * cos(dot(p, vec2(0.85, 0.3)) * 0.45 + t * 0.85) * 0.085;
        g += vec2(-0.35, 0.9) * cos(dot(p, vec2(-0.35, 0.9)) * 0.85 + t * 1.15) * 0.055;
        g += vec2(0.6, -0.65) * cos(dot(p, vec2(0.6, -0.65)) * 1.6 + t * 1.6) * 0.035;
        g += vec2(0.15, 0.98) * cos(dot(p, vec2(0.15, 0.98)) * 3.0 + t * 2.2) * 0.022;
        float n1 = vnoise(p * 0.18 + vec2(t * 0.12, -t * 0.07));
        float n2 = vnoise(p * 0.55 + vec2(-t * 0.22, t * 0.16));
        g += vec2(n1 - 0.5, n2 - 0.5) * 0.3;
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));

        vec3 viewV = normalize(cameraPosition - vW);
        float ndv = max(dot(viewV, n), 0.0);
        float fres = pow(1.0 - ndv, 3.0);
        vec3 water = mix(uDeep, uShallow, 0.35 + 0.3 * n1 + 0.35 * fres);
        // 잔물결 마루의 옅은 하이라이트
        water += vec3(0.55, 0.82, 0.92) * smoothstep(0.62, 0.9, n2) * (0.05 + 0.08 * fres);

        // 해돋이 방향의 금빛 윤슬 — 반사 고도가 맞는 띠를 따라 반짝인다
        vec3 vfrag = normalize(vW - cameraPosition);     // 카메라 → 바다 조각
        float az = dot(normalize(vec2(vfrag.x, vfrag.z) + 1e-4), normalize(vec2(uSunDir.x, uSunDir.z)));
        float band = exp(-pow(((-vfrag.y) - uSunDir.y) * 9.0, 2.0));          // 태양 고도와 반사 고도 일치
        float azm = pow(max(az, 0.0), 70.0) + 0.3 * pow(max(az, 0.0), 9.0);    // 태양 방위 쪽 길
        float glint = 0.55 * vnoise(p * 1.6 + vec2(t * 0.7, t * 0.3)) + 0.45 * vnoise(p * 3.1 - vec2(t * 0.5, -t * 0.45));
        float glit = band * azm * (0.3 + 0.7 * smoothstep(0.38, 0.78, glint));
        vec3 hv = normalize(viewV + uSunDir);
        float hdot = max(dot(n, hv), 0.0);
        float spec = pow(hdot, 150.0);
        float spec2 = pow(hdot, 20.0);
        water += uSunCol * (spec * 2.6 + spec2 * 0.5 + glit * 1.7 * (0.7 + 0.3 * sin(p.x * 1.3 + p.y * 0.9 + t * 1.6)));

        // 해안선 포말 (절벽 아래 백파 · 밀려오는 물결)
        float th = atan(p.y, p.x);
        float rr = length(p);
        float shore = coastR(th) + 10.5;
        float ds = rr - shore;
        float ripple = sin(rr * 0.8 - t * 1.35 + n1 * 4.5) * 0.5 + 0.5;
        float foam = smoothstep(7.0, 0.0, ds) * smoothstep(-0.8, 0.6, ds);
        foam *= 0.25 + 0.75 * smoothstep(0.45, 0.9, ripple);
        float band2 = smoothstep(1.4, 0.0, abs(ds - 3.6 - 1.3 * sin(t * 0.7 + th * 3.0)));
        foam = clamp(foam + band2 * ripple * 0.55, 0.0, 1.0);
        // 멀리서도 보이는 흰 파도 줄 — 밀려왔다 사라지는 물결 마루
        float w1 = smoothstep(1.6, 0.0, abs(ds - 7.5 - 1.4 * sin(t * 0.7 + th * 5.0))) * (0.35 + 0.65 * smoothstep(0.35, 0.8, ripple));
        float w2 = smoothstep(1.4, 0.0, abs(ds - 15.0 - 1.8 * sin(t * 0.6 + th * 4.0 + 1.3))) * (0.2 + 0.7 * smoothstep(0.45, 0.85, n2));
        float w3 = smoothstep(1.2, 0.0, abs(ds - 24.0 - 2.2 * sin(t * 0.5 + th * 3.0 + 2.1))) * (0.15 + 0.6 * smoothstep(0.5, 0.9, n1));
        foam = clamp(foam + w1 * 0.6 + w2 * 0.5 + w3 * 0.4, 0.0, 1.0);
        water = mix(water, vec3(0.32, 0.74, 0.80), smoothstep(16.0, 2.0, ds) * 0.35);
        water = mix(water, uFoamCol, foam * 0.88);

        // 수평선 근처 안개 (하늘빛과 이어지도록)
        vec2 toP = normalize(p - cameraPosition.xz + 1e-4);
        float az2 = dot(toP, normalize(vec2(uSunDir.x, uSunDir.z)));
        vec3 hz = mix(uHazeCool, uHazeWarm, smoothstep(-0.3, 1.0, az2));
        water = mix(water, hz, smoothstep(140.0, 214.0, dCam) * 0.85);
        gl_FragColor = vec4(water, 1.0);
      }`
  });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(214, 96), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, SEA_Y, 0);
  root.add(sea);

  const foamRings = [];
  let foamMat = null;

  // ── 기암괴석 — 절벽 위 가장자리 바위 · 바다에 솟은 해식암 ──
  {
    const rockMat = new THREE.MeshStandardMaterial({ map: texRock, color: 0xffffff, roughness: 0.95, flatShading: true });
    const rocks = [];
    const rimN = 44;
    for (let i = 0; i < rimN; i++) {
      const th = (i / rimN) * Math.PI * 2 + 0.17 * Math.sin(i * 2.1);
      const deg = ((th * 180 / Math.PI) + 360) % 360;
      if (deg > 74 && deg < 106) continue;            // 일주문 정면 너머(바다 전망)는 비워 둔다
      const R0 = coastR(th);
      const r = R0 + 0.1 + ((i * 7) % 5) * 0.5;
      const s = 1.15 + ((i * 11) % 7) * 0.24;
      const sy = s * 0.95;
      let rx0 = Math.cos(th) * r, rz0 = Math.sin(th) * r;
      if (nearBridgeCorridor(rx0, rz0, 1.0)) continue;   // v3.5.0: 다리(BRIDGE1·BRIDGE4) 어귀·상판 위로 바위가 삐져나오지 않게 비운다
      // v3.10.1: 야외 공양단 뒤 포대화상 자리 — 바로 뒤쪽 가장자리 바위를 살짝 뒤로 물려 동상이 여유 있게 서게 한다
      if (rx0 < -11 && rz0 > 4 && rz0 < 15) { rx0 += Math.cos(th) * 1.4; rz0 += Math.sin(th) * 1.4; }
      rocks.push([rx0, -0.42 * sy, rz0, s * 1.5, sy, s * 1.25, i * 0.7]);
    }
    // 바다에 우뚝 솟은 기암(해식암) — 터 가장자리 너머로 우뚝 솟아 바다 전경의 멋을 살린다
    // v3.5.0: 서쪽(-27.5, 3.0) 해식암은 네 번째 다리(BRIDGE4) 자리와 겹쳐 삭제
    // v3.12.1: 동쪽 섬(제2대웅전 구역)이 넓어지며 섬 안으로 들어와 버린 해식암 [30.0, -3.5] · [33.0, 11.5] 삭제
    //   · (30, -3.5)는 제2대웅전 왼쪽 마루·기단을 뚫고 솟아 있었고(대표님 제보 캡처), (33, 11.5)는 섬 잔디·보행로 한가운데 박혀 있었다
    //   · 동쪽 섬 영역(해안선 + 2m) 안에 드는 해식암은 놓지 않는다 — 섬 확장 때 다시 섬 안에 남는 일이 없도록
    const inEastIsland = (x, z) => {
      const dx = x - ISLAND.cx, dz = z - ISLAND.cz;
      return Math.hypot(dx, dz) < islandR(Math.atan2(dz, dx)) + 2.0;
    };
    const stacks = [
      [-24.5, 23.5, 2.4, 7.6, 2.2],
      [25.5, 22.5, 2.6, 8.2, 2.3], [21.0, 33.5, 2.2, 7.4, 2.0], [-16.5, 34.5, 1.8, 6.6, 1.7],
      [-31.5, -11.5, 2.6, 7.0, 2.4], [13.5, 40.0, 2.0, 6.4, 1.9], [-8.5, 41.0, 1.7, 6.0, 1.6]
    ].filter(([x, z]) => !nearBridgeCorridor(x, z, 1.5) && !inEastIsland(x, z));
    const foamGeo = new THREE.CircleGeometry(1, 20);
    const texFoamRing = canvasTex(128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,0.0)');
      gr.addColorStop(0.45, 'rgba(255,255,255,0.55)');
      gr.addColorStop(0.72, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.86, 'rgba(255,255,255,0.55)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }, 1, 1);
    foamMat = new THREE.MeshBasicMaterial({ map: texFoamRing, color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false });
    stacks.forEach(([x, z, sx, sy, sz], i) => {
      rocks.push([x, SEA_Y + sy * 0.82, z, sx, sy, sz, i * 1.3]);
      rocks.push([x + sz * 1.15, SEA_Y + sy * 0.28, z + 0.8, sx * 0.6, sy * 0.34, sz * 0.6, i * 2.1]);
      rocks.push([x - sz * 1.05, SEA_Y + sy * 0.2, z - 0.5, sx * 0.5, sy * 0.26, sz * 0.5, i * 3.1]);
      // 기암 물결에 부서지는 흰 포말 고리 (수면)
      const ring = new THREE.Mesh(foamGeo, foamMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, SEA_Y + 0.12, z);
      ring.userData.r = Math.max(sx, sz) * 2.3;
      ring.scale.setScalar(ring.userData.r);
      foamRings.push(ring);
      root.add(ring);
    });
    const inst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockMat, rocks.length);
    const rcol = new THREE.Color();
    rocks.forEach(([x, y, z, sx, sy, sz, rot], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rot * 0.6, rot, rot * 0.4);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
      rcol.setHSL(0.095 + (i % 5) * 0.008, 0.09 + (i % 3) * 0.015, 0.56 + (i % 4) * 0.035);
      inst.setColorAt(i, rcol);
    });
    inst.receiveShadow = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    root.add(inst);
  }

  /* ══════════ 땅 · 마당 · 연못 ══════════ */
  texGrass.wrapS = texGrass.wrapT = THREE.RepeatWrapping;
  texGrass.repeat.set(1, 1);

  // 마당 돌바닥 (v3.9.0: 좌우 2m씩 넓혀 26.8m — 공동 이벤트·보행 여백)
  texStone.wrapS = texStone.wrapT = THREE.RepeatWrapping;
  texStone.repeat.set(8, 6);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(26.8, 17.8), M.stone);
  court.rotation.x = -Math.PI / 2;
  court.position.set(0, 0.005, 4.05);
  court.receiveShadow = true;
  root.add(court);

  // 산책로
  const texPath = texStone.clone();
  texPath.needsUpdate = true;
  texPath.wrapS = texPath.wrapT = THREE.RepeatWrapping;
  texPath.repeat.set(1.6, 5);
  const pathMat = new THREE.MeshStandardMaterial({ map: texPath, roughness: 0.95 });
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 15.6), pathMat);
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.006, 20.6);
  path.receiveShadow = true;
  root.add(path);

  // 마당 테두리 (동쪽은 다리로 나가는 어귀 z 0.25~2.75, 서쪽은 네 번째 다리 어귀 z −1.3~2.1을 비워 둔다)
  const borderMat = M.stoneDark;
  const b1a = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 5.1), borderMat); b1a.position.set(13.4, 0.04, -2.3); root.add(b1a);
  const b1b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 10.2), borderMat); b1b.position.set(13.4, 0.04, 7.85); root.add(b1b);
  const b2a = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 10.85), borderMat); b2a.position.set(-13.4, 0.04, 7.525); root.add(b2a);
  const b2b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 3.55), borderMat); b2b.position.set(-13.4, 0.04, -3.075); root.add(b2b);
  const b3 = new THREE.Mesh(new THREE.BoxGeometry(26.8, 0.09, 0.4), borderMat); b3.position.set(0, 0.04, 12.95); root.add(b3);

  // 다리로 이어지는 돌길 (마당 동쪽 어귀 → 아치 다리 입구)
  {
    const texApproach = texStone.clone();
    texApproach.needsUpdate = true;
    texApproach.wrapS = texApproach.wrapT = THREE.RepeatWrapping;
    texApproach.repeat.set(2.4, 1.4);
    const approachMat = new THREE.MeshStandardMaterial({ map: texApproach, roughness: 0.95 });
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.7), approachMat);
    ap.rotation.x = -Math.PI / 2;
    ap.position.set(13.35, 0.008, 1.5);
    ap.receiveShadow = true;
    root.add(ap);
  }

  // 산책로 가장자리 돌
  {
    const g = new THREE.BoxGeometry(0.3, 0.17, 0.8);
    const list = [];
    for (let z = 13.4; z <= 25.2; z += 1.3) { list.push([-2.62, z]); list.push([2.62, z]); }
    const inst = new THREE.InstancedMesh(g, M.stonePlain, list.length);
    list.forEach(([x, z], i) => {
      dummy.position.set(x, 0.085, z); dummy.rotation.set(0, (Math.random() - 0.5) * 0.08, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    });
    inst.castShadow = true; inst.receiveShadow = true;
    root.add(inst);
  }

  // 연못
  const pond = MAP.pond;
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3f95bd, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.88,
    emissive: 0x0d3b4f, emissiveIntensity: 0.5
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 40), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.scale.set(2.7, 1.9, 1);
  water.position.set(pond.x, 0.05, pond.z);
  root.add(water);
  // 연못 돌 테두리
  {
    const g = new THREE.DodecahedronGeometry(0.34, 0);
    const n = 20;
    const inst = new THREE.InstancedMesh(g, M.stonePlain, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = 0.92 + Math.random() * 0.12;
      dummy.position.set(pond.x + Math.cos(a) * 2.9 * rr, 0.1, pond.z + Math.sin(a) * 2.1 * rr);
      dummy.rotation.set(Math.random(), Math.random() * 3, Math.random());
      const s = 0.7 + Math.random() * 0.7;
      dummy.scale.set(s * 1.3, s * 0.7, s);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    }
    inst.receiveShadow = true;
    root.add(inst);
  }
  // 연잎 · 연꽃
  const pads = new THREE.MeshStandardMaterial({ color: 0x3f8d52, roughness: 0.7, side: THREE.DoubleSide });
  [[-1.1, 0.5, 0.36], [0.7, -0.7, 0.3], [1.2, 0.5, 0.26], [-0.4, -0.9, 0.24]].forEach(([dx, dz, r]) => {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(r, 16, 0.3, Math.PI * 2 - 0.6), pads);
    pad.rotation.x = -Math.PI / 2; pad.rotation.z = Math.random() * 3;
    pad.position.set(pond.x + dx, 0.075, pond.z + dz);
    root.add(pad);
  });
  const lotusPink = new THREE.MeshStandardMaterial({ color: 0xff9ec2, roughness: 0.6, emissive: 0x5a2036, emissiveIntensity: 0.3 });
  [[-0.5, 0.8], [1.0, -0.4]].forEach(([dx, dz]) => {
    const f = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 5), lotusPink);
      const a = (i / 7) * Math.PI * 2;
      petal.position.set(Math.cos(a) * 0.08, 0.1, Math.sin(a) * 0.08);
      petal.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
      f.add(petal);
    }
    f.position.set(pond.x + dx, 0.08, pond.z + dz);
    root.add(f);
  });

  /* ══════════ 대응전 (법당) ══════════ */
  const HALL = {
    cz: -15.0, w: 22.4, d: 20.4, floorY: 0.9,
    frontZ: -4.8, backZ: -25.2, ceilY: 12.15, eaveY: 11.5, apexY: 16.7
  };
  const hall = new THREE.Group();
  root.add(hall);
  const HALL_Z = HALL.cz;

  // 기단 (돌 바닥)
  const platform = new THREE.Mesh(new THREE.BoxGeometry(24.2, 0.86, 21.4), new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95 }));
  platform.material.map.wrapS = platform.material.map.wrapT = THREE.RepeatWrapping;
  platform.material.map.repeat.set(9, 7);
  platform.material.map.needsUpdate = true;
  platform.position.set(0, 0.43, -14.9);
  platform.receiveShadow = true; platform.castShadow = true;
  hall.add(platform);

  // 마루
  texWood.wrapS = texWood.wrapT = THREE.RepeatWrapping;
  texWood.repeat.set(9, 8);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(HALL.w, 0.07, HALL.d), M.woodFloor);
  floor.position.set(0, 0.868, HALL.cz);
  floor.receiveShadow = true;
  hall.add(floor);

  // 계단 (3단 · 넓은 돌계단)
  const stepMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xd8d2c2 });
  stepMat.map.wrapS = stepMat.map.wrapT = THREE.RepeatWrapping;
  stepMat.map.repeat.set(3, 0.4);
  stepMat.map.needsUpdate = true;
  [[0.675, -4.49, 0.42], [0.45, -4.07, 0.42], [0.225, -3.65, 0.42]].forEach(([h, z, d]) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(9.8, h, d), stepMat);
    st.position.set(0, h / 2, z);
    st.castShadow = true; st.receiveShadow = true;
    hall.add(st);
  });
  // 계단 양옆 돌난간
  [-1, 1].forEach((sx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.72, 0.34), M.stonePlain);
    rail.position.set(sx * 8.1, 1.26, -4.82);
    rail.castShadow = true;
    hall.add(rail);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(7.34, 0.15, 0.48), M.stoneDark);
    cap.position.set(sx * 8.1, 1.66, -4.82);
    hall.add(cap);
  });

  // 기둥 — 굵고 높은 대웅전 기둥
  function makeColumn(x, z, topY = 11.4) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.3, 16), M.stonePlain);
    base.position.y = 0.9 + 0.15; base.castShadow = true; base.receiveShadow = true;
    g.add(base);
    const shaftH = topY - (0.9 + 0.3);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.43, shaftH, 20), M.woodRed);
    shaft.position.y = 0.9 + 0.3 + shaftH / 2; shaft.castShadow = true;
    g.add(shaft);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.34, 20), new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 }));
    band.position.y = topY - 0.22; g.add(band);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 20), M.gold);
    ring.rotation.x = Math.PI / 2; ring.position.y = topY - 0.62; g.add(ring);
    g.position.set(x, 0, z);
    hall.add(g);
  }
  [-10.75, -5.0, 5.0, 10.75].forEach((x) => makeColumn(x, -5.1));
  [-10.75, 10.75].forEach((x) => { makeColumn(x, -10.05); makeColumn(x, -15.0); makeColumn(x, -19.95); makeColumn(x, -24.9); });

  // 들보 (단청)
  function beam(w, h, d, x, y, z, repX = 4) {
    const m = M.dancheong.clone();
    m.map = texDancheong.clone();
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
    m.map.repeat.set(repX, 1);
    m.map.needsUpdate = true;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = true;
    hall.add(b);
    return b;
  }
  beam(22.2, 0.72, 0.58, 0, 11.42, -5.1, 17);
  beam(22.2, 0.72, 0.58, 0, 11.42, -24.9, 17);
  beam(0.52, 0.7, 19.8, -10.75, 11.42, -15.0, 15);
  beam(0.52, 0.7, 19.8, 10.75, 11.42, -15.0, 15);
  beam(0.46, 0.6, 19.8, -5.0, 11.42, -15.0, 15);
  beam(0.46, 0.6, 19.8, 5.0, 11.42, -15.0, 15);
  beam(21.4, 0.44, 0.46, 0, 10.86, -5.1, 17);

  // 천장
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x7a5634, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x241407, emissiveIntensity: 0.35 });
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(21.9, 0.12, 19.9), ceilMat);
  ceiling.position.set(0, HALL.ceilY, HALL.cz);
  hall.add(ceiling);
  // 천장 단청 들보
  const ceilBeamMat = M.dancheong.clone();
  ceilBeamMat.map = texDancheong.clone();
  ceilBeamMat.map.wrapS = ceilBeamMat.map.wrapT = THREE.RepeatWrapping;
  ceilBeamMat.map.repeat.set(24, 1);
  ceilBeamMat.map.needsUpdate = true;
  ceilBeamMat.emissive = new THREE.Color(0x0c2a20);
  ceilBeamMat.emissiveIntensity = 0.5;
  for (let z = -6.4; z >= -24.4; z -= 1.6) {
    const cb = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.3, 0.3), ceilBeamMat);
    cb.position.set(0, 11.95, z);
    hall.add(cb);
  }

  /* ── 측벽: 닫힌 벽이 아니라 전통 한옥 격자 창호 + 기둥의 개방 구조 ── */
  // 격자 문살 텍스처 (투명 바탕 · 나무 살)
  const texLattice = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const wood = '#7d4c22', woodD = '#5b3517';
    g.fillStyle = wood;
    const cells = 4;
    const step = w / cells;
    for (let i = 0; i <= cells; i++) {
      g.fillRect(i * step - 3, 0, 6, h);
      g.fillRect(0, i * step - 3, w, 6);
    }
    // 세살(가는 살) — 중간마다 한 줄 더
    g.fillStyle = woodD;
    for (let i = 0; i <= cells; i++) {
      g.fillRect(i * step + step / 2 - 1.2, 0, 2.4, h);
      g.fillRect(0, i * step + step / 2 - 1.2, w, 2.4);
    }
  }, 1, 1);
  texLattice.wrapS = texLattice.wrapT = THREE.RepeatWrapping;

  const windowBayZ = [-5.1, -10.05, -15.0, -19.95, -24.9];
  const winBottom = 1.95, winTop = 9.55;
  const bayWoodMat = M.woodRedDark;
  const latticeMat = new THREE.MeshStandardMaterial({
    map: texLattice, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide,
    roughness: 0.8, color: 0xffffff, emissive: 0x1a0f06, emissiveIntensity: 0.25
  });
  [-1, 1].forEach((sx) => {
    // 창호 아래 원목 벽판 (허리까지)
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.34, winBottom - 0.9, 19.9), M.woodDark);
    panel.position.set(sx * 11.2, 0.9 + (winBottom - 0.9) / 2, HALL.cz);
    panel.receiveShadow = true; panel.castShadow = true;
    hall.add(panel);
    // 창호 위 회바름 벽 + 단청 띠
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.32, HALL.ceilY - winTop, 19.9), M.plaster);
    upper.position.set(sx * 11.2, (HALL.ceilY + winTop) / 2, HALL.cz);
    upper.receiveShadow = true; upper.castShadow = true;
    hall.add(upper);

    // 각 칸(bay)마다 큰 창호
    for (let b = 0; b < windowBayZ.length - 1; b++) {
      const z0 = windowBayZ[b], z1 = windowBayZ[b + 1];
      const zc = (z0 + z1) / 2, bw = Math.abs(z1 - z0) - 0.55;
      const wh = winTop - winBottom;
      const lat = latticeMat.clone();
      lat.map = texLattice.clone();
      lat.map.wrapS = lat.map.wrapT = THREE.RepeatWrapping;
      lat.map.repeat.set(bw / 2.25, wh / 2.25);
      lat.map.needsUpdate = true;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(bw, wh), lat);
      mesh.position.set(sx * 11.17, (winBottom + winTop) / 2, zc);
      mesh.rotation.y = sx * Math.PI / 2;
      hall.add(mesh);

      // 창호 틀 (상·하·중간 창방) 및 세로 울거미
      [[winBottom, 0.22], [(winBottom + winTop) / 2, 0.16], [winTop, 0.26]].forEach(([y, h]) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, h, bw + 0.1), bayWoodMat);
        bar.position.set(sx * 11.18, y, zc);
        bar.castShadow = true;
        hall.add(bar);
      });
      [[z0 + 0.285, 0.14], [z1 - 0.285, 0.14]].forEach(([z, w]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, wh, w + 0.1), bayWoodMat);
        post.position.set(sx * 11.18, (winBottom + winTop) / 2, z);
        hall.add(post);
      });
    }
  });
  // 벽 상단 단청 띠 (좌·우·뒤)
  {
    const bandMat = M.dancheong.clone();
    bandMat.map = texDancheong.clone();
    bandMat.map.wrapS = bandMat.map.wrapT = THREE.RepeatWrapping;
    bandMat.map.repeat.set(16, 1);
    bandMat.map.needsUpdate = true;
    for (const sx of [-1, 1]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 19.9), bandMat);
      band.position.set(sx * 11.0, 10.2, HALL.cz);
      hall.add(band);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 19.9), M.woodDark);
      rail.position.set(sx * 11.0, 9.72, HALL.cz);
      hall.add(rail);
    }
  }

  // 뒤벽
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(22.6, HALL.ceilY - 0.9, 0.3), M.plaster);
  backWall.position.set(0, (HALL.ceilY + 0.9) / 2, HALL.backZ);
  backWall.receiveShadow = true; backWall.castShadow = true;
  hall.add(backWall);
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(22.6, 1.05, 0.34), M.woodDark);
  backPanel.position.set(0, 1.425, HALL.backZ + 0.02);
  hall.add(backPanel);
  // 뒤벽 단청 띠 — 빈 벽이 허전하지 않게
  {
    const bandMat = M.dancheong.clone();
    bandMat.map = texDancheong.clone();
    bandMat.map.wrapS = bandMat.map.wrapT = THREE.RepeatWrapping;
    bandMat.map.repeat.set(16, 1);
    bandMat.map.needsUpdate = true;
    const bandB = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.5, 0.12), bandMat);
    bandB.position.set(0, 10.2, HALL.backZ + 0.2);
    hall.add(bandB);
  }

  /* ── 앞쪽: 활짝 열린 출입구 (기둥만 남기고 벽 없음) ── */

  /* ── 후불탱화 (금빛 불화 · 대응전 뒷벽) ── */
  let taenghwaMesh = null;
  let taenghwaTex = null;
  {
    const size = { w: 17.2, h: 9.0 };
    const tgY = 6.15;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x8d5a1c, metalness: 0.55, roughness: 0.55, emissive: 0x2a1705, emissiveIntensity: 0.3 });
    // 탱화 바탕(액자) — 이미지 로드 전에도 어둡지 않게
    const backing = new THREE.Mesh(new THREE.PlaneGeometry(size.w, size.h), new THREE.MeshStandardMaterial({ color: 0x7a4a18, roughness: 0.85, emissive: 0x2c1a06, emissiveIntensity: 0.4 }));
    backing.position.set(0, tgY, HALL.backZ + 0.17);
    hall.add(backing);

    const frameT = new THREE.Mesh(new THREE.BoxGeometry(size.w + 0.5, 0.26, 0.12), frameMat);
    frameT.position.set(0, tgY + size.h / 2 + 0.13, HALL.backZ + 0.2); hall.add(frameT);
    const frameB = frameT.clone(); frameB.position.y = tgY - size.h / 2 - 0.13; hall.add(frameB);
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.26, size.h + 0.52, 0.12), frameMat);
    frameL.position.set(-size.w / 2 - 0.13, tgY, HALL.backZ + 0.2); hall.add(frameL);
    const frameR2 = frameL.clone(); frameR2.position.x = size.w / 2 + 0.13; hall.add(frameR2);

    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.02, emissive: 0x2a1c0c, emissiveIntensity: 0.26 });
    taenghwaMesh = new THREE.Mesh(new THREE.PlaneGeometry(size.w, size.h), mat);
    taenghwaMesh.position.set(0, tgY, HALL.backZ + 0.21);
    hall.add(taenghwaMesh);

    const loader = new THREE.TextureLoader();
    const url = (() => { try { return new URL('assets/taenghwa.png', document.baseURI).href; } catch (e) { return './assets/taenghwa.png'; } })();
    loader.load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      taenghwaTex = tex;
      mat.map = tex;
      mat.emissiveMap = tex;
      mat.emissiveIntensity = 0.24;
      mat.needsUpdate = true;
    }, undefined, () => { /* 이미지가 없어도 금빛 바탕으로 보인다 */ });
  }

  // ── 기와지붕 (팔작지붕 곡면) ──
  function makeRoofHalf(sign) {
    const su = 28, sv = 8;
    const pos = [], uvs = [], idx = [];
    for (let iv = 0; iv <= sv; iv++) {
      const v = iv / sv;
      for (let iu = 0; iu <= su; iu++) {
        const u = (iu / su) * 2 - 1;
        const ax = Math.abs(u);
        const x = u * (9.7 + 5.7 * Math.pow(v, 0.9));
        const z = HALL_Z + sign * (v * 10.4 + ax * ax * 0.9 * v * v);
        let y = HALL.apexY - (HALL.apexY - HALL.eaveY) * Math.pow(v, 0.82);
        y += 1.35 * Math.pow(ax, 2.4) * Math.pow(v, 2);
        pos.push(x, y, z);
        uvs.push((u * 0.5 + 0.5) * 5.2, v * 7.2);
      }
    }
    for (let iv = 0; iv < sv; iv++) {
      for (let iu = 0; iu < su; iu++) {
        const a = iv * (su + 1) + iu, b = a + 1, c = a + (su + 1), d = c + 1;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function makeEaveTrim(sign) {
    const su = 28;
    const pos = [], idx = [];
    for (let iu = 0; iu <= su; iu++) {
      const u = (iu / su) * 2 - 1;
      const ax = Math.abs(u);
      const x = u * 15.4;
      const z = HALL_Z + sign * (10.4 + ax * ax * 0.9);
      const y = HALL.eaveY + 1.35 * Math.pow(ax, 2.4);
      pos.push(x, y + 0.02, z, x, y - 0.28, z);
    }
    for (let iu = 0; iu < su; iu++) {
      const a = iu * 2, b = a + 1, c = a + 2, d = a + 3;
      if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const roofFront = new THREE.Mesh(makeRoofHalf(1), M.roof);
  const roofBack = new THREE.Mesh(makeRoofHalf(-1), M.roof);
  roofFront.receiveShadow = true; roofBack.receiveShadow = true;
  hall.add(roofFront, roofBack);
  const trimF = new THREE.Mesh(makeEaveTrim(1), M.eaveTrim);
  const trimB = new THREE.Mesh(makeEaveTrim(-1), M.eaveTrim);
  hall.add(trimF, trimB);

  // 용마루 · 망와 장식
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.72, 0.82), M.roofRidge);
  ridge.position.set(0, HALL.apexY - 0.12, HALL_Z); hall.add(ridge);
  const ridgeTop = new THREE.Mesh(new THREE.BoxGeometry(19.9, 0.2, 0.4), new THREE.MeshStandardMaterial({ color: 0x4c565c, roughness: 0.8 }));
  ridgeTop.position.set(0, HALL.apexY + 0.24, HALL_Z); hall.add(ridgeTop);
  [-1, 1].forEach((sx) => {
    const orn = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.15, 6), M.roofRidge);
    orn.position.set(sx * 9.5, HALL.apexY + 0.42, HALL_Z);
    orn.rotation.z = -sx * 0.3;
    hall.add(orn);
    const orn2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.84), M.roofRidge);
    orn2.position.set(sx * 9.4, HALL.apexY + 0.14, HALL_Z); hall.add(orn2);
  });
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), M.gold);
  finial.position.set(0, HALL.apexY + 0.54, HALL_Z); hall.add(finial);
  const finialStem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.22, 0.46, 10), M.goldDark);
  finialStem.position.set(0, HALL.apexY + 0.3, HALL_Z); hall.add(finialStem);

  // 처마 서까래 (인스턴스) + 흰 끝
  {
    const n = 45;
    const rGeo = new THREE.CylinderGeometry(0.075, 0.075, 2.75, 6);
    const tipGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.16, 8);
    const rafMat = new THREE.MeshStandardMaterial({ color: 0x2a6b58, roughness: 0.8 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xf1e7cf, roughness: 0.8 });
    const inst = new THREE.InstancedMesh(rGeo, rafMat, n);
    const tips = new THREE.InstancedMesh(tipGeo, tipMat, n);
    const dir = new THREE.Vector3(0, -Math.sin(0.42), Math.cos(0.42));
    for (let i = 0; i < n; i++) {
      const x = -11.0 + i * 0.5;
      const cy = 11.66, cz = -4.3;
      dummy.position.set(x, cy, cz);
      dummy.rotation.set(1.99, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x + dir.x * 1.32, cy + dir.y * 1.32, cz + dir.z * 1.32);
      dummy.updateMatrix();
      tips.setMatrixAt(i, dummy.matrix);
    }
    hall.add(inst, tips);
  }
  // 처마 밑 천장판 (단청)
  const soffitMat = M.dancheong.clone();
  soffitMat.side = THREE.DoubleSide;
  soffitMat.map = texDancheong.clone();
  soffitMat.map.wrapS = soffitMat.map.wrapT = THREE.RepeatWrapping;
  soffitMat.map.repeat.set(22, 1);
  soffitMat.map.needsUpdate = true;
  soffitMat.emissive = new THREE.Color(0x0d3327);
  soffitMat.emissiveIntensity = 0.55;
  soffitMat.color = new THREE.Color(0x9a9a9a);
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.1, 2.5), soffitMat);
  soffit.position.set(0, 11.6, -4.25);
  hall.add(soffit);

  // 대웅전 현판 (앞 들보 아래)
  {
    const pm = new THREE.MeshStandardMaterial({ map: texPlaque('대웅전'), roughness: 0.45, metalness: 0.4, emissive: 0x2a1a04, emissiveIntensity: 0.35 });
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.62, 0.18), pm);
    plaque.position.set(0, 10.3, -5.0);
    plaque.castShadow = true;
    hall.add(plaque);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(5.3, 1.86, 0.12), M.woodRedDark);
    frame.position.set(0, 10.3, -5.1);
    hall.add(frame);
    // 매단 줄
    [-1, 1].forEach((sx) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), M.woodDark);
      rope.position.set(sx * 1.9, 11.15, -5.04);
      hall.add(rope);
    });
  }

  /* ══════════ 불단 · 다단 연화대좌 ══════════ */
  const altar = new THREE.Group();
  hall.add(altar);

  const put = (parent, geo, m, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // 불단 받침 (수미단)
  const altarBase = put(altar, new THREE.BoxGeometry(13.6, 1.1, 5.4), M.woodDark, 0, 1.45, -22.3);
  const altarFace = put(altar, new THREE.BoxGeometry(13.2, 0.8, 0.06), M.dancheong, 0, 1.45, -19.58);
  const altarTrim = put(altar, new THREE.BoxGeometry(13.75, 0.12, 5.5), M.gold, 0, 2.02, -22.3);
  // 불단 계단 (앞쪽 2단)
  put(altar, new THREE.BoxGeometry(11.0, 0.34, 0.8), M.woodRedDark, 0, 0.9 + 0.17, -19.35);
  put(altar, new THREE.BoxGeometry(10.0, 0.3, 0.7), M.woodRedDark, 0, 0.9 + 0.42, -19.7);

  const lotusGold = new THREE.MeshStandardMaterial({ color: 0xe7bb60, metalness: 0.8, roughness: 0.34, emissive: 0x4a2f08, emissiveIntensity: 0.28 });
  const lotusPetal = new THREE.MeshStandardMaterial({ color: 0xf3cd79, metalness: 0.78, roughness: 0.32, emissive: 0x53340a, emissiveIntensity: 0.3 });

  // 1단 — 아래 받침
  const dais1 = put(altar, new THREE.CylinderGeometry(2.5, 2.75, 0.36, 40), lotusGold, 0, 2.18, -22.3);
  // 2단 — 연꽃잎 1열 (28장)
  {
    const n = 28;
    const pg = new THREE.SphereGeometry(0.5, 10, 8);
    const inst = new THREE.InstancedMesh(pg, lotusPetal, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 2.3, 2.44, -22.3 + Math.sin(a) * 2.3);
      dummy.rotation.set(-0.16, -a + Math.PI / 2, 0);
      dummy.scale.set(1.15, 0.55, 0.42);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    }
    inst.castShadow = true;
    altar.add(inst);
  }
  const dais2 = put(altar, new THREE.CylinderGeometry(2.15, 2.45, 0.28, 40), lotusGold, 0, 2.5, -22.3);
  // 3단 — 연꽃잎 2열 (24장)
  {
    const n = 24;
    const pg = new THREE.SphereGeometry(0.42, 10, 8);
    const inst = new THREE.InstancedMesh(pg, lotusPetal, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.16;
      dummy.position.set(Math.cos(a) * 1.95, 2.72, -22.3 + Math.sin(a) * 1.95);
      dummy.rotation.set(-0.2, -a + Math.PI / 2, 0);
      dummy.scale.set(1.05, 0.5, 0.38);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    }
    inst.castShadow = true;
    altar.add(inst);
  }
  const dais3 = put(altar, new THREE.CylinderGeometry(1.78, 2.05, 0.26, 40), lotusGold, 0, 2.79, -22.3);
  const daisTop = put(altar, new THREE.CylinderGeometry(1.70, 1.74, 0.1, 40), new THREE.MeshStandardMaterial({ color: 0xc79a44, metalness: 0.7, roughness: 0.4 }), 0, 3.0, -22.3);

  /* ══════════ 금동불좌상 (석굴암 스타일 금동불좌상 · 사진 → 입체 릴리프 메쉬 · v3.2.1) ══════════
     보내주신 불상 사진에서 배경을 분리하고(알파 매트), 높이맵으로 앞면을 솟아오르게 변위한
     입체 메쉬 + 금동 뒷면 볼륨으로 닫아 좌우 시점에서도 들뜨지 않게 배치한다.
     크기: 높이 6.30m(로컬 3.663 × 1.72) · 폭 4.41m — 연꽃 좌대(3.05m) 위에 올려 좌대 포함 약 9.35m. */
  const buddha = new THREE.Group();
  let buddhaReliefGeo = null;              // 금동불상 입체 릴리프 지오메트리 (제3대웅전 불상도 함께 쓴다 · v3.4.0)
  const buddhaReliefWaiters = [];
  buddha.position.set(0, 3.04, -22.52);
  buddha.scale.setScalar(1.72);
  altar.add(buddha);
  buddha.rotation.y = 0.02;

  const BUD = {
    w: 2.566,          // 로컬 폭 (×1.72 = 4.41m) — 크롭 531×758 비율
    h: 3.663,          // 로컬 높이 (×1.72 = 6.30m)
    depthFront: 0.66,  // 앞면 최대 돌출 (약 1.14m)
    depthBack: 0.50,   // 뒷면 금동 볼륨 (약 0.86m)
    headY: 3.00        // 얼굴 중심(로컬) — 광배 위치 기준
  };

  // 앞면 재질 — 사진의 앤틱 금동 음영을 그대로 살리고, 노멀맵·스포트라이트로 금속 광택
  const buddhaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.52, metalness: 0.26, envMapIntensity: 0.5,
    emissive: 0xffffff, emissiveIntensity: 0.32,
    alphaTest: 0.5, alphaToCoverage: false, side: THREE.FrontSide
  });
  // 뒷면(금동 볼륨) 재질 — 사진 그림자 톤과 어울리는 앤틱 금동
  const buddhaBackMat = new THREE.MeshStandardMaterial({
    color: 0x7a5720, roughness: 0.58, metalness: 0.6, envMapIntensity: 0.45,
    emissive: 0x231505, emissiveIntensity: 0.5, side: THREE.DoubleSide
  });

  // 높이맵(1/4 해상도 RGBA: R=앞면 깊이 · G=뒷면 두께 · A=마스크) → 닫힌 입체 메쉬 2장
  function buildRelief(hm) {
    const gw = hm.width, gh = hm.height, px = hm.data, n = gw * gh;
    const posF = new Float32Array(n * 3), posB = new Float32Array(n * 3), uvs = new Float32Array(n * 2);
    const al = new Float32Array(n);
    for (let j = 0; j < gh; j++) {
      const v = 1 - j / (gh - 1);
      for (let i = 0; i < gw; i++) {
        const k = j * gw + i, o = k * 4;
        const u = i / (gw - 1);
        const x = (u - 0.5) * BUD.w, y = v * BUD.h;
        posF[k * 3] = x; posF[k * 3 + 1] = y; posF[k * 3 + 2] = (px[o] / 255) * BUD.depthFront;
        posB[k * 3] = x; posB[k * 3 + 1] = y; posB[k * 3 + 2] = -(px[o + 1] / 255) * BUD.depthBack - 0.014;
        uvs[k * 2] = u; uvs[k * 2 + 1] = v;
        al[k] = px[o + 3] / 255;
      }
    }
    const idxF = [], idxB = [];
    for (let j = 0; j < gh - 1; j++) {
      for (let i = 0; i < gw - 1; i++) {
        const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
        if (Math.max(al[a], al[b], al[c], al[d]) < 0.08) continue;
        idxF.push(a, c, b, b, c, d);   // 앞면(+z) 법선
        idxB.push(a, b, c, b, d, c);   // 뒷면(−z) 법선
      }
    }
    const mk = (pos, idx) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return g;
    };
    return { front: mk(posF, idxF), back: mk(posB, idxB) };
  }

  {
    const assetUrl = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
    const texLoader = new THREE.TextureLoader();

    // 1) 컬러(알파 매트) 텍스처
    texLoader.load(assetUrl('assets/buddha-v321.webp?v=3.2.1'), (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      buddhaMat.map = tex;
      buddhaMat.emissiveMap = tex;
      buddhaMat.needsUpdate = true;
    }, undefined, () => { /* 텍스처가 없어도 금동 볼륨은 남는다 */ });

    // 2) 노멀맵(주름·나발·얼굴 굴곡)
    texLoader.load(assetUrl('assets/buddha-v321-normal.webp?v=3.2.1'), (tex) => {
      tex.anisotropy = maxAniso;
      buddhaMat.normalMap = tex;
      buddhaMat.normalScale.set(1.1, 1.1);
      buddhaMat.needsUpdate = true;
    }, undefined, () => {});

    // 3) 높이맵을 읽어 입체 메쉬 생성 (실패 시 단순 금동 좌상으로 대체)
    const fallback = () => {
      const core = put(buddha, new THREE.SphereGeometry(1, 28, 20), buddhaBackMat, 0, 1.5, -0.15);
      core.scale.set(1.25, 1.55, 0.75);
      put(buddha, new THREE.SphereGeometry(0.62, 24, 18), buddhaBackMat, 0, BUD.headY, 0.05);
    };
    const hmImg = new Image();
    hmImg.onload = () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = hmImg.naturalWidth || hmImg.width; cv.height = hmImg.naturalHeight || hmImg.height;
        const g2 = cv.getContext('2d', { willReadFrequently: true });
        g2.drawImage(hmImg, 0, 0);
        const geo = buildRelief(g2.getImageData(0, 0, cv.width, cv.height));
        const back = new THREE.Mesh(geo.back, buddhaBackMat);
        const front = new THREE.Mesh(geo.front, buddhaMat);
        back.name = 'buddhaBack'; front.name = 'buddhaFront';
        buddha.add(back, front);
        buddha.userData.relief = true;
        buddhaReliefGeo = geo;
        buddhaReliefWaiters.forEach((fn) => { try { fn(geo); } catch (e) { /* 무시 */ } });
      } catch (e) { fallback(); }
    };
    hmImg.onerror = fallback;
    hmImg.src = assetUrl('assets/buddha-v321-height.png?v=3.2.1');
  }

  /* ── 이중 광배 (두광 · 신광) ── */
  const GOLD = new THREE.MeshStandardMaterial({ color: 0xd9a445, metalness: 0.8, roughness: 0.38, emissive: 0x3a2405, emissiveIntensity: 0.22, envMapIntensity: 0.9 });
  const GOLD_L = new THREE.MeshStandardMaterial({ color: 0xecc778, metalness: 0.78, roughness: 0.34, emissive: 0x4a3009, emissiveIntensity: 0.26, envMapIntensity: 0.95 });
  const HEAD_Y = BUD.headY;
  const haloGrp = new THREE.Group();
  haloGrp.position.set(0, 0, -0.55);
  buddha.add(haloGrp);
  // 신광 (몸 뒤 큰 원)
  const bodyHalo = new THREE.Mesh(new THREE.CircleGeometry(2.45, 56), new THREE.MeshBasicMaterial({ color: 0xffcf76, transparent: true, opacity: 0.16, toneMapped: false, depthWrite: false }));
  bodyHalo.position.set(0, 1.62, -0.12);
  haloGrp.add(bodyHalo);
  const bodyHaloRing = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.07, 8, 60), GOLD_L);
  bodyHaloRing.position.set(0, 1.62, -0.1);
  haloGrp.add(bodyHaloRing);
  // 두광 (머리 뒤 원)
  const headHalo = new THREE.Mesh(new THREE.CircleGeometry(1.26, 56), new THREE.MeshBasicMaterial({ color: 0xffe1a4, transparent: true, opacity: 0.2, toneMapped: false, depthWrite: false }));
  headHalo.position.set(0, HEAD_Y, 0.02);
  haloGrp.add(headHalo);
  const headHaloRing = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.055, 8, 56), GOLD_L);
  headHaloRing.position.set(0, HEAD_Y, 0.03);
  haloGrp.add(headHaloRing);
  const headHaloRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.03, 8, 48), GOLD);
  headHaloRing2.position.set(0, HEAD_Y, 0.04);
  haloGrp.add(headHaloRing2);
  // 광선 (연꽃잎 모양 광배)
  {
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.55, toneMapped: false, side: THREE.DoubleSide });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.1, i % 2 ? 0.5 : 0.8, 4), rayMat);
      const rr = 2.57;
      ray.position.set(Math.cos(a) * rr, 1.62 + Math.sin(a) * rr, -0.08);
      ray.rotation.z = a - Math.PI / 2;
      haloGrp.add(ray);
    }
  }
  const haloGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffd87a, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  haloGlow.scale.set(6.6, 6.6, 1);
  haloGlow.position.set(0, 1.95, -0.3);
  haloGrp.add(haloGlow);

  /* ══════════ 제단 (촛불 · 향로 · 꽃병) ══════════ */
  const table = new THREE.Group();
  hall.add(table);
  const tableTop = put(table, new THREE.BoxGeometry(12.6, 0.14, 1.4), M.woodRedDark, 0, 2.02, -18.9);
  const tableSkirt = put(table, new THREE.BoxGeometry(11.8, 0.62, 1.05), M.woodDark, 0, 1.6, -18.95);
  const tableCloth = put(table, new THREE.BoxGeometry(12.65, 0.06, 1.45), new THREE.MeshStandardMaterial({ color: 0x8e2824, roughness: 0.85, emissive: 0x2a0906, emissiveIntensity: 0.35 }), 0, 2.1, -18.9);
  const tableGoldEdge = put(table, new THREE.BoxGeometry(12.7, 0.04, 0.08), M.gold, 0, 2.14, -18.22);
  const tableGoldEdgeB = tableGoldEdge.clone(); tableGoldEdgeB.position.z = -19.58; table.add(tableGoldEdgeB);
  const tableDan = put(table, new THREE.BoxGeometry(11.2, 0.36, 0.05), M.dancheong, 0, 1.6, -18.44);
  [-1, 1].forEach((sx) => {
    put(table, new THREE.BoxGeometry(0.2, 0.9, 1.2), M.woodRedDark, sx * 5.8, 1.58, -18.9);
  });

  // 청동 향로 (삼족 · 연기 파티클)
  const incense = new THREE.Group();
  incense.position.set(0, 2.16, -18.75);
  incense.scale.setScalar(1.55);
  table.add(incense);
  {
    const bronze = new THREE.MeshStandardMaterial({ color: 0x8f6a2c, metalness: 0.9, roughness: 0.32, emissive: 0x1a1102, emissiveIntensity: 0.2 });
    const bowl = put(incense, new THREE.CylinderGeometry(0.36, 0.26, 0.26, 22), bronze, 0, 0.17, 0);
    const rim = put(incense, new THREE.TorusGeometry(0.36, 0.032, 8, 24), bronze, 0, 0.3, 0);
    rim.rotation.x = Math.PI / 2;
    [-1, 0, 1].forEach((k, i) => {
      const leg = put(incense, new THREE.CylinderGeometry(0.035, 0.05, 0.16, 8), bronze, k * 0.22, 0.04, (i === 1 ? 0 : k * 0.18));
      leg.rotation.z = -k * 0.18;
    });
    [-1, 1].forEach((sx) => {
      const handle = put(incense, new THREE.TorusGeometry(0.09, 0.02, 6, 14, Math.PI), bronze, sx * 0.36, 0.24, 0);
      handle.rotation.y = Math.PI / 2;
    });
    // 향 3개
    for (let i = 0; i < 3; i++) {
      const stick = put(incense, new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.9 }), (i - 1) * 0.07, 0.42, 0);
      stick.rotation.z = (i - 1) * 0.06;
      const tip = put(incense, new THREE.SphereGeometry(0.016, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false }), (i - 1) * 0.07, 0.63, 0);
    }
  }
  // 향 연기 — 위로 피어오르는 파티클
  let smoke = null;
  {
    const n = 30;
    const pos = new Float32Array(n * 3);
    const seed = [];
    for (let i = 0; i < n; i++) {
      seed.push({ t: Math.random(), x: (Math.random() - 0.5) * 0.06, z: (Math.random() - 0.5) * 0.06, sp: 0.06 + Math.random() * 0.05 });
      pos[i * 3] = 0; pos[i * 3 + 1] = 2.16 + 0.99; pos[i * 3 + 2] = -18.75;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: texGlow, color: 0xdfe4ea, size: 0.6, transparent: true, opacity: 0.2,
      depthWrite: false, sizeAttenuation: true, blending: THREE.NormalBlending
    });
    smoke = new THREE.Points(geo, mat);
    smoke.userData = { seed, base: { x: 0, y: 2.16 + 0.99, z: -18.75 } };
    hall.add(smoke);
  }

  // 좌우 꽃병 (연꽃 가지)
  [-1, 1].forEach((sx) => {
    const vaseMat = new THREE.MeshStandardMaterial({ color: 0x2f6f66, metalness: 0.35, roughness: 0.4, emissive: 0x081f1b, emissiveIntensity: 0.3 });
    const pts = [
      new THREE.Vector2(0.02, 0), new THREE.Vector2(0.2, 0.02), new THREE.Vector2(0.24, 0.1),
      new THREE.Vector2(0.14, 0.26), new THREE.Vector2(0.1, 0.42), new THREE.Vector2(0.16, 0.5), new THREE.Vector2(0.13, 0.54)
    ];
    const vase = put(table, new THREE.LatheGeometry(pts, 20), vaseMat, sx * 4.9, 2.13, -18.95);
    vase.scale.setScalar(1.35);
    [[0, -0.05, 0.02], [0.14, -0.02, -0.06], [-0.12, -0.02, 0.08]].forEach(([dx, dy, dz], i) => {
      const stem = put(table, new THREE.CylinderGeometry(0.016, 0.018, 0.72, 6), new THREE.MeshStandardMaterial({ color: 0x3f7a45, roughness: 0.85 }), sx * 4.9 + dx, 2.82 + dy, -18.95 + dz);
      stem.rotation.z = dx * 1.4;
      const petalMat = new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffa9c4 : 0xffe2ea, roughness: 0.62, emissive: 0x5a2530, emissiveIntensity: 0.22 });
      const flower = new THREE.Group();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 5), petalMat);
        petal.position.set(Math.cos(a) * 0.06, 0.04, Math.sin(a) * 0.06);
        petal.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8);
        flower.add(petal);
      }
      flower.position.set(sx * 4.9 + dx * 2.6, 3.2 + dy, -18.95 + dz * 2.6);
      flower.scale.setScalar(1.05);
      table.add(flower);
    });
  });

  /* ══════════ 방석 64석 (멀티플레이 슬롯 구조) ══════════ */
  const cushionSlots = [];
  {
    const G = CUSHION_GRID;
    const geoTop = new THREE.BoxGeometry(0.8, 0.085, 0.8);
    const geoBase = new THREE.BoxGeometry(0.9, 0.07, 0.9);
    const matTop = new THREE.MeshStandardMaterial({ color: 0x45523f, roughness: 0.95 });
    const matBase = new THREE.MeshStandardMaterial({ color: 0x2b352a, roughness: 0.95 });
    const cols = [];
    for (const sx of [-1, 1]) for (const cx of G.colX) cols.push(sx * cx);
    cols.sort((a, b) => a - b);
    const n = cols.length * G.rows;
    const tops = new THREE.InstancedMesh(geoTop, matTop, n);
    const bases = new THREE.InstancedMesh(geoBase, matBase, n);
    tops.receiveShadow = true; bases.receiveShadow = true;
    let i = 0;
    for (let r = 0; r < G.rows; r++) {
      const z = G.rowStartZ - r * G.rowGap;
      for (const x of cols) {
        cushionSlots.push({
          id: `cushion-${String(i + 1).padStart(2, '0')}`,
          index: i, x, z, y: G.y, row: r, occupied: null
        });
        dummy.position.set(x, G.y + 0.036, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bases.setMatrixAt(i, dummy.matrix);
        dummy.position.set(x, G.y + 0.1, z);
        dummy.updateMatrix();
        tops.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    hall.add(bases, tops);
    // 방석 앞 금빛 실 한 줄 (정갈한 느낌)
    const trimGeo = new THREE.BoxGeometry(0.62, 0.012, 0.035);
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xb99a4e, roughness: 0.7, metalness: 0.3 });
    const trims = new THREE.InstancedMesh(trimGeo, trimMat, n);
    i = 0;
    for (let r = 0; r < G.rows; r++) {
      const z = G.rowStartZ - r * G.rowGap;
      for (const x of cols) {
        dummy.position.set(x, G.y + 0.15, z + 0.37);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        trims.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    hall.add(trims);
  }

  const cushions = {
    list: cushionSlots,
    /** 가장 가까운 빈 방석 (없으면 null) */
    nearest(x, z, opts = {}) {
      const maxDist = opts.maxDist == null ? 2.6 : opts.maxDist;
      const freeOnly = opts.freeOnly !== false;
      let best = null, bestD = Infinity;
      for (const c of cushionSlots) {
        if (freeOnly && c.occupied) continue;
        const d = Math.hypot(c.x - x, c.z - z);
        if (d < bestD) { bestD = d; best = c; }
      }
      return bestD <= maxDist ? best : null;
    },
    occupy(id, who) {
      const c = cushionSlots.find((s) => s.id === id);
      if (!c) return null;
      c.occupied = who || { kind: 'unknown' };
      return c;
    },
    release(id) {
      const c = cushionSlots.find((s) => s.id === id);
      if (c) c.occupied = null;
    },
    releaseBy(whoId) {
      cushionSlots.forEach((c) => { if (c.occupied && c.occupied.id === whoId) c.occupied = null; });
    },
    at(x, z, tol = 0.55) {
      return cushionSlots.find((c) => Math.hypot(c.x - x, c.z - z) <= tol) || null;
    },
    get free() { return cushionSlots.filter((c) => !c.occupied).length; }
  };

  /* ══════════ 불전함 (시주함) ══════════ */
  const DONATE_POS = { x: 4.7, y: 0.9, z: -17.2 };
  const donationGroup = new THREE.Group();
  donationGroup.position.set(DONATE_POS.x, DONATE_POS.y, DONATE_POS.z);
  donationGroup.rotation.y = -0.3;
  donationGroup.scale.setScalar(1.45);
  hall.add(donationGroup);
  {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3f1e, roughness: 0.62, metalness: 0.05 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x452709, roughness: 0.72 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a747, metalness: 0.86, roughness: 0.28, emissive: 0x2a1a04, emissiveIntensity: 0.22 });
    put(donationGroup, new THREE.BoxGeometry(0.78, 0.78, 0.58), woodMat, 0, 0.62, 0);
    [-0.24, 0.24].forEach((y) => {
      put(donationGroup, new THREE.BoxGeometry(0.82, 0.055, 0.62), brass, 0, 0.62 + y, 0);
    });
    [-1, 1].forEach((sx) => {
      put(donationGroup, new THREE.BoxGeometry(0.05, 0.8, 0.6), brass, sx * 0.39, 0.62, 0);
    });
    const lid = put(donationGroup, new THREE.BoxGeometry(0.87, 0.07, 0.67), woodDark, 0, 1.02, 0);
    lid.rotation.x = 0.05;
    put(donationGroup, new THREE.BoxGeometry(0.44, 0.012, 0.09), brass, 0, 1.055, 0.02);
    put(donationGroup, new THREE.BoxGeometry(0.38, 0.02, 0.045), new THREE.MeshStandardMaterial({ color: 0x0e0903, roughness: 0.95 }), 0, 1.062, 0.02);
    // 금빛 명패 '불전'
    put(donationGroup, new THREE.BoxGeometry(0.42, 0.15, 0.03), new THREE.MeshStandardMaterial({ map: texPlaque('불전'), roughness: 0.5, metalness: 0.3, emissive: 0x2a1a04, emissiveIntensity: 0.3 }), 0, 0.66, 0.30);
    // 자물쇠 고리
    const lock = put(donationGroup, new THREE.TorusGeometry(0.07, 0.018, 6, 14, Math.PI), brass, 0, 0.92, 0.31);
    // 다리
    [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].forEach(([x, z]) => {
      put(donationGroup, new THREE.BoxGeometry(0.1, 0.2, 0.1), woodDark, x, 0.13, z);
    });
    // 터치 판정 (보이지 않는 판정용)
    const donationHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.25, 0.95), donationHitMat);
    hit.position.y = 0.6;
    hit.userData = { kind: 'donation', id: 'donation' };
    donationGroup.add(hit);
    hitMeshes.push(hit);
  }

  // 불전 올릴 때 티는 금빛 빛망울·공덕 파티클
  const donateFx = { t: 99, points: null, seed: [], glowI: 0 };
  {
    const n = 54;
    const pos = new Float32Array(n * 3);
    const seed = [];
    for (let i = 0; i < n; i++) {
      seed.push({ a: Math.random() * Math.PI * 2, r: Math.random() * 0.26, up: 0.7 + Math.random() * 1.5, delay: Math.random() * 0.32 });
      pos[i * 3] = 0; pos[i * 3 + 1] = 1.15; pos[i * 3 + 2] = 0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pmat = new THREE.PointsMaterial({
      map: texGlow, color: 0xffd766, size: 0.26, transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
    });
    const pts = new THREE.Points(geo, pmat);
    donationGroup.add(pts);
    // v3.14.11: 불전함별 PointLight 를 새로 켜고 끄지 않는다 — 공용 fxLight(alwaysOn)로 빛을 재사용
    donateFx.points = pts; donateFx.seed = seed;
  }
  function donateBurst() {
    donateFx.t = 0;
    const arr = donateFx.points.geometry.attributes.position.array;
    for (let i = 0; i < donateFx.seed.length; i++) {
      arr[i * 3] = 0; arr[i * 3 + 1] = 1.15; arr[i * 3 + 2] = 0;
    }
    donateFx.points.geometry.attributes.position.needsUpdate = true;
  }

  /* ══════════ 연등 (기본 + 사용자 소원 연등) ══════════ */
  const LANTERN_SCALE = 1.5;         // 천장 연등 1.5배 — 법당·마당 어디서든 잘 보이도록
  const lanternHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  const lanternHitGeo = new THREE.SphereGeometry(0.56, 8, 6);

  const lanternRoot = new THREE.Group();
  hall.add(lanternRoot);
  const lanternRoot2 = new THREE.Group();   // 제2대웅전 천장 연등 (v3.3.3 · hall2 그룹에 붙인다)
  const lanternRoot3 = new THREE.Group();   // 제3대웅전 천장 연등 (v3.4.0 · world 좌표)
  root.add(lanternRoot3);
  const lanterns = new Map(); // id -> record
  const lanternList = [];
  let UID = 0;
  const lanternRootFor = (hall) => (hall === 3 ? lanternRoot3 : hall === 2 ? lanternRoot2 : lanternRoot);

  function makeLantern(colorKey, opts = {}) {
    const T = LANTERN_TYPES[colorKey] || LANTERN_TYPES.pink;
    const g = new THREE.Group();
    const isDefault = !!opts.isDefault;
    const hitMat = lanternHitMat;

    // 줄
    const strMat = new THREE.MeshStandardMaterial({ color: 0x4a3320, roughness: 0.9 });
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.66, 4), strMat);
    str.position.y = -0.33;
    g.add(str);

    // 몸통 (연등 모양 라테)
    const prof = [
      new THREE.Vector2(0.02, 0.34), new THREE.Vector2(0.15, 0.31),
      new THREE.Vector2(0.27, 0.2), new THREE.Vector2(0.31, 0.02),
      new THREE.Vector2(0.28, -0.16), new THREE.Vector2(0.19, -0.3),
      new THREE.Vector2(0.02, -0.34)
    ];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: T.body, emissive: T.emissive, emissiveIntensity: isDefault ? 0.56 : 0.66,
      roughness: 0.5, metalness: 0.02, transparent: true, opacity: 0.96, side: THREE.DoubleSide
    });
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), bodyMat);
    body.position.y = -1.0;
    g.add(body);

    // 금빛 상·하단 캡
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.07, 14), M.gold);
    capTop.position.y = -1.0 + 0.34;
    g.add(capTop);
    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.075, 14), M.gold);
    capBot.position.y = -1.0 - 0.34;
    g.add(capBot);

    // 연꽃잎 장식 링
    const petalMat = new THREE.MeshStandardMaterial({ color: T.petal, emissive: T.emissive, emissiveIntensity: 0.55, roughness: 0.55 });
    const petalGeo = new THREE.SphereGeometry(0.095, 8, 6);
    const petalCount = 8;
    const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount * 2);
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i < petalCount; i++) {
        const a = (i / petalCount) * Math.PI * 2 + ring * 0.39;
        const y = -1.0 + (ring ? 0.21 : -0.22);
        const r = ring ? 0.29 : 0.275;
        dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        dummy.rotation.set(0, -a + Math.PI / 2, 0);
        dummy.scale.set(0.9, 0.55, 0.32);
        dummy.updateMatrix();
        petalInst.setMatrixAt(ring * petalCount + i, dummy.matrix);
      }
    }
    g.add(petalInst);

    // 꼬리 (노리개)
    const tasselMat = new THREE.MeshStandardMaterial({ color: T.tassel, emissive: T.tassel, emissiveIntensity: 0.2, roughness: 0.7 });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.gold);
    knot.position.y = -1.0 - 0.44; g.add(knot);
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.27, 8), tasselMat);
    tassel.position.y = -1.0 - 0.61; g.add(tassel);

    // 빛망울
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texGlow, color: T.glow, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    glow.position.y = -1.0;
    glow.scale.set(1.5, 1.5, 1);
    g.add(glow);

    // 소원패 (사용자 연등만) — 크게, 고대비 자주빛 목판에 금백색 글씨
    let tag = null;
    if (!isDefault && opts.name) {
      const tagTex = texName(opts.name);
      tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthWrite: false }));
      tag.position.set(0, -1.98, 0);
      tag.scale.set(0.82, 0.3075, 1);      // 512:192 비율 — 1.5배 크기에서 약 1.2m 폭
      g.add(tag);
    }

    // 클릭 판정 구
    const hit = new THREE.Mesh(lanternHitGeo, hitMat);
    hit.position.y = -1.0;
    hit.userData = { kind: 'lantern', id: opts.id || null, default: isDefault };
    g.add(hit);
    hitMeshes.push(hit);

    return { group: g, body, bodyMat, glow, glowMat: glow.material, hit, tag, tassel, petalMat, baseEmissive: bodyMat.emissiveIntensity };
  }

  function addLanternMesh(item, slot, isDefault = false) {
    const rec = makeLantern(item.color, { name: item.name, id: item.id, isDefault });
    rec.baseScale = LANTERN_SCALE;
    rec.group.scale.setScalar(LANTERN_SCALE);
    rec.group.position.set(slot.x, slot.y, slot.z);
    rec.phase = Math.random() * Math.PI * 2;
    rec.baseX = slot.x; rec.baseY = slot.y; rec.baseZ = slot.z;
    rec.pop = isDefault ? 0 : 1; // 새로 생성되면 팝 애니메이션
    rec.spot = 1;
    rec.hall = slot.hall === 3 ? 3 : (slot.hall === 2 ? 2 : 1);
    lanternRootFor(rec.hall).add(rec.group);
    rec.id = item.id || ('D' + (UID++));
    rec.isDefault = isDefault;
    rec.item = item;
    lanterns.set(rec.id, rec);
    lanternList.push(rec);
    return rec;
  }
  // 기본 연등 (천장 11 + 처마 4)
  const DEFAULT_LANTERNS = [
    { x: -5.0, y: 9.86, z: -7.6, color: 'pink' },
    { x: -2.5, y: 9.86, z: -7.6, color: 'gold' },
    { x: 0.0, y: 9.98, z: -7.6, color: 'white' },
    { x: 2.5, y: 9.86, z: -7.6, color: 'pink' },
    { x: 5.0, y: 9.86, z: -7.6, color: 'blue' },
    { x: -5.0, y: 9.86, z: -10.4, color: 'gold' },
    { x: 5.0, y: 9.86, z: -10.4, color: 'pink' },
    { x: -10.2, y: 9.78, z: -4.3, color: 'gold' },
    { x: -3.6, y: 9.78, z: -4.3, color: 'pink' },
    { x: 3.6, y: 9.78, z: -4.3, color: 'blue' },
    { x: 10.2, y: 9.78, z: -4.3, color: 'gold' }
  ];
  (function seedDefaults() {
    DEFAULT_LANTERNS.forEach((d, i) => {
      const rec = makeLantern(d.color, { isDefault: true });
      rec.baseScale = LANTERN_SCALE;
      rec.group.scale.setScalar(LANTERN_SCALE);
      rec.group.position.set(d.x, d.y, d.z);
      rec.phase = Math.random() * Math.PI * 2;
      rec.baseX = d.x; rec.baseY = d.y; rec.baseZ = d.z;
      rec.pop = 0; rec.spot = 0;
      rec.id = 'default-' + i;
      rec.isDefault = true;
      rec.hall = 1;
      rec.item = { id: rec.id, name: '기본 연등', wish: '', color: d.color, ts: Date.now(), isDefault: true };
      rec.hit.userData.id = rec.id;
      lanternRoot.add(rec.group);
      lanterns.set(rec.id, rec);
      lanternList.push(rec);
    });
  })();

  // 제2대웅전 천장 기본 연등 (v3.3.3) — 천장 들보(z = -3.6 … -10.85) 아래에 매단다
  // 가운데·중간 열은 사용자 연등 자리로 비워 둔다 (앞줄 기본 연등이 새 연등을 가리지 않도록)
  const DEFAULT_LANTERNS2 = [
    { x: 39 - 4.6, y: 8.8, z: -3.6, color: 'pink' },
    { x: 39 + 4.6, y: 8.8, z: -3.6, color: 'gold' },
    { x: 39 - 7.0, y: 8.8, z: -5.05, color: 'blue' },
    { x: 39 + 7.0, y: 8.8, z: -5.05, color: 'white' },
    { x: 39 - 7.0, y: 8.8, z: -7.95, color: 'gold' },
    { x: 39 + 7.0, y: 8.8, z: -7.95, color: 'pink' }
  ];
  (function seedDefaults2() {
    DEFAULT_LANTERNS2.forEach((d, i) => {
      const rec = makeLantern(d.color, { isDefault: true });
      rec.baseScale = LANTERN_SCALE;
      rec.group.scale.setScalar(LANTERN_SCALE);
      rec.group.position.set(d.x, d.y, d.z);
      rec.phase = Math.random() * Math.PI * 2;
      rec.baseX = d.x; rec.baseY = d.y; rec.baseZ = d.z;
      rec.pop = 0; rec.spot = 0;
      rec.id = 'default2-' + i;
      rec.isDefault = true;
      rec.hall = 2;
      rec.item = { id: rec.id, name: '기본 연등', wish: '', color: d.color, ts: Date.now(), isDefault: true };
      rec.hit.userData.id = rec.id;
      lanternRoot2.add(rec.group);
      lanterns.set(rec.id, rec);
      lanternList.push(rec);
    });
  })();

  // 사용자 연등 자리 (천장 3줄 × 9개 중 기본 7자리 제외 + 처마 2자리)
  const LANTERN_SLOTS = [];
  {
    const rows = [-7.6, -10.4, -13.2, -16.0];
    const xs = [-9.0, -7.0, -5.0, -2.5, 0, 2.5, 5.0, 7.0, 9.0];
    const taken = new Set(['0:-5.0', '0:-2.5', '0:0', '0:2.5', '0:5.0', '1:-5.0', '1:5.0']);
    // 가운데 열(|x|<0.1)은 불상 얼굴을 가리지 않도록 뒤쪽 줄일수록 조금씩 높게 매단다
    const centerLift = [0.12, 0.40, 0.65, 0.92];
    rows.forEach((z, ri) => {
      xs.forEach((x) => {
        if (taken.has(`${ri}:${x}`)) return;
        LANTERN_SLOTS.push({ x, y: 9.86 + (Math.abs(x) < 0.1 ? centerLift[ri] : 0), z });
      });
    });
    LANTERN_SLOTS.push({ x: -7.2, y: 9.78, z: -4.3 });
    LANTERN_SLOTS.push({ x: 7.2, y: 9.78, z: -4.3 });
  }

  // 제2대웅전 천장 사용자 연등 자리 (v3.3.3) — 세계 좌표 · 기본 연등 자리는 비운다
  const LANTERN_SLOTS2 = [];
  {
    const cx2 = HALL2.cx;
    // 앞줄(z=-3.6)보다 안쪽 들보 자리부터 채워 새 연등과 소원패가 화면에 잘 보이도록 한다
    const order2 = [-6.5, -7.95, -9.4, -10.85, -5.05, -3.6];
    const offs2 = [-2.3, 2.3, -4.6, 4.6, -7.0, 7.0];   // 가운데 열은 삼존불 얼굴을 가리지 않도록 비운다 · 화면 한가운데 줄부터 채운다
    const taken2 = new Set(['-3.6:-4.6', '-3.6:4.6', '-5.05:-7.0', '-5.05:7.0', '-7.95:-7.0', '-7.95:7.0']);
    order2.forEach((rz) => offs2.forEach((o) => {
      if (taken2.has(`${rz}:${o}`)) return;
      LANTERN_SLOTS2.push({ x: cx2 + o, y: 8.8, z: rz, hall: 2 });
    }));
  }

  // 제3대웅전 천장 기본 연등 (v3.11.0) — 로컬(lx, lz) → 세계 좌표 (천장 12.2 · 연등은 10.3 높이)
  const DEFAULT_LANTERNS3 = [
    { lx: -6.4, lz: 5.4, color: 'pink' }, { lx: 6.4, lz: 5.4, color: 'gold' },
    { lx: -6.4, lz: 1.0, color: 'blue' }, { lx: 6.4, lz: 1.0, color: 'white' },
    { lx: -6.4, lz: -3.4, color: 'gold' }, { lx: 6.4, lz: -3.4, color: 'pink' }
  ].map((d) => ({ ...hall3World(d.lx, d.lz), y: HILL.H + 10.3, color: d.color }));
  (function seedDefaults3() {
    DEFAULT_LANTERNS3.forEach((d, i) => {
      const rec = makeLantern(d.color, { isDefault: true });
      rec.baseScale = LANTERN_SCALE;
      rec.group.scale.setScalar(LANTERN_SCALE);
      rec.group.position.set(d.x, d.y, d.z);
      rec.phase = Math.random() * Math.PI * 2;
      rec.baseX = d.x; rec.baseY = d.y; rec.baseZ = d.z;
      rec.pop = 0; rec.spot = 0;
      rec.id = 'default3-' + i;
      rec.isDefault = true;
      rec.hall = 3;
      rec.item = { id: rec.id, name: '기본 연등', wish: '', color: d.color, ts: Date.now(), isDefault: true };
      rec.hit.userData.id = rec.id;
      lanternRoot3.add(rec.group);
      lanterns.set(rec.id, rec);
      lanternList.push(rec);
    });
  })();

  // 제3대웅전 천장 사용자 연등 자리 (v3.11.0) — 세계 좌표 · 기본 연등 자리는 비운다 (6행 × 좌우 3열 = 36자리)
  const LANTERN_SLOTS3 = [];
  {
    const lzRows = [6.2, 4.8, 3.4, 2.0, 0.6, -0.8];
    const lxOffs = [2.6, 4.4, 6.2];
    lzRows.forEach((lz) => [-1, 1].forEach((sd) => lxOffs.forEach((lx) => {
      const w = hall3World(sd * lx, lz);
      LANTERN_SLOTS3.push({ x: w.x, y: HILL.H + 10.3, z: w.z, hall: 3 });
    })));
  }

  function lanternSlotAt(i, hall = 1) {
    if (hall === 3) {
      const n3 = LANTERN_SLOTS3.length;
      const base3 = LANTERN_SLOTS3[i % n3];
      const lap3 = Math.floor(i / n3);
      return { x: base3.x, y: Math.max(HILL.H + 7.0, base3.y - lap3 * 0.22), z: base3.z + (lap3 % 2 ? 0.4 : 0), hall: 3 };
    }
    if (hall === 2) {
      const n2 = LANTERN_SLOTS2.length;
      const base2 = LANTERN_SLOTS2[i % n2];
      const lap2 = Math.floor(i / n2);
      return { x: base2.x, y: Math.max(6.6, base2.y - lap2 * 0.22), z: base2.z + (lap2 % 2 ? 0.4 : 0), hall: 2 };
    }
    const n = LANTERN_SLOTS.length;
    const base = LANTERN_SLOTS[i % n];
    const lap = Math.floor(i / n);
    return { x: base.x, y: Math.max(6.6, base.y - lap * 0.22), z: base.z + (lap % 2 ? 0.5 : 0), hall: 1 };
  }

  function userLanternCount(hall) {
    let n = 0;
    for (const rec of lanternList) if (!rec.isDefault && (rec.hall === 3 ? 3 : rec.hall === 2 ? 2 : 1) === hall) n++;
    return n;
  }

  function addUserLantern(item, index) {
    const hall = item && item.hall === 3 ? 3 : (item.hall === 2 ? 2 : 1);
    const idx = (typeof index === 'number' && index >= 0) ? index : userLanternCount(hall);
    const slot = lanternSlotAt(idx, hall);
    const rec = makeLantern(item.color, { name: item.name, id: item.id });
    rec.baseScale = LANTERN_SCALE;
    rec.group.position.set(slot.x, slot.y, slot.z);
    rec.group.scale.setScalar(0.01);
    rec.phase = Math.random() * Math.PI * 2;
    rec.baseX = slot.x; rec.baseY = slot.y; rec.baseZ = slot.z;
    rec.pop = 0.0001;
    rec.spot = 0;
    rec.id = item.id;
    rec.isDefault = false;
    rec.hall = hall;
    rec.item = item;
    lanternRootFor(hall).add(rec.group);
    lanterns.set(rec.id, rec);
    lanternList.push(rec);
    rec.popActive = true;
    rec.spot = 1.0;
    return rec;
  }

  function removeLanternMesh(id) {
    const rec = lanterns.get(id);
    if (!rec || rec.isDefault) return;
    lanternRootFor(rec.hall).remove(rec.group);
    const hi = hitMeshes.indexOf(rec.hit);
    if (hi >= 0) hitMeshes.splice(hi, 1);
    lanterns.delete(id);
    const li = lanternList.indexOf(rec);
    if (li >= 0) lanternList.splice(li, 1);
  }

  // 연등을 내린 뒤 남은 연등들이 자리(슬롯)를 빈틈없이 다시 채우도록 (제1·제2·제3대웅전 각각)
  function reflowLanterns(items) {
    const cnt = { 1: 0, 2: 0, 3: 0 };
    (items || []).forEach((item) => {
      const rec = lanterns.get(item.id);
      if (!rec || rec.isDefault) return;
      const hall = item.hall === 3 ? 3 : (item.hall === 2 ? 2 : 1);
      const slot = lanternSlotAt(cnt[hall]++, hall);
      rec.baseX = slot.x; rec.baseY = slot.y; rec.baseZ = slot.z;
      rec.group.position.set(slot.x, slot.y, slot.z);
    });
  }

  /* ══════════ v3.16.1 — 소원 연등 달기 이벤트 모션 ══════════
     연등을 천장에 다는 순간, 아바타 앞에서 선택한 색의 소원등이 피어올라
     천장 자리까지 약 2.4초 동안 두둥실 상승(회전 · 살랑임 · 점등)한 뒤,
     도착 지점에서 금빛 파문 · 꽃잎이 퍼지고 실제 천장 연등이 탄성 팝인한다.
     · 새 PointLight 0개 — 공용 fxLight 1기를 상승하는 연등 위치에 따라붙여 재사용
     · 이펙트 오브젝트는 1회 생성 후 재사용(풀). 중복 클릭 시 이전 연등을 바로 착좌시켜 정리 */
  const LANTERN_ASCENT = 2.4;                       // 상승 시간(초)
  const LANTERN_RING_DUR = 0.85, LANTERN_PETAL_DUR = 1.25;
  const lanternEvent = {
    active: false, t: 0, dur: LANTERN_ASCENT, rec: null, hall: 1, arrived: 0, arrivals: 0,
    from: new THREE.Vector3(), to: new THREE.Vector3(), lightColor: 0xffd780,
    tag: null, tagTex: null, ringT: 99, petalT: 99
  };
  // 비행 연등 — 천장 연등과 같은 3D 소원등을 하나만 만들어 재사용한다(클릭 판정 구는 뺀다)
  const leFly = (() => {
    const rec = makeLantern('pink', { id: null, name: null });
    const hi = hitMeshes.indexOf(rec.hit); if (hi >= 0) hitMeshes.splice(hi, 1);
    rec.group.remove(rec.hit);
    rec.group.visible = false; rec.group.name = 'lanternEventFly';
    root.add(rec.group);
    // v3.17.0: 만월 소원등 승천 페이드아웃 때 쓸 수 있게 미리 투명 재질 속성을 켜 둔다 (부팅 프리웜에 포함)
    if (rec.tassel && rec.tassel.material) rec.tassel.material.transparent = true;
    if (rec.petalMat) rec.petalMat.transparent = true;
    return rec;
  })();
  const leFx = (() => {
    // ① 상승을 따라 흩날리는 금빛 불꽃 입자 (Points 28개 · texGlow 재사용)
    const N = 28;
    const pos = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const moteMat = new THREE.PointsMaterial({ map: texGlow, color: 0xffd98a, size: 0.34, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    const motes = new THREE.Points(geo, moteMat);
    motes.visible = false; motes.frustumCulled = false; motes.name = 'lanternEventMotes';
    root.add(motes);
    // ② 도착 파문 — 금빛 고리 2겹 (확산 · 페이드)
    const ringTex = canvasTex(256, 256, (g, w, h) => {
      const c = w / 2;
      const gr = g.createRadialGradient(c, c, 58, c, c, 124);
      gr.addColorStop(0, 'rgba(255,222,150,0)');
      gr.addColorStop(0.62, 'rgba(255,222,150,0.06)');
      gr.addColorStop(0.80, 'rgba(255,244,206,0.95)');
      gr.addColorStop(0.90, 'rgba(255,201,112,0.38)');
      gr.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const mkRing = () => {
      const m = new THREE.MeshBasicMaterial({ map: ringTex, color: 0xffe2ac, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, side: THREE.DoubleSide });
      const r = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), m);
      r.visible = false; r.name = 'lanternEventRing';
      root.add(r);
      return r;
    };
    const ring = mkRing(), ring2 = mkRing();
    // ③ 도착 꽃잎 흩날림 (InstancedMesh 16장)
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xffd67a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    const petals = new THREE.InstancedMesh(new THREE.SphereGeometry(0.105, 8, 6), petalMat, 16);
    petals.visible = false; petals.frustumCulled = false; petals.name = 'lanternEventPetals';
    const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
    const petalSeed = [];
    for (let i = 0; i < 16; i++) {
      petals.setMatrixAt(i, zeroM);
      petalSeed.push({ a: (i / 16) * Math.PI * 2 + (i % 3) * 0.4, r: 0.55 + (i % 4) * 0.30, delay: (i % 4) * 0.08, spin: (i % 2 ? 1 : -1) * (0.9 + (i % 3) * 0.3), fall: 0.6 + (i % 4) * 0.24, s: 0.9 + (i % 3) * 0.28 });
    }
    petals.instanceMatrix.needsUpdate = true;
    root.add(petals);
    return { motes, moteMat, motePos: pos, N, ring, ring2, ringTex, petals, petalMat, petalSeed, zeroM, dummy: new THREE.Object3D() };
  })();

  function clearLanternTag() {
    const e = lanternEvent;
    if (e.tag) { leFly.group.remove(e.tag); if (e.tag.material) e.tag.material.dispose(); e.tag = null; }
    if (e.tagTex) { e.tagTex.dispose(); e.tagTex = null; }
  }
  function hideLanternEventFx() {
    leFly.group.visible = false;
    leFx.motes.visible = false; leFx.moteMat.opacity = 0;
    leFx.ring.visible = false; leFx.ring.material.opacity = 0;
    leFx.ring2.visible = false; leFx.ring2.material.opacity = 0;
    leFx.petals.visible = false; leFx.petalMat.opacity = 0;
    for (let i = 0; i < 16; i++) leFx.petals.setMatrixAt(i, leFx.zeroM);
    leFx.petals.instanceMatrix.needsUpdate = true;
    clearLanternTag();
  }
  function arriveLanternEvent() {
    const e = lanternEvent, rec = e.rec;
    e.active = false; e.t = e.dur;
    leFly.group.visible = false;
    leFx.motes.visible = false; leFx.moteMat.opacity = 0;
    clearLanternTag();
    // 도착 파문 · 꽃잎 시작
    e.ringT = 0; e.petalT = 0;
    const to = e.to;
    leFx.ring.visible = true; leFx.ring2.visible = true;
    leFx.ring.position.set(to.x, to.y - 1.5, to.z);
    leFx.ring2.position.set(to.x, to.y - 1.5, to.z);
    leFx.petals.visible = true;
    // 천장 연등 — 도착과 함께 0 → 1 탄성 팝인 + 점등
    if (rec && lanterns.get(rec.id) === rec) {
      rec.group.visible = true;
      rec.group.scale.setScalar(0.001);
      rec.popActive = false; rec.popElastic = true; rec.popT = 0;
      rec.spot = 1.25;
    }
    e.arrived = 1; e.arrivals += 1;
  }
  /* 연등 달기 완료 순간 호출 — id: 천장에 새로 추가된 연등 rec 의 id · opts.from: 아바타 앞 소원등 몸통 시작 좌표 */
  function celebrateLantern(id, opts = {}) {
    const rec = lanterns.get(id);
    if (!rec || rec.isDefault) return false;
    const e = lanternEvent;
    // 중복 클릭: 아직 상승 중인 이전 연등이 있으면 바로 천장에 앉혀 정리하고 새로 시작한다
    if (e.active) {
      if (e.rec && e.rec !== rec && lanterns.get(e.rec.id) === e.rec) arriveLanternEvent();
      else { e.active = false; hideLanternEventFx(); }
    }
    e.active = true; e.t = 0; e.dur = LANTERN_ASCENT; e.rec = rec; e.hall = rec.hall; e.arrived = 0;
    e.ringT = 99; e.petalT = 99;
    const T = LANTERN_TYPES[rec.item && rec.item.color] || LANTERN_TYPES.pink;
    e.lightColor = T.glow;
    const f = (opts && opts.from) || null;
    if (f) e.from.set(f.x, f.y + 0.78, f.z);          // 몸통 중심 → 줄 매듭(그룹 원점) 보정
    else e.from.set(rec.baseX, Math.max(2.2, rec.baseY - 5.4), rec.baseZ);
    e.to.set(rec.baseX, rec.baseY, rec.baseZ);
    // 천장 연등은 도착할 때까지 숨김
    rec.group.visible = false; rec.popActive = false; rec.popElastic = false; rec.group.scale.setScalar(0.001); rec.spot = 0;
    // 비행 연등 색 입히기 + 점등 초기 상태
    leFly.bodyMat.color.setHex(T.body); leFly.bodyMat.emissive.setHex(T.emissive); leFly.bodyMat.emissiveIntensity = 0.30;
    if (leFly.petalMat) { leFly.petalMat.color.setHex(T.petal); leFly.petalMat.emissive.setHex(T.emissive); leFly.petalMat.emissiveIntensity = 0.42; }
    if (leFly.tassel && leFly.tassel.material) { leFly.tassel.material.color.setHex(T.tassel); leFly.tassel.material.emissive.setHex(T.tassel); }
    leFly.glowMat.color.setHex(T.glow); leFly.glowMat.opacity = 0.18; leFly.glow.scale.setScalar(1.1);
    const g = leFly.group;
    g.visible = true; g.position.copy(e.from); g.scale.setScalar(0.78); g.rotation.set(0, 0, 0);
    // 소원패 — 천장 연등과 같은 이름판을 상승하는 연등 아래에도 달아 준다 (도착 시 회수 · 텍스처 dispose)
    clearLanternTag();
    const nm = rec.item && rec.item.name;
    if (nm) {
      const tex = texName(nm);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.95 }));
      sp.position.set(0, -1.98, 0); sp.scale.set(0.82, 0.3075, 1);
      g.add(sp);
      e.tag = sp; e.tagTex = tex;
    }
    // 입자 · 파문 초기화
    leFx.motes.visible = true; leFx.moteMat.opacity = 0; leFx.moteMat.color.setHex(T.glow);
    leFx.ring.visible = false; leFx.ring2.visible = false; leFx.petals.visible = false;
    for (let i = 0; i < 16; i++) leFx.petals.setMatrixAt(i, leFx.zeroM);
    leFx.petals.instanceMatrix.needsUpdate = true;
    return true;
  }
  function updateLanternEvent(time, dt, cam) {
    const e = lanternEvent;
    if (e.active) {
      if (!e.rec || lanterns.get(e.rec.id) !== e.rec) {          // 상승 중 연등이 내려지면 조용히 정리
        e.active = false; hideLanternEventFx();
      } else {
        e.t += dt;
        const k = Math.min(1, e.t / e.dur);
        const ky = k * k * (3 - 2 * k);                           // 가로 이동 — 부드러운 이징
        const rise = k * k * (3 - 2 * k);                         // 상승 — 천천히 떠올라 천장에서 감속(두둥실)
        const sway = 0.26 * Math.sin(Math.PI * k);                // 살랑임 폭(중간에 가장 크다)
        const x = e.from.x + (e.to.x - e.from.x) * ky + Math.sin(e.t * 4.4 + 0.5) * sway * 0.55;
        const z = e.from.z + (e.to.z - e.from.z) * ky + Math.cos(e.t * 3.5) * sway * 0.45;
        const y = e.from.y + (e.to.y - e.from.y) * rise;
        const g = leFly.group;
        g.visible = true;
        g.position.set(x, y, z);
        const sky = 0.78 + 0.72 * Math.min(1, k * 1.08);          // 0.78 → 1.5 (천장 연등 배율)
        g.scale.setScalar(sky);
        g.rotation.y = e.t * 0.85;
        g.rotation.z = Math.sin(e.t * 3.1) * 0.16;
        g.rotation.x = Math.cos(e.t * 2.4) * 0.075;
        // 점등(ignition) — 올라가며 서서히 환하게
        const ig = Math.max(0, Math.min(1, (e.t - 0.12) / (e.dur * 0.72)));
        const igE = ig * ig * (3 - 2 * ig);
        leFly.bodyMat.emissiveIntensity = 0.30 + 0.58 * igE;
        leFly.glowMat.opacity = 0.18 + 0.74 * igE;
        leFly.glow.scale.setScalar(1.1 + 1.25 * igE);
        // 공용 fxLight 가 상승하는 연등을 따라붙는다 (라이트 추가 0 · 위치·세기만 바꿔 재사용)
        wantFxLight(5 + 13 * igE, x, y - 0.8 * sky, z, e.lightColor, 7.5);
        // 금빛 불꽃 입자 — 연등 둘레를 나선으로 감으며 흩날린다
        const arr = leFx.motePos, N = leFx.N;
        for (let i = 0; i < N; i++) {
          const a = i * 2.399 + e.t * (1.3 + (i % 3) * 0.6);
          const rr = 0.22 + (i % 5) * 0.09 + 0.30 * k;
          arr[i * 3] = x + Math.cos(a) * rr;
          arr[i * 3 + 1] = (y - 0.78 * sky) - (i % 4) * 0.20 * (1 - 0.35 * k) + Math.sin(e.t * 2.8 + i * 1.7) * 0.07;
          arr[i * 3 + 2] = z + Math.sin(a) * rr;
        }
        leFx.motes.geometry.attributes.position.needsUpdate = true;
        leFx.moteMat.opacity = Math.min(1, e.t / 0.32) * (1 - Math.pow(k, 7));
        if (e.t >= e.dur) arriveLanternEvent();
      }
    }
    // 도착 파문 — 카메라를 향해 세워 늘 또렷한 금빛 고리로 퍼진다
    if (e.ringT < LANTERN_RING_DUR) {
      e.ringT += dt;
      const k1 = Math.min(1, e.ringT / LANTERN_RING_DUR);
      leFx.ring.material.opacity = Math.pow(1 - k1, 1.5);
      leFx.ring.scale.setScalar(0.5 + k1 * 1.5);
      const r2 = Math.min(1, Math.max(0, e.ringT - 0.13) / LANTERN_RING_DUR);
      leFx.ring2.material.opacity = (e.ringT > 0.13 ? Math.pow(1 - r2, 1.5) * 0.85 : 0);
      leFx.ring2.scale.setScalar(0.35 + r2 * 1.15);
      if (cam) { leFx.ring.lookAt(cam.position); leFx.ring2.lookAt(cam.position); }
      if (k1 >= 1) { leFx.ring.visible = false; leFx.ring2.visible = false; }
      wantFxLight(24 * Math.pow(1 - k1, 2) + 2, e.to.x, e.to.y - 1.4, e.to.z, e.lightColor, 8.5);
    }
    // 도착 꽃잎 — 부챗살처럼 퍼져 나가며 아래로 사뿐히 떨어진다
    if (e.petalT < LANTERN_PETAL_DUR) {
      e.petalT += dt;
      const k = Math.min(1, e.petalT / LANTERN_PETAL_DUR);
      leFx.petalMat.opacity = Math.min(1, e.petalT / 0.1) * Math.pow(1 - k, 1.2);
      const d = leFx.dummy;
      for (let i = 0; i < 16; i++) {
        const s = leFx.petalSeed[i];
        const kk = Math.max(0, Math.min(1, (e.petalT - s.delay) / (LANTERN_PETAL_DUR - s.delay)));
        if (kk <= 0) { leFx.petals.setMatrixAt(i, leFx.zeroM); continue; }
        const spread = 0.3 + kk * s.r * 3.6;
        d.position.set(e.to.x + Math.cos(s.a) * spread, e.to.y - 1.5 + Math.sin(kk * Math.PI) * 0.4 - kk * s.fall * 1.7, e.to.z + Math.sin(s.a) * spread);
        d.rotation.set(kk * s.spin * 4.6, kk * s.spin * 2.8, s.a);
        const ss = s.s * (1 - 0.3 * kk);
        d.scale.set(ss * 1.25, ss * 0.5, ss);
        d.updateMatrix(); leFx.petals.setMatrixAt(i, d.matrix);
      }
      leFx.petals.instanceMatrix.needsUpdate = true;
      if (k >= 1) leFx.petals.visible = false;
    }
  }
  function lanternEventState() {
    const e = lanternEvent, g = leFly.group;
    return {
      active: e.active, t: +e.t.toFixed(2), dur: e.dur, hall: e.hall, arrived: e.arrived, arrivals: e.arrivals,
      lantern: { visible: g.visible, x: +g.position.x.toFixed(2), y: +g.position.y.toFixed(2), z: +g.position.z.toFixed(2), scale: +g.scale.x.toFixed(2), emissive: +leFly.bodyMat.emissiveIntensity.toFixed(2), glowOpacity: +leFly.glowMat.opacity.toFixed(2) },
      from: { x: +e.from.x.toFixed(2), y: +e.from.y.toFixed(2), z: +e.from.z.toFixed(2) },
      to: { x: +e.to.x.toFixed(2), y: +e.to.y.toFixed(2), z: +e.to.z.toFixed(2) },
      motes: { visible: leFx.motes.visible, opacity: +leFx.moteMat.opacity.toFixed(2), count: leFx.N },
      ring: { visible: leFx.ring.visible, opacity: +leFx.ring.material.opacity.toFixed(2) },
      petals: { visible: leFx.petals.visible, opacity: +leFx.petalMat.opacity.toFixed(2), count: 16 },
      tag: !!e.tag,
      target: e.rec ? { id: e.rec.id, visible: e.rec.group.visible, scale: +e.rec.group.scale.x.toFixed(3), popElastic: !!e.rec.popElastic, spot: +(e.rec.spot || 0).toFixed(2) } : null,
      fxLight: { I: +fxLightCtl.I.toFixed(2), x: +fxLightCtl.x.toFixed(2), y: +fxLightCtl.y.toFixed(2), z: +fxLightCtl.z.toFixed(2) }
    };
  }

  /* ══════════ v3.17.0 — 7일 소원등 완성 '만월 소원등 승천' 연출 ══════════
     v3.16.1 연등 달기 이벤트의 비행 연등(leFly) · 금빛 입자(leFx: 불꽃 28 · 파문 2겹 · 꽃잎 16) ·
     공용 fxLight 1기를 그대로 재사용해, 완성된 만월 소원등이 아바타 앞에서 밤하늘로 두둥실 오른다.
     · 새 PointLight 0개 · 새 지오메트리/텍스처 0개 · 천장 연등(lanterns)과 무관한 일회성 연출
     · 도착하면 금빛 파문·꽃잎이 퍼지고(도착 풍경·종소리는 lanternEvent.arrivals 로 알림), 이어 1.1초 동안 빛으로 스며들 듯 사라진다 */
  const SKY_ASCEND = 3.2, SKY_FADE = 1.1;
  const skyEvent = {
    active: false, t: 0, dur: SKY_ASCEND, phase: 'idle', fadeT: 0, gold: true, arrivals: 0,
    from: new THREE.Vector3(), to: new THREE.Vector3(), lastScale: 1
  };
  function paintFlyLantern(T) {
    leFly.bodyMat.color.setHex(T.body); leFly.bodyMat.emissive.setHex(T.emissive); leFly.bodyMat.emissiveIntensity = 0.30;
    leFly.bodyMat.opacity = 0.96;
    if (leFly.petalMat) { leFly.petalMat.color.setHex(T.petal); leFly.petalMat.emissive.setHex(T.emissive); leFly.petalMat.emissiveIntensity = 0.42; leFly.petalMat.opacity = 1; }
    if (leFly.tassel && leFly.tassel.material) { leFly.tassel.material.color.setHex(T.tassel); leFly.tassel.material.emissive.setHex(T.tassel); leFly.tassel.material.transparent = true; leFly.tassel.material.opacity = 1; }
    leFly.glowMat.color.setHex(T.glow); leFly.glowMat.opacity = 0.18; leFly.glow.scale.setScalar(1.1);
  }
  function celebrateSkyWish(opts = {}) {
    const e = lanternEvent;
    if (e.active) e.active = false;
    hideLanternEventFx();
    const f = opts.from || { x: 0, y: 1.2, z: 12 };
    const t = opts.to || { x: f.x + 1.5, y: f.y + 13.5, z: f.z - 1.0 };
    skyEvent.from.set(f.x, f.y, f.z);
    skyEvent.to.set(t.x, t.y, t.z);
    skyEvent.active = true; skyEvent.t = 0; skyEvent.dur = SKY_ASCEND; skyEvent.phase = 'ascend'; skyEvent.fadeT = 0;
    skyEvent.gold = opts.gold !== false;
    e.to.set(t.x, t.y, t.z);          // 도착 파문·꽃잎 좌표 공유(업데이트 블록 재사용)
    e.ringT = 99; e.petalT = 99; e.lightColor = skyEvent.gold ? 0xffd780 : 0xfff2d4;
    const T = LANTERN_TYPES[skyEvent.gold ? 'gold' : 'white'] || LANTERN_TYPES.gold;
    paintFlyLantern(T);
    const g = leFly.group;
    g.visible = true; g.position.copy(skyEvent.from); g.scale.setScalar(0.95); g.rotation.set(0, 0, 0);
    leFx.motes.visible = true; leFx.moteMat.opacity = 0; leFx.moteMat.color.setHex(T.glow);
    leFx.ring.visible = false; leFx.ring2.visible = false; leFx.petals.visible = false;
    for (let i = 0; i < 16; i++) leFx.petals.setMatrixAt(i, leFx.zeroM);
    leFx.petals.instanceMatrix.needsUpdate = true;
    return true;
  }
  function updateSkyEvent(time, dt, cam) {
    const s = skyEvent;
    if (!s.active) return;
    const g = leFly.group;
    if (s.phase === 'ascend') {
      s.t += dt;
      const k = Math.min(1, s.t / s.dur);
      const rise = 1 - Math.pow(1 - k, 1.7);                  // 처음엔 힘차게, 하늘에 가까울수록 천천히
      const sway = 0.32 * Math.sin(Math.PI * k);
      const x = s.from.x + (s.to.x - s.from.x) * k + Math.sin(s.t * 3.4 + 0.4) * sway * 0.5;
      const z = s.from.z + (s.to.z - s.from.z) * k + Math.cos(s.t * 2.7) * sway * 0.4;
      const y = s.from.y + (s.to.y - s.from.y) * rise;
      g.visible = true; g.position.set(x, y, z);
      const sc = 0.95 + 0.85 * k;
      g.scale.setScalar(sc);
      g.rotation.y = s.t * 0.95; g.rotation.z = Math.sin(s.t * 2.9) * 0.15; g.rotation.x = Math.cos(s.t * 2.1) * 0.07;
      const ig = Math.max(0, Math.min(1, (s.t - 0.08) / (s.dur * 0.7)));
      const igE = ig * ig * (3 - 2 * ig);
      leFly.bodyMat.emissiveIntensity = 0.30 + 0.72 * igE;
      leFly.glowMat.opacity = 0.18 + 0.82 * igE;
      leFly.glow.scale.setScalar(1.1 + 1.6 * igE);
      wantFxLight(6 + 16 * igE, x, y - 0.9 * sc, z, lanternEvent.lightColor, 9.5);
      // 금빛 불꽃 입자 — 연등 둘레를 나선으로 감으며 하늘로 흩날린다
      const arr = leFx.motePos, N = leFx.N;
      for (let i = 0; i < N; i++) {
        const a = i * 2.399 + s.t * (1.2 + (i % 3) * 0.55);
        const rr = 0.26 + (i % 5) * 0.10 + 0.42 * k;
        arr[i * 3] = x + Math.cos(a) * rr;
        arr[i * 3 + 1] = (y - 0.9 * sc) - (i % 4) * 0.24 * (1 - 0.3 * k) + Math.sin(s.t * 2.6 + i * 1.7) * 0.08;
        arr[i * 3 + 2] = z + Math.sin(a) * rr;
      }
      leFx.motes.geometry.attributes.position.needsUpdate = true;
      leFx.moteMat.opacity = Math.min(1, s.t / 0.3) * (1 - Math.pow(k, 8));
      s.lastScale = sc;
      if (s.t >= s.dur) {
        // 도착 — 금빛 파문 2겹 · 꽃잎 16장이 퍼진다
        s.phase = 'fade'; s.fadeT = 0; s.arrivals += 1;
        lanternEvent.arrivals += 1;
        lanternEvent.ringT = 0; lanternEvent.petalT = 0;
        leFx.motes.visible = false; leFx.moteMat.opacity = 0;
        leFx.ring.visible = true; leFx.ring2.visible = true;
        leFx.ring.position.set(s.to.x, s.to.y - 0.4, s.to.z);
        leFx.ring2.position.set(s.to.x, s.to.y - 0.4, s.to.z);
        leFx.petals.visible = true;
      }
    } else if (s.phase === 'fade') {
      s.fadeT += dt;
      const kf = Math.min(1, s.fadeT / SKY_FADE);
      const y = s.to.y + kf * 2.4;
      g.position.set(s.to.x + Math.sin(s.fadeT * 1.8) * 0.25, y, s.to.z);
      g.rotation.y += dt * 0.8;
      g.scale.setScalar((s.lastScale || 1.8) * (1 - 0.35 * kf));
      leFly.bodyMat.emissiveIntensity = 1.02 * (1 - kf);
      leFly.bodyMat.opacity = 0.96 * (1 - kf);
      if (leFly.tassel) leFly.tassel.material.opacity = 1 - kf;
      if (leFly.petalMat) leFly.petalMat.opacity = 1 - kf;
      leFly.glowMat.opacity = Math.max(0, 0.85 * (1 - kf * 1.05));
      leFly.glow.scale.setScalar(2.7 * (1 + kf * 0.8));
      wantFxLight(22 * Math.pow(1 - kf, 2) + 1, s.to.x, y - 1.0, s.to.z, lanternEvent.lightColor, 9.5);
      if (kf >= 1) {
        s.active = false; s.phase = 'done';
        g.visible = false;
        leFly.bodyMat.opacity = 0.96;
        if (leFly.tassel) leFly.tassel.material.opacity = 1;
        if (leFly.petalMat) leFly.petalMat.opacity = 1;
      }
    }
  }
  function skyEventState() {
    const s = skyEvent, g = leFly.group;
    return {
      active: s.active, phase: s.phase, t: +s.t.toFixed(2), dur: s.dur, fadeT: +s.fadeT.toFixed(2), gold: s.gold, arrivals: s.arrivals,
      lantern: { visible: g.visible, x: +g.position.x.toFixed(2), y: +g.position.y.toFixed(2), z: +g.position.z.toFixed(2), scale: +g.scale.x.toFixed(2), emissive: +leFly.bodyMat.emissiveIntensity.toFixed(2), opacity: +leFly.bodyMat.opacity.toFixed(2), glowOpacity: +leFly.glowMat.opacity.toFixed(2) },
      from: { x: +s.from.x.toFixed(2), y: +s.from.y.toFixed(2), z: +s.from.z.toFixed(2) },
      to: { x: +s.to.x.toFixed(2), y: +s.to.y.toFixed(2), z: +s.to.z.toFixed(2) },
      motes: { visible: leFx.motes.visible, opacity: +leFx.moteMat.opacity.toFixed(2), count: leFx.N },
      ring: { visible: leFx.ring.visible, opacity: +leFx.ring.material.opacity.toFixed(2) },
      petals: { visible: leFx.petals.visible, opacity: +leFx.petalMat.opacity.toFixed(2), count: 16 },
      fxLight: { I: +fxLightCtl.I.toFixed(2), x: +fxLightCtl.x.toFixed(2), y: +fxLightCtl.y.toFixed(2), z: +fxLightCtl.z.toFixed(2) }
    };
  }

  /* ══════════ 촛불 (기본 + 사용자 수능기원 촛불) ══════════ */
  const candleHitGeo = new THREE.SphereGeometry(0.5, 8, 6);
  const candleRoot = new THREE.Group();
  hall.add(candleRoot);
  const candleRoot2 = new THREE.Group();   // 제2대웅전 촛불 (v3.3.3 · hall2 그룹에 붙인다)
  const candleRoot3 = new THREE.Group();   // 제3대웅전 촛불 (v3.4.0 · world 좌표)
  root.add(candleRoot3);
  const candleRootFor = (hall) => (hall === 3 ? candleRoot3 : hall === 2 ? candleRoot2 : candleRoot);
  const candleRecs = new Map();
  const candleList = [];
  /* v3.8.1 — 수능기원 촛불 명패가 참배객을 정면으로 마주 보게 한다.
     · 제1·제2대웅전은 그룹 회전이 없어 로컬 +z 가 그대로 참배객(남쪽) 쪽이다.
     · 제3대웅전은 서쪽을 향해 세워져 있어(ry = -90°) 촛불 그룹을 -90° 돌려야 로컬 +z 가 서쪽(참배객)을 향한다.
       (v3.8.0 까지 제3대웅전 촛불 그룹이 돌아 있지 않아 명패가 옆인 남쪽을 향하고 있었다)
     · 촛불마다 무작위 yaw 를 주던 것도 없애 글자 면이 늘 정면을 향하게 한다. */
  const CANDLE_FACING = { 1: 0, 2: 0, 3: HALL3.ry };
  const CANDLE_SCALE = { 1: 1.5, 2: 1.15, 3: 1.15 };
  /* 명패 치수(월드 기준 · 세 법당 공통) — 촛불 바로 앞쪽에 세우고 참배객 눈높이를 향해 22° 눕혀 세운다 */
  const PLQ = { w: 0.56, h: 0.175, t: 0.032, tilt: 0.4, fwd: 0.235, rest: 0.022, k: 1.15 };

  function makeCandle(opts = {}) {
    const g = new THREE.Group();
    const isDefault = !!opts.isDefault;
    const tall = !!opts.tall;
    const gs = opts.scale || 1;          // 이 촛불의 최종 배율 (제2·3대웅전 1.15 · 제1대웅전 1.5)
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 0.07, 14), M.gold);
    holder.position.y = 0.035; holder.castShadow = true; g.add(holder);

    const waxH = tall ? 0.64 : 0.36;
    const waxMat = new THREE.MeshStandardMaterial({
      color: isDefault ? 0xffe9bd : 0xf8e8c8, roughness: 0.55,
      emissive: 0xffb054, emissiveIntensity: 0.16
    });
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.096, waxH, 14), waxMat);
    wax.position.y = 0.07 + waxH / 2; wax.castShadow = true; g.add(wax);
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.094, 12, 8), waxMat);
    drip.scale.set(1, 0.36, 1); drip.position.y = 0.07 + waxH; g.add(drip);

    const flameY = 0.07 + waxH + 0.12;
    const flameG = new THREE.Group();
    flameG.position.y = flameY;
    g.add(flameG);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff6c2, toneMapped: false }));
    inner.scale.set(0.82, 1.9, 0.82);
    flameG.add(inner);
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
    outer.scale.set(0.82, 2.05, 0.82);
    outer.position.y = 0.008;
    flameG.add(outer);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFlameGlow, color: 0xffb055, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.y = flameY + 0.02;
    glow.scale.set(1.05, 1.05, 1);
    g.add(glow);

    if (opts.name && !isDefault) {
      /* v3.8.1 — 명패: 촛불 앞쪽(참배객 쪽)에 세우고 글자 면(+z)이 참배객을 정면으로 마주 본다.
         · 그룹 배율(gs)과 무관하게 세 법당 모두 같은 크기가 되도록 메시 배율을 보정한다(ks = 1.15 / gs).
         · 불단 턱에 묻히지 않도록 얇은 금빛 받침(좌판) 위에 밑변을 살짝 띄워 올린다(rest).
         · 참배객 눈높이를 향해 22° 눕혀(rotation.x = -tilt) 글자가 위에서 내려다보아도 잘 읽힌다. */
      const ks = PLQ.k / gs;
      const tex = texCandlePlaque(opts.name);
      const plqMat = new THREE.MeshStandardMaterial({
        map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.3,
        roughness: 0.5, metalness: 0.15
      });
      const lift = (PLQ.h / 2 * Math.cos(PLQ.tilt) + PLQ.t / 2 * Math.sin(PLQ.tilt)) * PLQ.k;   // 명패 밑변 → 중심 높이(월드)
      const plq = new THREE.Mesh(new THREE.BoxGeometry(PLQ.w, PLQ.h, PLQ.t), plqMat);
      plq.scale.setScalar(ks);
      plq.position.set(0, (PLQ.rest + lift) / gs, PLQ.fwd / gs);
      plq.rotation.x = -PLQ.tilt;
      plq.castShadow = true;
      g.add(plq);
      // 명패 받침 — 불단 턱 위에 나란히 놓는 얇은 금빛 좌판
      const base = new THREE.Mesh(new THREE.BoxGeometry(PLQ.w, 0.02, 0.11), M.gold);
      base.scale.setScalar(ks);
      base.position.set(0, 0.01 / gs, PLQ.fwd / gs);
      g.add(base);
    }

    const hit = new THREE.Mesh(candleHitGeo, lanternHitMat);
    hit.position.y = 0.3;
    hit.userData = { kind: 'candle', id: opts.id || null, default: isDefault };
    g.add(hit);
    hitMeshes.push(hit);

    return { group: g, flameG, inner, outer, glow, hit, phase: Math.random() * Math.PI * 2, popActive: false, spot: 0 };
  }

  // 기본 촛불 2개 (높은 촛대)
  [-1, 1].forEach((sx) => {
    const rec = makeCandle({ isDefault: true, tall: true });
    rec.group.position.set(sx * 3.6, 2.14, -18.95);
    rec.group.scale.setScalar(1.55);
    rec.scaleTo = 1.55;
    rec.id = 'default-candle-' + (sx > 0 ? 'r' : 'l');
    rec.hit.userData.id = rec.id;
    rec.isDefault = true;
    rec.hall = 1;
    rec.item = { id: rec.id, name: '기본 등불', wish: '', ts: Date.now(), isDefault: true };
    rec.base = rec.group.position.clone();
    candleRoot.add(rec.group);
    candleRecs.set(rec.id, rec);
    candleList.push(rec);
  });

  /* 사용자 촛불 자리 (v3.8.1 재배치) — 앞 명패(폭 0.64m · 앞쪽으로 0.30m)가 서로 겹치지 않고
     불단 턱 안에 넉넉히 들어오도록 간격을 넓혔다. 첫 자리는 정면 가운데.
       제1대웅전: 앞줄 z −18.55(제단 천 앞선 −18.175) · 뒷줄 z −19.2 (가운데 향로 좌우) */
  const CANDLE_SLOTS = [];
  {
    const sym = (arr) => arr.flatMap((v) => [v, -v]);
    sym([0.98, 2.06, 3.14, 4.2]).forEach((x) => CANDLE_SLOTS.push({ x, y: 2.14, z: -18.55 }));
    sym([0.42, 1.5, 2.58, 3.66]).forEach((x) => CANDLE_SLOTS.push({ x, y: 2.14, z: -19.2 }));
  }
  // 제2대웅전 사용자 촛불 자리 — 앞줄은 아래 단(붉은 앞단 top y 1.24 · z −12.01~−11.21),
  //   뒷줄은 한 단 위( top y 1.47 · z −12.45~−11.85 )에 놓는다 (v3.8.1: 뒷줄이 앞 단 높은 턱에 묻히던 문제 수정)
  const CANDLE_SLOTS2 = [];
  {
    const cx2 = HALL2.cx;
    const sym = (arr) => arr.flatMap((v) => [v, -v]);
    [0, ...sym([0.95, 1.9, 2.85, 3.7])].forEach((o) => {
      CANDLE_SLOTS2.push({ x: cx2 + o, y: 1.242, z: -11.52, hall: 2 });
    });
    sym([0.5, 1.5, 2.5, 3.4]).forEach((o) => {
      CANDLE_SLOTS2.push({ x: cx2 + o, y: 1.47, z: -12.04, hall: 2 });
    });
  }
  // 제3대웅전 사용자 촛불 자리 (v3.11.0 — 넓어진 수미단·아래 단에 맞춰 확대)
  //   앞줄(9자리)은 아래 단(로컬 top y 1.242 · lz −2.47~−1.69) · 뒷줄(8자리)은 한 단 위(로컬 top y 1.47 · lz −2.93~−2.31)
  const CANDLE_SLOTS3 = [];
  {
    const sym = (arr) => arr.flatMap((v) => [v, -v]);
    [0, ...sym([1.1, 2.2, 3.3, 4.4])].forEach((lx) => {
      const w = hall3World(lx, -2.62);
      CANDLE_SLOTS3.push({ x: w.x, y: HILL.H + 1.242, z: w.z, hall: 3 });
    });
    sym([0.55, 1.65, 2.75, 3.85]).forEach((lx) => {
      const w = hall3World(lx, -3.30);
      CANDLE_SLOTS3.push({ x: w.x, y: HILL.H + 1.47, z: w.z, hall: 3 });
    });
  }
  function candleSlotAt(i, hall = 1) {
    if (hall === 3) {
      const n3 = CANDLE_SLOTS3.length;
      const base3 = CANDLE_SLOTS3[i % n3];
      const lap3 = Math.floor(i / n3);
      // 둘째 바퀴부터는 제단 앞쪽(x 축)으로 반 지름만큼 붙여 둔다 (첫 바퀴는 자리 그대로)
      const off3 = lap3 ? (lap3 % 2 ? 0.1 : -0.1) : 0;
      return { x: base3.x - off3, y: base3.y, z: base3.z, hall: 3 };
    }
    if (hall === 2) {
      const n2 = CANDLE_SLOTS2.length;
      const base2 = CANDLE_SLOTS2[i % n2];
      const lap2 = Math.floor(i / n2);
      const off2 = lap2 ? (lap2 % 2 ? 0.1 : -0.1) : 0;
      return { x: base2.x + off2, y: base2.y, z: base2.z + lap2 * 0.02, hall: 2 };
    }
    const n = CANDLE_SLOTS.length;
    const base = CANDLE_SLOTS[i % n];
    const lap = Math.floor(i / n);
    const off1 = lap ? (lap % 2 ? 0.1 : -0.1) : 0;
    return { x: base.x + off1, y: base.y, z: base.z - lap * 0.02, hall: 1 };
  }

  function userCandleCount(hall) {
    let n = 0;
    for (const rec of candleList) if (!rec.isDefault && (rec.hall === 3 ? 3 : rec.hall === 2 ? 2 : 1) === hall) n++;
    return n;
  }

  function addUserCandle(item, index) {
    const hall = item && item.hall === 3 ? 3 : (item.hall === 2 ? 2 : 1);
    const idx = (typeof index === 'number' && index >= 0) ? index : userCandleCount(hall);
    const slot = candleSlotAt(idx, hall);
    const sc = CANDLE_SCALE[hall];
    const rec = makeCandle({ name: item.name, id: item.id, scale: sc });
    rec.group.position.set(slot.x, slot.y, slot.z);
    rec.group.rotation.y = CANDLE_FACING[hall];       // v3.8.1 — 명패 글자 면이 참배객 정면을 향하게
    rec.group.scale.setScalar(0.01);
    rec.scaleTo = sc;
    rec.popActive = true;
    rec.spot = 1.0;
    rec.id = item.id;
    rec.isDefault = false;
    rec.hall = hall;
    rec.item = item;
    rec.base = rec.group.position.clone();
    candleRootFor(hall).add(rec.group);
    candleRecs.set(rec.id, rec);
    candleList.push(rec);
    return rec;
  }

  function removeCandleMesh(id) {
    const rec = candleRecs.get(id);
    if (!rec || rec.isDefault) return;
    candleRootFor(rec.hall).remove(rec.group);
    const hi = hitMeshes.indexOf(rec.hit);
    if (hi >= 0) hitMeshes.splice(hi, 1);
    candleRecs.delete(id);
    const li = candleList.indexOf(rec);
    if (li >= 0) candleList.splice(li, 1);
  }

  function reflowCandles(items) {
    const cnt = { 1: 0, 2: 0, 3: 0 };
    (items || []).forEach((item) => {
      const rec = candleRecs.get(item.id);
      if (!rec || rec.isDefault) return;
      const hall = item.hall === 3 ? 3 : (item.hall === 2 ? 2 : 1);
      const slot = candleSlotAt(cnt[hall]++, hall);
      rec.base.set(slot.x, slot.y, slot.z);
      rec.group.position.set(slot.x, slot.y, slot.z);
      rec.group.rotation.y = CANDLE_FACING[hall];
    });
  }

  /* ══════════ 석등 · 범종각 · 일주문 ══════════ */
  const glowSpriteMat = (color, opacity = 0.7, scale = 1) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.scale.set(scale, scale, 1);
    return sp;
  };

  function makeStoneLantern() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.66), M.stonePlain);
    base.position.y = 0.11; base.castShadow = true; g.add(base);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.86, 10), M.stonePlain);
    pillar.position.y = 0.65; pillar.castShadow = true; g.add(pillar);
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.58), M.stonePlain);
    mid.position.y = 1.12; g.add(mid);
    const fireBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), M.stonePlain);
    fireBox.position.y = 1.38; fireBox.castShadow = true; g.add(fireBox);
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffdf9a, toneMapped: false });
    for (let i = 0; i < 4; i++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.26), winMat);
      const a = (i / 4) * Math.PI * 2;
      win.position.set(Math.sin(a) * 0.216, 1.38, Math.cos(a) * 0.216);
      win.rotation.y = a;
      g.add(win);
    }
    const gl = glowSpriteMat(0xffd27a, 0.6, 1.5);
    gl.position.y = 1.4; g.add(gl);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.36, 4), M.stoneDark);
    roof.position.y = 1.78; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), M.stoneDark);
    knob.position.y = 2.0; g.add(knob);
    return g;
  }
  MAP.stoneLanterns.forEach(([x, z]) => {
    const sl = makeStoneLantern();
    sl.position.set(x, 0, z);
    root.add(sl);
  });

  /* ══════════════════════════════════════════════════════════════════
     v3.3.0 확장 구역 — 전통 아치 다리 · 제2대웅전(삼존불) 섬 · 부처님 입상 광장
     ══════════════════════════════════════════════════════════════════ */

  // ── 공용 조형 도우미 (지오메트리·재질 공유로 드로우콜 최소화) ──
  const UNIT_SPH = new THREE.SphereGeometry(1, 16, 12);
  const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
  const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
  const UNIT_CYL28 = new THREE.CylinderGeometry(1, 1.06, 1, 30);
  const UNIT_CONE = new THREE.ConeGeometry(1, 1, 6);
  const UNIT_TORUS = new THREE.TorusGeometry(1, 0.03, 8, 44);
  const HAIR_CAP = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.44);

  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const _p3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3();
  const _col = new THREE.Color();

  function makeInst(geo, mat, items, parent) {
    if (!items.length) return null;
    const inst = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it, i) => {
      _p3.set(it.p[0], it.p[1], it.p[2]);
      _e.set(it.r ? it.r[0] : 0, it.r ? it.r[1] : 0, it.r ? it.r[2] : 0);
      _q.setFromEuler(_e);
      const s = it.s == null ? 1 : it.s;
      if (typeof s === 'number') _s3.set(s, s, s); else _s3.set(s[0], s[1], s[2]);
      _m4.compose(_p3, _q, _s3);
      inst.setMatrixAt(i, _m4);
      if (it.c != null) { _col.set(it.c); inst.setColorAt(i, _col); }
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.castShadow = true; inst.receiveShadow = true;
    parent.add(inst);
    return inst;
  }

  // 두 점 사이를 잇는 원기둥(팔·목 등) — 하나의 InstancedMesh 로 모은다
  function makeLimbs(pairs, mat, parent) {
    if (!pairs.length) return null;
    const inst = new THREE.InstancedMesh(UNIT_CYL, mat, pairs.length);
    pairs.forEach(([ax, ay, az, bx, by, bz, r], i) => {
      _dir.set(bx - ax, by - ay, bz - az);
      const len = _dir.length();
      _q.setFromUnitVectors(_up, _dir.clone().normalize());
      _p3.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      _s3.set(r, len, r);
      _m4.compose(_p3, _q, _s3);
      inst.setMatrixAt(i, _m4);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = true;
    parent.add(inst);
    return inst;
  }

  function tubeFrom(points, radius, mat, parent, seg = 22, radial = 6) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, radius, radial, false), mat);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // ── 황금 불상 공용 재질 ──
  const GZ = {
    gold: new THREE.MeshStandardMaterial({ color: 0xf2c35c, metalness: 0.68, roughness: 0.3, emissive: 0x8a5a12, emissiveIntensity: 0.5, envMapIntensity: 0.9 }),
    goldL: new THREE.MeshStandardMaterial({ color: 0xffe4a4, metalness: 0.52, roughness: 0.28, emissive: 0xa5741e, emissiveIntensity: 0.55, envMapIntensity: 0.9 }),
    goldD: new THREE.MeshStandardMaterial({ color: 0xc08c36, metalness: 0.72, roughness: 0.4, emissive: 0x4a2f08, emissiveIntensity: 0.38, envMapIntensity: 0.8 }),
    hair: new THREE.MeshStandardMaterial({ color: 0x8a6a2c, metalness: 0.6, roughness: 0.46, emissive: 0x3a2708, emissiveIntensity: 0.42 }),
    face: new THREE.MeshStandardMaterial({ color: 0x6a4a1c, metalness: 0.5, roughness: 0.5, emissive: 0x2a1a06, emissiveIntensity: 0.35 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0xa8603a, metalness: 0.3, roughness: 0.5, emissive: 0x4a1f0e, emissiveIntensity: 0.4 }),
    haloDisc: new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.26, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
    ray: new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.62, toneMapped: false, side: THREE.DoubleSide })
  };
  const haloGlowMat = new THREE.SpriteMaterial({ map: texGlow, color: 0xffd87a, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

  // 빛기둥(입상 뒤 위로 뻗는 빛줄기) 텍스처
  const texBeam = canvasTex(64, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1);
      const av = Math.pow(v, 1.5) * (1 - Math.pow(v, 7));
      for (let x = 0; x < w; x++) {
        const u = (x / (w - 1)) * 2 - 1;
        const a = Math.min(1, av * Math.pow(Math.max(0, 1 - u * u), 1.7));
        const k = (y * w + x) * 4;
        img.data[k] = 255; img.data[k + 1] = 230; img.data[k + 2] = 172; img.data[k + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
  });
  const beamMat = new THREE.MeshBasicMaterial({ map: texBeam, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });

  // 위에서 내려오는 황금 빛기둥(god-ray) — 하늘에서 입상 위로 쏟아지는 빛줄기 (v3.3.1)
  const texGodRay = canvasTex(128, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const vy = y / (h - 1);                 // 0 = 위(하늘) → 1 = 아래(입상)
      const fall = Math.pow(1 - vy, 1.1) * (1 - Math.pow(vy, 10));
      for (let x = 0; x < w; x++) {
        const u = (x / (w - 1)) * 2 - 1;
        const spread = Math.pow(Math.max(0, 1 - u * u), 1.4);
        const core = Math.exp(-u * u * 9) * 0.78;
        const streak = 0.84 + 0.16 * Math.sin(u * 42 + y * 0.012) * Math.sin(u * 17 - 1.3);
        const a = Math.min(1, fall * (spread * 0.58 + core) * streak);
        const k = (y * w + x) * 4;
        img.data[k] = 255; img.data[k + 1] = 238; img.data[k + 2] = 188; img.data[k + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
  });
  const godRayMats = [];
  const makeGodRayMat = (opacity) => {
    const m = new THREE.MeshBasicMaterial({ map: texGodRay, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    m.userData.baseOpacity = opacity;
    godRayMats.push(m);
    return m;
  };

  // 입상 전용 금빛 조명 (동쪽 섬은 해 그림자가 닿지 않아 서쪽에서 부처님을 밝혀 드린다)
  const statueLight = new THREE.DirectionalLight(0xffdd9a, 1.25);
  statueLight.position.set(8, 22, 16);
  statueLight.target.position.set(44, 6, 9.5);
  root.add(statueLight, statueLight.target);

  /* ══════════ 동쪽 섬 터(제2대웅전·입상 구역) — 풀밭 · 절벽 · 기암 ══════════ */
  {
    const N = 96, RINGS = [0.0, 0.4, 0.75, 1.0];
    const pos = [], uv = [], idx = [];
    pos.push(ISLAND.cx, -0.03, ISLAND.cz); uv.push(0, 0);
    for (let k = 1; k < RINGS.length; k++) {
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2, r = islandR(th) * RINGS[k];
        const x = ISLAND.cx + Math.cos(th) * r, z = ISLAND.cz + Math.sin(th) * r;
        pos.push(x, -0.03, z); uv.push(x / 3.65, z / 3.65);
      }
    }
    for (let i = 0; i < N; i++) idx.push(0, 1 + ((i + 1) % N), 1 + i);
    for (let k = 1; k < RINGS.length - 1; k++) {
      const base = 1 + (k - 1) * N, next = base + N;
      for (let i = 0; i < N; i++) {
        const a = base + i, b = base + ((i + 1) % N), c = next + i, d = next + ((i + 1) % N);
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const plateau2 = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texGrass, roughness: 1 }));
    plateau2.receiveShadow = true;
    root.add(plateau2);

    // 섬 절벽면 (위 터 가장자리 → 바다 밑)
    const sp = [-0.3, 1.4, 4.1, 7.6, 10.5];
    const ys = [-0.02, -2.4, -5.6, -9.2, SEA_Y - 2.5];
    const cp = [], cuv = [], cidx = [];
    for (let k = 0; k < sp.length; k++) {
      for (let i = 0; i <= N; i++) {
        const th = ((i % N) / N) * Math.PI * 2;
        const R0 = islandR(th);
        const jag = Math.sin(th * 13 + k * 1.7 + 1.3) * 0.6 + Math.sin(th * 23 + k * 0.9 + 0.4) * 0.4;
        const r = R0 + sp[k] + (k > 0 ? sp[k] * 0.22 * jag : 0);
        const y = ys[k] + (k > 0 && k < sp.length - 1 ? 0.9 * jag : 0);
        cp.push(ISLAND.cx + Math.cos(th) * r, y, ISLAND.cz + Math.sin(th) * r);
        cuv.push((th / (Math.PI * 2)) * 26, (k / (sp.length - 1)) * 3.2);
      }
    }
    for (let k = 0; k < sp.length - 1; k++) {
      for (let i = 0; i < N; i++) {
        const a = k * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        cidx.push(a, b, c, b, d, c);
      }
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    cg.setAttribute('uv', new THREE.Float32BufferAttribute(cuv, 2));
    cg.setIndex(cidx); cg.computeVertexNormals();
    const cliff2 = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ map: texRock, color: 0xd8cdb8, roughness: 0.96, flatShading: true }));
    cliff2.receiveShadow = true;
    root.add(cliff2);

    // 섬 가장자리 기암 + 바다에 솟은 해식암 (인스턴스 1개)
    const rockMat2 = new THREE.MeshStandardMaterial({ map: texRock, color: 0xffffff, roughness: 0.95, flatShading: true });
    const rocks2 = [];
    const rimN = 30;
    for (let i = 0; i < rimN; i++) {
      const th = (i / rimN) * Math.PI * 2 + 0.21 * Math.sin(i * 2.3);
      const deg = ((th * 180 / Math.PI) + 360) % 360;
      if (deg > 165 && deg < 195) continue;          // 다리 어귀(서쪽)는 비워 둔다
      const R0 = islandR(th);
      const rr = R0 + 0.1 + ((i * 7) % 5) * 0.42;
      const s = 1.0 + ((i * 11) % 6) * 0.2;
      const rx2 = ISLAND.cx + Math.cos(th) * rr, rz2 = ISLAND.cz + Math.sin(th) * rr;
      if (nearBridgeCorridor(rx2, rz2, 1.0)) continue;   // v3.5.0: BRIDGE1 동쪽 끝·BRIDGE2 서쪽 끝 위로 바위가 삐져나오지 않게 비운다
      rocks2.push([rx2, -0.4 * s, rz2, s * 1.45, s * 0.92, s * 1.2, i * 0.7]);
    }
    [[34.0, 25.0, 2.3, 7.8, 2.1], [59.0, 8.5, 2.4, 8.2, 2.2], [54.5, -17.5, 2.1, 6.8, 1.9]].forEach(([x, z, sx2, sy2, sz2], i) => {
      rocks2.push([x, SEA_Y + sy2 * 0.82, z, sx2, sy2, sz2, i * 1.3]);
    });
    const inst2 = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockMat2, rocks2.length);
    rocks2.forEach(([x, y, z, sx2, sy2, sz2, rot], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rot * 0.6, rot, rot * 0.4);
      dummy.scale.set(sx2, sy2, sz2);
      dummy.updateMatrix(); inst2.setMatrixAt(i, dummy.matrix);
      _col.setHSL(0.095 + (i % 5) * 0.008, 0.09 + (i % 3) * 0.015, 0.56 + (i % 4) * 0.035);
      inst2.setColorAt(i, _col);
    });
    inst2.receiveShadow = true;
    if (inst2.instanceColor) inst2.instanceColor.needsUpdate = true;
    root.add(inst2);
  }

  /* ══════════ 산언덕 터(제3대웅전·큰 범종각·전망대·이벤트 스팟) — 풀밭 산등성이 · 절벽 · 기암 ══════════ */
  {
    // v3.4.4: 평지 타원(꼭대기 마당) 안쪽 링 + 꼭대기 경계에서 산기슭 타원까지 같은 방향으로 이어지는 링
    const N = 108, TOP_R = [0.34, 0.67, 1.0], OUT_N = 10;
    const ringPs = [];
    TOP_R.forEach((s) => {
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2;
        ringPs.push([HILL.cx + Math.cos(th) * HILL.topRx * s, HILL.cz + Math.sin(th) * HILL.topRz * s]);
      }
    });
    for (let k = 1; k <= OUT_N; k++) {
      const v = k / OUT_N;
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2;
        const s = 1 + (hillSFoot(th) - 1) * v;
        ringPs.push([HILL.cx + Math.cos(th) * HILL.topRx * s, HILL.cz + Math.sin(th) * HILL.topRz * s]);
      }
    }
    const pos = [HILL.cx, HILL.H, HILL.cz], uv = [HILL.cx / 3.65, HILL.cz / 3.65], idx = [];
    for (const [rx, rz] of ringPs) { pos.push(rx, hillHeightAt(rx, rz), rz); uv.push(rx / 3.65, rz / 3.65); }
    for (let i = 0; i < N; i++) idx.push(0, 1 + ((i + 1) % N), 1 + i);
    const nRings = TOP_R.length + OUT_N;
    for (let k = 1; k < nRings; k++) {
      const base = 1 + (k - 1) * N, next = base + N;
      for (let i = 0; i < N; i++) {
        const a = base + i, b = base + ((i + 1) % N), c = next + i, d = next + ((i + 1) % N);
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const hillMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texGrass, roughness: 1 }));
    hillMesh.receiveShadow = true; root.add(hillMesh);

    // 산 절벽면 (산기슭 가장자리 → 바다 밑)
    const sp = [0.0, 0.03, 0.07, 0.12, 0.18];
    const ys = [0.0, -2.0, -5.2, -9.0, SEA_Y - 2.5];
    const cp = [], cuv = [], cidx = [];
    for (let k = 0; k < sp.length; k++) {
      for (let i = 0; i <= N; i++) {
        const th = ((i % N) / N) * Math.PI * 2;
        const jag = Math.sin(th * 13 + k * 1.7 + 2.2) * 0.6 + Math.sin(th * 23 + k * 0.9 + 1.1) * 0.4;
        const s = 1 + sp[k] + (k > 0 ? sp[k] * 0.22 * jag : 0);
        const y = ys[k] + (k > 0 && k < sp.length - 1 ? 0.9 * jag : 0);
        cp.push(HILL.cx + Math.cos(th) * HILL.Rx * s, y, HILL.cz + Math.sin(th) * HILL.Rz * s);
        cuv.push((th / (Math.PI * 2)) * 30, (k / (sp.length - 1)) * 3.2);
      }
    }
    for (let k = 0; k < sp.length - 1; k++) {
      for (let i = 0; i < N; i++) {
        const a = k * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        cidx.push(a, b, c, b, d, c);
      }
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    cg.setAttribute('uv', new THREE.Float32BufferAttribute(cuv, 2));
    cg.setIndex(cidx); cg.computeVertexNormals();
    const cliff3 = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ map: texRock, color: 0xd8cdb8, roughness: 0.96, flatShading: true }));
    cliff3.receiveShadow = true; root.add(cliff3);

    // 산기슭 기암 + 바다에 솟은 해식암 (인스턴스 1개)
    const rockMat3 = new THREE.MeshStandardMaterial({ map: texRock, color: 0xffffff, roughness: 0.95, flatShading: true });
    const rocks3 = [];
    const rimN = 40;
    for (let i = 0; i < rimN; i++) {
      const th = (i / rimN) * Math.PI * 2 + 0.19 * Math.sin(i * 2.3);
      const dth = Math.abs(Math.atan2(Math.sin(th - Math.PI), Math.cos(th - Math.PI)));
      const s = 1.0 + ((i * 11) % 6) * 0.2;
      const rr = 1.012 + ((i * 7) % 5) * 0.016;
      const rx3 = HILL.cx + Math.cos(th) * HILL.Rx * rr, rz3 = HILL.cz + Math.sin(th) * HILL.Rz * rr;
      if (nearBridgeCorridor(rx3, rz3, 1.0)) continue;   // v3.5.0: BRIDGE2 동쪽 끝·BRIDGE3 남쪽 끝(12지신 광장 다리) 위로 바위가 삐져나오지 않게 비운다
      rocks3.push([rx3, 0.12 * s, rz3, s * 1.45, s * 0.92, s * 1.2, i * 0.7]);
    }
    // 산비탈·꼭대기 가장자리 바위 (v3.11.0: 넓어진 꼭대기 마당 바깥 사면으로 다시 정리)
    [[72.5, -14.0], [80.0, -19.0], [102.0, -21.5], [116.5, -11.5], [118.0, 5.5], [108.5, 14.5], [88.0, 16.5], [74.5, 9.5]].forEach(([rx, rz], i) => {
      const s = 0.85 + (i % 3) * 0.28;
      rocks3.push([rx, hillHeightAt(rx, rz) + s * 0.22, rz, s * 1.3, s * 0.85, s * 1.1, i * 1.1]);
    });
    // 바다에 솟은 해식암
    [[66.0, 25.0, 2.0, 7.2, 1.8], [119.0, 12.0, 2.4, 8.6, 2.2], [116.0, -17.0, 2.0, 7.2, 1.8]].forEach(([x, z, sx2, sy2, sz2], i) => {
      rocks3.push([x, SEA_Y + sy2 * 0.82, z, sx2, sy2, sz2, i * 1.3]);
    });
    const inst3 = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockMat3, rocks3.length);
    rocks3.forEach(([x, y, z, sx2, sy2, sz2, rot], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rot * 0.6, rot, rot * 0.4);
      dummy.scale.set(sx2, sy2, sz2);
      dummy.updateMatrix(); inst3.setMatrixAt(i, dummy.matrix);
      _col.setHSL(0.095 + (i % 5) * 0.008, 0.09 + (i % 3) * 0.015, 0.56 + (i % 4) * 0.035);
      inst3.setColorAt(i, _col);
    });
    inst3.receiveShadow = true;
    if (inst3.instanceColor) inst3.instanceColor.needsUpdate = true;
    root.add(inst3);

    // v3.11.0: 넓어진 꼭대기 광장(42×35m) 돌바닥 — 평지 타원(21.0 × 17.5)에 맞춰 크게 확장
    const texPave = texStone.clone(); texPave.needsUpdate = true;
    texPave.wrapS = texPave.wrapT = THREE.RepeatWrapping; texPave.repeat.set(13.4, 11.0);
    const pave = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshStandardMaterial({ map: texPave, roughness: 0.95, color: 0xece3cd }));
    pave.rotation.x = -Math.PI / 2;
    pave.scale.set(19.1, 15.7, 1);
    pave.position.set(HILL.cx, HILL.H + 0.015, HILL.cz);
    pave.receiveShadow = true; root.add(pave);

    // v3.11.0: 앞마당 광장(화강암 판석 · 테두리 석재 · 신도) — 해탈문 안쪽에서 제3대웅전 큰 계단까지 시원하게 펼친다
    {
      const plazaMat = new THREE.MeshStandardMaterial({ map: texPave.clone(), roughness: 0.94, color: 0xf0e7d2 });
      plazaMat.map.wrapS = plazaMat.map.wrapT = THREE.RepeatWrapping; plazaMat.map.repeat.set(5.0, 5.0); plazaMat.map.needsUpdate = true;
      const plaza = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.07, 12.4), plazaMat);
      plaza.position.set(83.05, HILL.H + 0.035, -1.6); plaza.receiveShadow = true; root.add(plaza);
      // 광장 테두리 화강암 띠 (서·남·북)
      const edgeItems = [
        // v3.14.5: 서쪽 띠는 넓은 돌계단 상단 돌 참(z −2.64 ~ +5.64)을 비우고 북쪽 구간만 남긴다
        { p: [76.62, HILL.H + 0.07, -5.27], s: [0.36, 0.12, 5.26] },
        { p: [83.05, HILL.H + 0.07, -7.98], s: [12.6, 0.12, 0.36] },
        { p: [83.05, HILL.H + 0.07, 4.78], s: [12.6, 0.12, 0.36] }
      ];
      makeInst(UNIT_BOX, M.stoneDark, edgeItems, root);
      // 신도(神道) — 해탈문에서 제3대웅전 계단으로 곧게 이어지는 밝은 판석 길 (폭 3.4m)
      const pathPaveMat = new THREE.MeshStandardMaterial({ map: texPave.clone(), roughness: 0.92, color: 0xfff5df });
      pathPaveMat.map.wrapS = pathPaveMat.map.wrapT = THREE.RepeatWrapping; pathPaveMat.map.repeat.set(1.2, 6.4); pathPaveMat.map.needsUpdate = true;
      const sinDo = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.06, 3.4), pathPaveMat);
      sinDo.position.set(83.8, HILL.H + 0.05, 0.6); sinDo.receiveShadow = true; root.add(sinDo);
      makeInst(UNIT_BOX, M.gold, [
        { p: [83.8, HILL.H + 0.082, -1.12], s: [10.6, 0.02, 0.09] },
        { p: [83.8, HILL.H + 0.082, 2.32], s: [10.6, 0.02, 0.09] }
      ], root);
    }

    // v3.11.0: 꼭대기 가장자리 석축(石材 축대) — 돌난간 아래로 화강암 블록 축대를 둘러 산꼭대기 대지를 받친다
    {
      const wallA = HILL.topRx - 0.06, wallB = HILL.topRz - 0.08;
      const WN = 64;
      const wallItems = [], capItems = [];
      for (let i = 0; i < WN; i++) {
        const th0 = (i / WN) * Math.PI * 2, th1 = ((i + 1) / WN) * Math.PI * 2, thM = (th0 + th1) / 2;
        const x0 = HILL.cx + Math.cos(th0) * wallA, z0 = HILL.cz + Math.sin(th0) * wallB;
        const x1 = HILL.cx + Math.cos(th1) * wallA, z1 = HILL.cz + Math.sin(th1) * wallB;
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        // 서쪽 해탈문 개구부 · 남쪽 12지신 다리 어귀는 축대를 비운다
        const gateGap = Math.abs(mz - GATE3.z) < GATE3.railGapHalf + 0.3 && mx < HILL.cx;
        const bridgeGap = mz > HILL.cz && Math.abs(mx - BRIDGE3.x) < BRIDGE3.outerHalf + 0.4;
        if (gateGap || bridgeGap) continue;
        const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(-(z1 - z0), x1 - x0);
        wallItems.push({ p: [mx, HILL.H - 0.52, mz], r: [0, ang, 0], s: [L + 0.06, 1.55, 0.62] });
        capItems.push({ p: [mx, HILL.H + 0.12, mz], r: [0, ang, 0], s: [L + 0.08, 0.16, 0.82] });
      }
      makeInst(UNIT_BOX, M.stonePlain, wallItems, root);
      makeInst(UNIT_BOX, M.stoneDark, capItems, root);
    }

    // 다리에서 꼭대기로 오르는 돌길 (산비탈을 따라 완만하게 — 해탈문 앞에서 통로를 넓힌다 · v3.4.1 · v3.11.0: 넓어진 앞마당까지)
    {
      const seg = 36, halfW = 1.28, gateHalfW = GATE3.halfW + 0.02;
      const xA = BRIDGE2.x1 - 0.25, xB = GATE3.x + 1.0;
      const p2 = [], u2 = [], i2 = [];
      for (let i = 0; i <= seg; i++) {
        const x = xA + (xB - xA) * (i / seg);
        const y = hillHeightAt(x, BRIDGE2.z) + 0.035;
        const k = Math.max(0, Math.min(1, (x - 73.0) / 4.4));
        const hw = halfW + (gateHalfW - halfW) * (k * k * (3 - 2 * k));
        p2.push(x, y, BRIDGE2.z - hw, x, y, BRIDGE2.z + hw);
        u2.push(0, i * 0.5, 1.4 * (hw / halfW), i * 0.5);
      }
      for (let i = 0; i < seg; i++) { const a = i * 2; i2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3));
      pg.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2));
      pg.setIndex(i2); pg.computeVertexNormals();
      const pathMat3 = new THREE.MeshStandardMaterial({ map: texStone, roughness: 0.95, color: 0xdcd3bd, side: THREE.DoubleSide });
      const hillPath = new THREE.Mesh(pg, pathMat3); hillPath.receiveShadow = true; root.add(hillPath);
    }

    /* ══════════ v3.14.5: 제3대웅전 오름길 — 웅장한 넓은 화강암 돌계단 (순폭 7.04m · 33단 · 좌우 소맷돌) ══════════
       경사 돌길(발치 석등 입구)에서 해탈문·제3대웅전 앞마당까지 오르는 사찰 대계단.
       디딤판·챌판·코(nosing)·소맷돌·기둥돌·상단 돌 참을 모두 인스턴스로 한 번에 그린다.
       계단 바로 아래 지형은 hillHeightAt 이 계단 밑으로 깎아 두어 풀이 디딤판을 뚫지 않는다. */
    {
      const S = HILL_STAIRS, T = S.tread, R = S.rise, zc = S.zc;
      const W = S.halfW * 2 + 0.10;                                // 디딤판 폭(소맷돌 안쪽에 살짝 물리게)
      const stairs = new THREE.Group(); stairs.name = 'hill3Stairs'; root.add(stairs);
      // 디딤판·소맷돌·돌 참·기둥돌 재질 — texStone 판석 결을 면 크기에 맞춰 repeat 을 달리한다
      const stClothTex = (rx, ry) => { const t = texStone.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
      const stStepMat = new THREE.MeshStandardMaterial({ map: stClothTex(0.125, 3.0), color: 0xefe8d4, roughness: 0.93 });
      const stNoseMat = new THREE.MeshStandardMaterial({ color: 0xeee7d6, roughness: 0.86 });
      const stCheekMat = new THREE.MeshStandardMaterial({ map: stClothTex(5.25, 0.36), color: 0xd8d1bc, roughness: 0.95 });
      const stCapMat = new THREE.MeshStandardMaterial({ map: stClothTex(5.25, 0.28), color: 0xf2ebd8, roughness: 0.9 });
      const stLandMat = new THREE.MeshStandardMaterial({ map: stClothTex(1.0, 3.45), color: 0xefe8d4, roughness: 0.93 });
      const stPostMat = new THREE.MeshStandardMaterial({ map: stClothTex(0.5, 0.5), color: 0xdfd8c3, roughness: 0.95 });
      const stPostCapMat = new THREE.MeshStandardMaterial({ color: 0xa9a28e, roughness: 0.95 });

      // 1) 디딤판 33단 (각 단 상자: 윗면 = 디딤판 높이, 아래로 0.95m 묻어 챌판·티가 없다) + 밝은 코(nosing) 띄
      const steps = [], noses = [];
      for (let k = 0; k < S.n; k++) {
        const xf = S.x0 + k * T, y = hillStairStepY(k), depth = 0.95;
        const ox = k < S.n - 1 ? 0.003 : 0;       // 이음 틈 방지 · 맨 윗단은 상단 돌 참과 겹치지 않게
        steps.push({ p: [xf + T / 2 + ox, y - depth / 2, zc], s: [T + ox * 2, depth, W] });
        noses.push({ p: [xf + 0.032, y - 0.024, zc], s: [0.075, 0.05, W - 0.2] });
      }
      makeInst(UNIT_BOX, stStepMat, steps, stairs);
      makeInst(UNIT_BOX, stNoseMat, noses, stairs);

      // 2) 좌우 소맷돌(경계석) — 계단 기울기를 따라 오르는 화강암 판벽 + 덮개돌 + 기둥돌 3기씩
      const slope = Math.atan2(R, T);
      const slopeLen = Math.hypot(S.x1 - S.x0, S.yTop - S.yFoot);
      const midX = (S.x0 + S.x1) / 2;
      const lineY = (x) => S.yFoot + ((x - S.x0) / T) * R;   // 디딤판 뒷모서리를 지나는 계단 경사선
      const cheekWalls = [], cheekCaps = [], posts = [], postCaps = [], finials = [];
      [-1, 1].forEach((sd) => {
        const cz2 = zc + sd * (S.halfW + S.cheekW / 2 + 0.02);
        // 벽체(경사선 −0.61 ~ +0.25) · 덮개돌(경사선 +0.25 ~ +0.75)
        cheekWalls.push({ p: [midX, lineY(midX) - 0.18, cz2], r: [0, 0, slope], s: [slopeLen + 0.10, 0.86, S.cheekW] });
        cheekCaps.push({ p: [midX, lineY(midX) + 0.50, cz2], r: [0, 0, slope], s: [slopeLen + 0.34, 0.50, S.cheekW + 0.10] });
        // 기둥돌 — 아래·중간·위 3기 (소맷돌 시작·중턱·끝을 단정하게 눌러 준다)
        [S.x0 + 0.36, midX, S.x1 - 0.34].forEach((xp) => {
          const baseY = lineY(xp) - 0.78, topY = lineY(xp) + 1.04;
          posts.push({ p: [xp, (baseY + topY) / 2, cz2], s: [0.78, topY - baseY, 0.78] });
          postCaps.push({ p: [xp, topY + 0.06, cz2], s: [0.90, 0.12, 0.90] });
          finials.push({ p: [xp, topY + 0.26, cz2], s: 0.17 });
        });
      });
      makeInst(UNIT_BOX, stCheekMat, cheekWalls, stairs);
      makeInst(UNIT_BOX, stCapMat, cheekCaps, stairs);
      makeInst(UNIT_BOX, stPostMat, posts, stairs);
      makeInst(UNIT_BOX, stPostCapMat, postCaps, stairs);
      makeInst(UNIT_SPH, stPostCapMat, finials, stairs);

      // 3) 상단 돌 참 — 마지막 단에서 해탈문 앞마당까지 이어지는 넓은 화강암 석판 (윗면 = yTop)
      const landW = S.cheekOut * 2 + 0.12;
      makeInst(UNIT_BOX, stLandMat, [
        { p: [(S.x1 + S.landingX1) / 2, S.yTop - 0.25, zc], s: [S.landingX1 - S.x1, 0.50, landW] }
      ], stairs);

      stairs.userData.mood = { stepMat: stStepMat, noseMat: stNoseMat, cheekMat: stCheekMat, capMat: stCapMat, landMat: stLandMat, postMat: stPostMat };
    }

    // 산꼭대기 돌난간 — 서쪽 해탈문 개구부와 남쪽 12지신 광장 다리 어귀만 열어 둔다 (v3.4.1 · v3.4.3 · v3.4.4)
    {
      const a = HILL.topRx - 0.14, b = HILL.topRz - 0.16;
      const zHi = GATE3.z + GATE3.railGapHalf, zLo = GATE3.z - GATE3.railGapHalf;
      const zNorm = (v) => Math.max(-0.999, Math.min(0.999, v / b));
      const thStart = Math.PI - Math.asin(zNorm(zHi - HILL.cz));                // 서쪽 남단 (z = 4.35)
      const thEnd = Math.PI - Math.asin(zNorm(zLo - HILL.cz)) - Math.PI * 2;   // 서쪽 북단 (z = -1.35)
      const span = thStart - thEnd, NSEG = 170;
      // v3.4.4: 남쪽 12지신 광장 다리 어귀 — 다리 마루 폭(outerHalf)에 맞춰 |x − 91| ≤ gapX 구간 난간을 연다
      const gapX = BRIDGE3.outerHalf + 0.1;
      const xToTh = (x) => Math.acos(Math.max(-1, Math.min(1, (x - HILL.cx) / a)));
      const thR = xToTh(BRIDGE3.x + gapX), thL = xToTh(BRIDGE3.x - gapX);      // thR < thL (남쪽 반원)
      const pts = [];
      for (let i = 0; i <= NSEG; i++) {
        const th = thStart - (i / NSEG) * span;
        pts.push([HILL.cx + Math.cos(th) * a, HILL.cz + Math.sin(th) * b]);
      }
      const posts = [], caps = [], topRail = [], midRail = [];
      for (let i = 0; i < NSEG; i++) {
        const thMid = thStart - ((i + 0.5) / NSEG) * span;
        if (thMid > thR && thMid < thL) continue;
        const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
        const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx);
        const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        topRail.push({ p: [mx, HILL.H + 0.84, mz], r: [0, ang, 0], s: [L + 0.04, 0.13, 0.2] });
        midRail.push({ p: [mx, HILL.H + 0.46, mz], r: [0, ang, 0], s: [L + 0.02, 0.1, 0.12] });
        if (i % 2 === 0) {
          posts.push({ p: [x1, HILL.H + 0.47, z1], s: [0.22, 0.96, 0.22] });
          caps.push({ p: [x1, HILL.H + 1.0, z1], s: [0.3, 0.1, 0.3] });
        }
      }
      // 다리 어귀 양쪽 끝 기둥 — 난간 개구부를 단정하게 마무리한다
      [thR, thL].forEach((thG) => {
        const gx = HILL.cx + Math.cos(thG) * a, gz = HILL.cz + Math.sin(thG) * b;
        posts.push({ p: [gx, HILL.H + 0.56, gz], s: [0.34, 1.16, 0.34] });
        caps.push({ p: [gx, HILL.H + 1.19, gz], s: [0.44, 0.12, 0.44] });
      });
      // v3.14.5: 서쪽 해탈문 개구부(넓어진 돌계단 상단) 양끝 기둥
      [thStart, thEnd].forEach((thG) => {
        const gx = HILL.cx + Math.cos(thG) * a, gz = HILL.cz + Math.sin(thG) * b;
        posts.push({ p: [gx, HILL.H + 0.58, gz], s: [0.34, 1.2, 0.34] });
        caps.push({ p: [gx, HILL.H + 1.24, gz], s: [0.44, 0.12, 0.44] });
      });
      makeInst(UNIT_BOX, M.stonePlain, posts, root);
      makeInst(UNIT_BOX, M.stoneDark, caps, root);
      makeInst(UNIT_BOX, M.stonePlain, topRail, root);
      makeInst(UNIT_BOX, M.stoneDark, midRail, root);
    }

    /* ══════════ 해탈문 — 산언덕 꼭대기 입구를 장식하는 웅장한 전통 산문 대문 (v3.4.1) ══════════
       2단 석조 기단 위 굵은 붉은 기둥 4기 · 단청 들보 · 맞배 기와지붕 · 금빛 현판 「해탈문」 · 연꽃 봉오리 장식.
       로컬 좌표: +x = 세계 +z(남쪽), +z = 세계 −x(서쪽 = 오르막 길에서 올라오는 정면) */
    {
      const G = GATE3;
      const gate = new THREE.Group();
      gate.position.set(G.x, HILL.H, G.z);
      gate.rotation.y = -Math.PI / 2;
      gate.name = 'haeTalMun';
      root.add(gate);

      const pedMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xe3dac4 });
      pedMat.map.wrapS = pedMat.map.wrapT = THREE.RepeatWrapping; pedMat.map.repeat.set(2.2, 1.6); pedMat.map.needsUpdate = true;
      const beamMatG = M.dancheong.clone();
      beamMatG.map = texDancheong.clone(); beamMatG.map.wrapS = beamMatG.map.wrapT = THREE.RepeatWrapping; beamMatG.map.repeat.set(6, 1); beamMatG.map.needsUpdate = true;
      const greenCap = new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 });

      // 1) 2단 석조 기단 (좌우 페데스탈 — 중앙 4.4m 통로는 트여 있다) · 주춧돌 · 연꽃 봉오리
      const pedX = (G.pedInner + G.pedOuter) / 2;            // 3.1
      const pedW = G.pedOuter - G.pedInner;                   // 1.8
      const PB = 1.02, PT = 6.72, SH = PT - PB;
      const cols = [], pedItems = [], capItems = [], drumItems = [];
      const lotusBase = [], lotusTip = [], petalItems = [];
      [-1, 1].forEach((sx) => {
        pedItems.push({ p: [sx * pedX, -0.68, 0], s: [pedW, 2.0, 2.7] });            // 아래 단 (지형에 묻히게 깊게 · 상면 0.32)
        pedItems.push({ p: [sx * pedX, 0.45, 0], s: [pedW - 0.2, 0.26, 2.42] });      // 위 단 (0.32~0.58)
        capItems.push({ p: [sx * pedX, 0.64, 0], s: [pedW - 0.08, 0.12, 2.54] });     // 갑석 (0.58~0.70)
        [-1, 1].forEach((sz) => {
          cols.push([sx * G.lxPillar, sz * G.lzPillar]);
          drumItems.push({ p: [sx * G.lxPillar, 0.86, sz * G.lzPillar], s: [1, 0.32, 1] });   // 주춧돌
          // 연꽃 봉오리 석조 장식 — 기단 바깥 귀퉁이 네 곳
          const bx = sx * 3.74, bz = sz * 1.04, by = 0.70;
          lotusBase.push({ p: [bx, by + 0.06, bz], s: [0.21, 0.12, 0.21] });
          lotusTip.push({ p: [bx, by + 0.6, bz], s: 0.09 });
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            petalItems.push({ p: [bx + Math.cos(a) * 0.12, by + 0.24, bz + Math.sin(a) * 0.12], r: [0.4 * Math.sin(a), 0, -0.4 * Math.cos(a)], s: [0.14, 0.24, 0.11] });
          }
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 + 0.3;
            petalItems.push({ p: [bx + Math.cos(a) * 0.07, by + 0.36, bz + Math.sin(a) * 0.07], r: [0.2 * Math.sin(a), 0, -0.2 * Math.cos(a)], s: [0.12, 0.2, 0.1] });
          }
          petalItems.push({ p: [bx, by + 0.5, bz], s: [0.1, 0.19, 0.1] });
        });
      });
      makeInst(UNIT_BOX, pedMat, pedItems, gate);
      makeInst(UNIT_BOX, M.stoneDark, capItems, gate);
      makeInst(new THREE.CylinderGeometry(0.44, 0.52, 1, 14), M.stonePlain, drumItems, gate);
      makeInst(UNIT_CYL, lotusGold, lotusBase, gate);
      makeInst(UNIT_SPH, lotusGold, lotusTip, gate);
      makeInst(UNIT_SPH, lotusPetal, petalItems, gate);

      // 2) 굵은 붉은 기둥 4기 + 머리 단청 띠 · 금빛 고리
      makeInst(new THREE.CylinderGeometry(0.30, 0.36, SH, 16), M.woodRed, cols.map(([x, z]) => ({ p: [x, PB + SH / 2, z], s: 1 })), gate);
      makeInst(new THREE.CylinderGeometry(0.40, 0.42, 0.34, 16), greenCap, cols.map(([x, z]) => ({ p: [x, PT - 0.17, z], s: 1 })), gate);
      makeInst(new THREE.TorusGeometry(0.38, 0.05, 6, 18), M.gold, cols.map(([x, z]) => ({ p: [x, PT - 0.72, z], r: [Math.PI / 2, 0, 0], s: 1 })), gate);

      // 3) 단청 들보 · 중방 · 공포 (한 인스턴스로)
      const beamItems = [
        { p: [0, 6.98, G.lzPillar], s: [7.9, 0.52, 0.46] }, { p: [0, 6.98, -G.lzPillar], s: [7.9, 0.52, 0.46] },
        { p: [0, 6.5, G.lzPillar], s: [7.4, 0.32, 0.36] }, { p: [0, 6.5, -G.lzPillar], s: [7.4, 0.32, 0.36] },
        { p: [G.lxPillar, 6.98, 0], s: [0.44, 0.52, 2.1] }, { p: [-G.lxPillar, 6.98, 0], s: [0.44, 0.52, 2.1] }
      ];
      cols.forEach(([x, z]) => {
        beamItems.push({ p: [x, 7.34, z], s: [1.0, 0.22, 0.78] });
        beamItems.push({ p: [x, 7.54, z], s: [1.45, 0.2, 1.05] });
      });
      makeInst(UNIT_BOX, beamMatG, beamItems, gate);

      // 4) 맞배 기와지붕 (용마루는 좌우로 — 앞뒤 처마가 양쪽으로 뻗는다)
      const RGHX = 3.95, RGHW = 0.58, RGHD = 2.0, APEX = 9.1, EAVE = 7.76, LIFT = 0.5;
      const roofHalfG = (sign) => {
        const su = 24, sv = 6, pos = [], uvs = [], idx = [];
        for (let iv = 0; iv <= sv; iv++) {
          const v = iv / sv;
          for (let iu = 0; iu <= su; iu++) {
            const u = (iu / su) * 2 - 1, ax = Math.abs(u);
            const x = u * (RGHX + RGHW * Math.pow(v, 0.9));
            const z = sign * (v * RGHD + ax * ax * 0.14 * v * v);
            let y = APEX - (APEX - EAVE) * Math.pow(v, 0.85);
            y += LIFT * Math.pow(ax, 2.4) * Math.pow(v, 2);
            pos.push(x, y, z); uvs.push((u * 0.5 + 0.5) * 4.4, v * 2.4);
          }
        }
        for (let iv = 0; iv < sv; iv++) for (let iu = 0; iu < su; iu++) {
          const a = iv * (su + 1) + iu, b = a + 1, c = a + (su + 1), d = c + 1;
          if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
      };
      const eaveTrimG = (sign) => {
        const su = 22, pos = [], idx = [];
        for (let iu = 0; iu <= su; iu++) {
          const u = (iu / su) * 2 - 1, ax = Math.abs(u);
          const x = u * (RGHX + RGHW);
          const z = sign * (RGHD + ax * ax * 0.14);
          const y = EAVE + LIFT * Math.pow(ax, 2.4);
          pos.push(x, y + 0.02, z, x, y - 0.26, z);
        }
        for (let iu = 0; iu < su; iu++) {
          const a = iu * 2, b = a + 1, c = a + 2, d = a + 3;
          if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
      };
      const roofGF = new THREE.Mesh(roofHalfG(1), M.roof); roofGF.receiveShadow = true; roofGF.castShadow = true;
      const roofGB = new THREE.Mesh(roofHalfG(-1), M.roof); roofGB.receiveShadow = true; roofGB.castShadow = true;
      gate.add(roofGF, roofGB);
      gate.add(new THREE.Mesh(eaveTrimG(1), M.eaveTrim), new THREE.Mesh(eaveTrimG(-1), M.eaveTrim));
      // 용마루 · 치미 · 금빛 상륜
      put(gate, new THREE.BoxGeometry(8.9, 0.44, 0.56), M.roofRidge, 0, APEX + 0.02, 0);
      put(gate, new THREE.BoxGeometry(8.98, 0.14, 0.34), new THREE.MeshStandardMaterial({ color: 0x4c565c, roughness: 0.8 }), 0, APEX + 0.3, 0);
      const chiMi = [];
      [-1, 1].forEach((sx) => {
        chiMi.push({ p: [sx * 4.42, APEX + 0.36, 0], s: [0.5, 0.95, 0.5], r: [0, 0, -sx * 0.34] });
        chiMi.push({ p: [sx * 4.3, APEX + 0.12, 0], s: [0.52, 0.44, 0.62] });
      });
      makeInst(new THREE.ConeGeometry(1, 1, 6), M.roofRidge, chiMi, gate);
      put(gate, new THREE.SphereGeometry(0.24, 14, 12), M.gold, 0, APEX + 0.5, 0);
      put(gate, new THREE.CylinderGeometry(0.07, 0.17, 0.36, 10), M.goldDark, 0, APEX + 0.26, 0);

      // 박공면 (맞배지붕 양 끝 삼각 벽) + 금빛 둥근 장식
      const gableMat = new THREE.MeshStandardMaterial({ color: 0xf0e6d0, roughness: 0.95, side: THREE.DoubleSide });
      const gableBeam = [], gableDisc = [];
      [-1, 1].forEach((sx) => {
        const gx = sx * (RGHX - 0.04);
        const tri = new THREE.BufferGeometry();
        tri.setAttribute('position', new THREE.Float32BufferAttribute([
          gx, 7.2, -RGHD + 0.06, gx, 7.2, RGHD - 0.06, gx, APEX - 0.06, 0
        ], 3));
        tri.setIndex([0, 1, 2]); tri.computeVertexNormals();
        gate.add(new THREE.Mesh(tri, gableMat));
        gableBeam.push({ p: [gx + sx * 0.06, 7.22, 0], s: [0.16, 0.3, RGHD * 2 - 0.16] });
        gableDisc.push({ p: [gx + sx * 0.1, 7.98, 0], r: [0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0], s: 0.3 });
      });
      makeInst(UNIT_BOX, M.woodRedDark, gableBeam, gate);
      makeInst(new THREE.CircleGeometry(1, 20), M.gold, gableDisc, gate);

      // 처마 서까래 (앞뒤)
      const rafG = [];
      for (let i = 0; i < 16; i++) {
        const x = -3.75 + i * (7.5 / 15);
        rafG.push({ p: [x, 7.52, RGHD - 0.58], r: [1.2, 0, 0], s: [1, 1.27, 1] });
        rafG.push({ p: [x, 7.52, -(RGHD - 0.58)], r: [-1.2, 0, 0], s: [1, 1.27, 1] });
      }
      makeInst(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), greenCap, rafG, gate);

      // 5) 금빛 현판 「해탈문」 — 앞면(서쪽)과 뒷면(동쪽) 양쪽에 달아 어느 쪽에서도 보인다
      const plaqueTex = texPlaque('해탈문');
      const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.42, metalness: 0.45, emissive: 0x2a1a04, emissiveIntensity: 0.42 });
      [1, -1].forEach((front) => {
        const pg = new THREE.Group();
        pg.position.set(0, 6.42, front * 1.16);
        if (front < 0) pg.rotation.y = Math.PI;
        gate.add(pg);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.96, 1.12, 0.1), M.woodRedDark);
        frame.position.z = -0.04; frame.rotation.x = 0.1; frame.castShadow = true; pg.add(frame);
        const plq = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.88, 0.12), plaqueMat);
        plq.position.z = 0.03; plq.rotation.x = 0.1; plq.castShadow = true; pg.add(plq);
        makeInst(UNIT_CYL, M.woodDark, [
          { p: [-1.15, 0.78, 0], s: [0.02, 0.5, 0.02] }, { p: [1.15, 0.78, 0], s: [0.02, 0.5, 0.02] }
        ], pg);
      });
    }
  }

  /* ══════════ 전통 아치 다리 (제1대웅전 마당 ↔ 제2대웅전 섬) ══════════ */
  const bridge = new THREE.Group();
  root.add(bridge);
  {
    const BR = BRIDGE, L = BR.x1 - BR.x0;
    const archY = (x) => bridgeHeightAt(x);
    const slopeAt = (x) => {
      const t = Math.min(1, Math.max(0, (x - BR.x0) / L));
      return (BR.arch * Math.PI / L) * Math.cos(Math.PI * t);
    };
    const woodMatB = new THREE.MeshStandardMaterial({ color: 0x8a4a26, roughness: 0.72 });
    const woodRedB = new THREE.MeshStandardMaterial({ color: 0xa53725, roughness: 0.6, emissive: 0x2a0c06, emissiveIntensity: 0.25 });
    const woodRedD = new THREE.MeshStandardMaterial({ color: 0x7a2418, roughness: 0.68, emissive: 0x200906, emissiveIntensity: 0.2 });
    const stoneB = new THREE.MeshStandardMaterial({ map: texRock, color: 0xcfc6b2, roughness: 0.95 });

    // 1) 양끝 돌 교각 + 바다에서 솟은 돌기둥 2개
    [[BR.x0 - 0.55, 0.06], [BR.x1 + 0.5, 0.06]].forEach(([cx2, top]) => {
      const ab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 3.5), stoneB);
      ab.position.set(cx2, top - 1.2, BR.z); ab.castShadow = true; ab.receiveShadow = true; bridge.add(ab);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 3.7), M.stoneDark);
      cap.position.set(cx2, top + 0.07, BR.z); bridge.add(cap);
    });
    [BR.x0 + L * 0.34, BR.x1 - L * 0.34].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.9, 13.6, 12), stoneB);
      pier.position.set(px, SEA_Y + 6.0, BR.z); bridge.add(pier);
      const pierCap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 2.4), M.stoneDark);
      pierCap.position.set(px, archY(px) - 0.34, BR.z); pierCap.rotation.z = Math.atan(slopeAt(px)); bridge.add(pierCap);
    });

    // 2) 아치 마루 널빤지 (Instanced)
    const planks = [];
    const NP = 34;
    for (let i = 0; i < NP; i++) {
      const x = BR.x0 + (i + 0.5) * L / NP;
      planks.push({ p: [x, archY(x) - 0.045, BR.z], r: [0, 0, Math.atan(slopeAt(x))], s: [L / NP * 0.9, 0.085, BR.outerHalf * 2 - 0.1] });
    }
    makeInst(UNIT_BOX, woodMatB, planks, bridge);

    // 3) 아치 들보 · 난간 손잡이 · 중간 난간 (곡선 Tube)
    const arcPts = (zOff, yOff, radius) => {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const x = BR.x0 + (i / 16) * L;
        pts.push(new THREE.Vector3(x, archY(x) + yOff, BR.z + zOff));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, radius, 7, false);
    };
    [-1, 1].forEach((sd) => {
      const str = new THREE.Mesh(arcPts(sd * 1.12, -0.16, 0.13), woodRedD); str.castShadow = true; bridge.add(str);
      const hand = new THREE.Mesh(arcPts(sd * 1.32, 1.08, 0.075), woodRedB); hand.castShadow = true; bridge.add(hand);
      const midR = new THREE.Mesh(arcPts(sd * 1.32, 0.56, 0.05), woodRedD); bridge.add(midR);
    });

    // 4) 난간 기둥 · 금빛 꼭지 · 단청 판 (Instanced)
    const posts = [], caps = [], panels = [];
    const NPost = 11;
    [-1, 1].forEach((sd) => {
      for (let i = 0; i < NPost; i++) {
        const x = BR.x0 + 0.12 + (i / (NPost - 1)) * (L - 0.24);
        const z = BR.z + sd * 1.32;
        const y = archY(x);
        posts.push({ p: [x, y + 0.52, z], s: [0.15, 1.05, 0.15] });
        caps.push({ p: [x, y + 1.16, z], s: 0.13 });
        if (i < NPost - 1) {
          const xm = x + (L - 0.24) / (NPost - 1) / 2;
          panels.push({ p: [xm, archY(xm) + 0.82, z], r: [0, 0, Math.atan(slopeAt(xm))], s: [(L - 0.24) / (NPost - 1) * 0.7, 0.38, 0.05] });
        }
      }
    });
    makeInst(UNIT_BOX, woodRedB, posts, bridge);
    makeInst(UNIT_SPH, M.gold, caps, bridge);
    makeInst(UNIT_BOX, M.dancheong, panels, bridge);

    // 5) 다리 어귀 기둥 위 석등 4기 — 아래 석등 인스턴스 무리에 함께 넣는다
  }

  /* ══════════ 두 번째 전통 목교 — 제2대웅전 섬 ↔ 산언덕 오르막 아치 다리 (v3.4.0) ══════════ */
  const bridge2 = new THREE.Group();
  root.add(bridge2);
  {
    const BR = BRIDGE2, L = BR.x1 - BR.x0;
    const archY = (x) => bridge2HeightAt(x);
    const slopeAt = (x) => (bridge2HeightAt(Math.min(BR.x1, x + 0.06)) - bridge2HeightAt(Math.max(BR.x0, x - 0.06))) / (Math.min(BR.x1, x + 0.06) - Math.max(BR.x0, x - 0.06) || 0.12);
    const woodMatB = new THREE.MeshStandardMaterial({ color: 0x8a4a26, roughness: 0.72 });
    const woodRedB = new THREE.MeshStandardMaterial({ color: 0xa53725, roughness: 0.6, emissive: 0x2a0c06, emissiveIntensity: 0.25 });
    const woodRedD = new THREE.MeshStandardMaterial({ color: 0x7a2418, roughness: 0.68, emissive: 0x200906, emissiveIntensity: 0.2 });
    const stoneB = new THREE.MeshStandardMaterial({ map: texRock, color: 0xcfc6b2, roughness: 0.95 });

    // 1) 양끝 돌 교각 + 바다에서 솟은 돌기둥 2개
    const endTop = hillHeightAt(BR.x1 + 0.3, BR.z);
    [[BR.x0 - 0.55, 0.06], [BR.x1 + 0.45, endTop + 0.04]].forEach(([cx2, top]) => {
      const ab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.4, 3.5), stoneB);
      ab.position.set(cx2, top - 1.7, BR.z); ab.castShadow = true; ab.receiveShadow = true; bridge2.add(ab);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 3.7), M.stoneDark);
      cap.position.set(cx2, top + 0.07, BR.z); bridge2.add(cap);
    });
    [57.4, 59.9].forEach((px) => {
      const topY = archY(px) - 0.36;
      const botY = SEA_Y - 3.2;
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.95, topY - botY, 12), stoneB);
      pier.position.set(px, (topY + botY) / 2, BR.z); pier.castShadow = true; bridge2.add(pier);
      const pierCap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 2.4), M.stoneDark);
      pierCap.position.set(px, archY(px) - 0.34, BR.z); pierCap.rotation.z = Math.atan(slopeAt(px)); bridge2.add(pierCap);
    });

    // 2) 아치 마루 널빤지 (Instanced)
    const planks = [];
    const NP = 36;
    for (let i = 0; i < NP; i++) {
      const x = BR.x0 + (i + 0.5) * L / NP;
      planks.push({ p: [x, archY(x) - 0.045, BR.z], r: [0, 0, Math.atan(slopeAt(x))], s: [L / NP * 0.9, 0.085, BR.outerHalf * 2 - 0.1] });
    }
    makeInst(UNIT_BOX, woodMatB, planks, bridge2);

    // 3) 아치 들보 · 난간 손잡이 · 중간 난간 (곡선 Tube)
    const arcPts = (zOff, yOff, radius) => {
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const x = BR.x0 + (i / 18) * L;
        pts.push(new THREE.Vector3(x, archY(x) + yOff, BR.z + zOff));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 34, radius, 7, false);
    };
    [-1, 1].forEach((sd) => {
      const str = new THREE.Mesh(arcPts(sd * 1.12, -0.16, 0.13), woodRedD); str.castShadow = true; bridge2.add(str);
      const hand = new THREE.Mesh(arcPts(sd * 1.32, 1.08, 0.075), woodRedB); hand.castShadow = true; bridge2.add(hand);
      const midR = new THREE.Mesh(arcPts(sd * 1.32, 0.56, 0.05), woodRedD); bridge2.add(midR);
    });

    // 4) 난간 기둥 · 금빛 꼭지 · 단청 판 (Instanced)
    const posts = [], caps = [], panels = [];
    const NPost = 12;
    [-1, 1].forEach((sd) => {
      for (let i = 0; i < NPost; i++) {
        const x = BR.x0 + 0.12 + (i / (NPost - 1)) * (L - 0.24);
        const z = BR.z + sd * 1.32;
        const y = archY(x);
        posts.push({ p: [x, y + 0.52, z], s: [0.15, 1.05, 0.15] });
        caps.push({ p: [x, y + 1.16, z], s: 0.13 });
        if (i < NPost - 1) {
          const xm = x + (L - 0.24) / (NPost - 1) / 2;
          panels.push({ p: [xm, archY(xm) + 0.82, z], r: [0, 0, Math.atan(slopeAt(xm))], s: [(L - 0.24) / (NPost - 1) * 0.7, 0.38, 0.05] });
        }
      }
    });
    makeInst(UNIT_BOX, woodRedB, posts, bridge2);
    makeInst(UNIT_SPH, M.gold, caps, bridge2);
    makeInst(UNIT_BOX, M.dancheong, panels, bridge2);
  }

  /* ══════════ 세 번째 전통 아치 목교 — 산언덕 남쪽 가장자리 ↔ 12지신 동상 광장 (v3.4.3) ══════════ */
  const bridge3 = new THREE.Group();
  bridge3.name = 'bridge3';
  root.add(bridge3);
  {
    const BR = BRIDGE3, L = BR.z1 - BR.z0;
    const archY = (z) => bridge3HeightAt(z);
    const slopeAt = (z) => (bridge3HeightAt(Math.min(BR.z1, z + 0.06)) - bridge3HeightAt(Math.max(BR.z0, z - 0.06))) / (Math.min(BR.z1, z + 0.06) - Math.max(BR.z0, z - 0.06) || 0.12);
    const woodMatB = new THREE.MeshStandardMaterial({ color: 0x8a4a26, roughness: 0.72 });
    const woodRedB = new THREE.MeshStandardMaterial({ color: 0xa53725, roughness: 0.6, emissive: 0x2a0c06, emissiveIntensity: 0.25 });
    const woodRedD = new THREE.MeshStandardMaterial({ color: 0x7a2418, roughness: 0.68, emissive: 0x200906, emissiveIntensity: 0.2 });
    const stoneB = new THREE.MeshStandardMaterial({ map: texRock, color: 0xcfc6b2, roughness: 0.95 });

    // 1) 양끝 돌 교각 + 바다에서 솟은 돌기둥 3개 (v3.4.4: 넓힌 마루 폭에 맞춤)
    [[BR.z0 - 0.45, HILL.H - 0.02], [BR.z1 + 0.4, ZODIAC.y - 0.02]].forEach(([cz2, top]) => {
      const ab = new THREE.Mesh(new THREE.BoxGeometry(4.3, 3.4, 1.5), stoneB);
      ab.position.set(BR.x, top - 1.7, cz2); ab.castShadow = true; ab.receiveShadow = true; bridge3.add(ab);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.14, 1.7), M.stoneDark);
      cap.position.set(BR.x, top + 0.07, cz2); bridge3.add(cap);
    });
    [BR.z0 + L * 0.3, BR.z0 + L * 0.5, BR.z1 - L * 0.3].forEach((pz) => {
      const topY = archY(pz) - 0.36;
      const botY = SEA_Y - 3.4;
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.95, topY - botY, 12), stoneB);
      pier.position.set(BR.x, (topY + botY) / 2, pz); pier.castShadow = true; bridge3.add(pier);
      const pierCap = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 1.5), M.stoneDark);
      pierCap.position.set(BR.x, archY(pz) - 0.34, pz); pierCap.rotation.x = -Math.atan(slopeAt(pz)); bridge3.add(pierCap);
    });

    // 2) 아치 마루 널빤지 (Instanced) — 다리 축은 z
    const planks = [];
    const NP = 40;
    for (let i = 0; i < NP; i++) {
      const z = BR.z0 + (i + 0.5) * L / NP;
      planks.push({ p: [BR.x, archY(z) - 0.045, z], r: [-Math.atan(slopeAt(z)), 0, 0], s: [BR.outerHalf * 2 - 0.1, 0.085, L / NP * 0.9] });
    }
    makeInst(UNIT_BOX, woodMatB, planks, bridge3);

    // 3) 아치 들보 · 난간 손잡이 · 중간 난간 (곡선 Tube)
    const arcPts = (xOff, yOff, radius) => {
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const z = BR.z0 + (i / 18) * L;
        pts.push(new THREE.Vector3(BR.x + xOff, archY(z) + yOff, z));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 34, radius, 7, false);
    };
    [-1, 1].forEach((sd) => {
      const str = new THREE.Mesh(arcPts(sd * (BR.outerHalf - 0.43), -0.16, 0.13), woodRedD); str.castShadow = true; bridge3.add(str);
      const hand = new THREE.Mesh(arcPts(sd * (BR.outerHalf - 0.18), 1.08, 0.075), woodRedB); hand.castShadow = true; bridge3.add(hand);
      const midR = new THREE.Mesh(arcPts(sd * (BR.outerHalf - 0.18), 0.56, 0.05), woodRedD); bridge3.add(midR);
    });

    // 4) 난간 기둥 · 금빛 꼭지 · 단청 판 (Instanced)
    const posts = [], caps = [], panels = [];
    const NPost = 12;
    [-1, 1].forEach((sd) => {
      for (let i = 0; i < NPost; i++) {
        const z = BR.z0 + 0.12 + (i / (NPost - 1)) * (L - 0.24);
        const x = BR.x + sd * (BR.outerHalf - 0.18);
        const y = archY(z);
        posts.push({ p: [x, y + 0.52, z], s: [0.15, 1.05, 0.15] });
        caps.push({ p: [x, y + 1.16, z], s: 0.13 });
        if (i < NPost - 1) {
          const zm = z + (L - 0.24) / (NPost - 1) / 2;
          panels.push({ p: [x, archY(zm) + 0.82, zm], r: [-Math.atan(slopeAt(zm)), 0, 0], s: [0.05, 0.38, (L - 0.24) / (NPost - 1) * 0.7] });
        }
      }
    });
    makeInst(UNIT_BOX, woodRedB, posts, bridge3);
    makeInst(UNIT_SPH, M.gold, caps, bridge3);
    makeInst(UNIT_BOX, M.dancheong, panels, bridge3);
  }

  /* ══════════ 12지신 동상 광장 (v3.4.3) — 산언덕 남쪽 바다 위 해상 석조 테라스 ══════════
     해동용궁사 12지신상 분위기: 화강암 석조 기단 위 십이지신 석상 12기 · 황토색 벽·붉은 기둥·
     청록 단청 띠·검은 기와 담장 · 한자·한글 띠 명패 · 중앙 태극/방위석 제단 · 담장 너머 소나무. */
  const zodiacPlaza = new THREE.Group();
  zodiacPlaza.name = 'zodiacPlaza';
  root.add(zodiacPlaza);
  {
    const Z = ZODIAC, Y = Z.y;
    const YTX = Y + 0.02;
    // v3.14.3 — 12지신 광장 야간 무드등 · 중앙 제단 조명용 재질 참조 (야간 경관조명 구역에서 사용)
    const zodiacMood = { mats: {}, plaqueMats: [], altarTopMat: null, platY: Y + 0.56 };
    zodiacPlaza.userData.mood = zodiacMood;

    // 1) 해상 석조 테라스 본체 (타원 기둥 — 바다 밑에서 광장 바닥까지)
    const terMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), color: 0xd7cdb6, roughness: 0.95 });
    terMat.map.wrapS = terMat.map.wrapT = THREE.RepeatWrapping; terMat.map.repeat.set(18, 24); terMat.map.needsUpdate = true;
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.03, 26, 72), terMat);
    terrace.scale.set(Z.rx, 1, Z.rz);
    terrace.position.set(Z.cx, Y - 13.0, Z.cz);
    terrace.castShadow = true; terrace.receiveShadow = true; zodiacPlaza.add(terrace);
    // 테두리 띠 (위·아래 굵은 석조 띠) — v3.11.0: 윗 띠 꼭대기를 바닥보다 6cm 높은 돌턱으로 올려 테라스 윗면과의 겹침(Z-fighting) 제거
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xb9ae95, roughness: 0.95 });
    // v3.16.0 — 테두리 윗 띠를 속 빈 고리(annulus)로 바꾼다. 예전에는 속이 꽉 찬 원기둥(윗면 = Y+0.06 덮개)이라
    //   광장 바닥(Y+0.02)보다 4cm 높은 무지개 윗면이 전체를 덮어, 바닥 석판 문양·동심원·12지신 밤 무드등
    //   (바닥 고리·빛 웅덩이·제단 지중등 렌즈·빛 원뿔 시작점)이 모두 가려지는 원인이었다.
    //   옆면은 열린 원통(openEnded), 윗면은 가장자리 고리 띠만 남긴다.
    const trimTop = new THREE.Mesh(new THREE.CylinderGeometry(1.012, 1.012, 0.34, 72, 1, true), trimMat);
    trimTop.scale.set(Z.rx, 1, Z.rz); trimTop.position.set(Z.cx, Y + 0.06 - 0.17, Z.cz); zodiacPlaza.add(trimTop);
    const trimLip = new THREE.Mesh(new THREE.RingGeometry(0.978, 1.012, 72), trimMat);
    trimLip.rotation.x = -Math.PI / 2; trimLip.scale.set(Z.rx, Z.rz, 1); trimLip.position.set(Z.cx, Y + 0.06, Z.cz);
    trimLip.receiveShadow = true; zodiacPlaza.add(trimLip);
    const trimMid = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.036, 0.3, 72), trimMat);
    trimMid.scale.set(Z.rx, 1, Z.rz); trimMid.position.set(Z.cx, SEA_Y + 1.6, Z.cz); zodiacPlaza.add(trimMid);

    // 2) 광장 바닥 포장(타원 석판)
    const texFloorZ = texStone.clone(); texFloorZ.needsUpdate = true;
    texFloorZ.wrapS = texFloorZ.wrapT = THREE.RepeatWrapping; texFloorZ.repeat.set(12, 11);
    const floorZMat = new THREE.MeshStandardMaterial({ map: texFloorZ, color: 0xece2ca, roughness: 0.95 });
    zodiacMood.mats.floor = floorZMat;
    const floorZ = new THREE.Mesh(new THREE.CircleGeometry(1, 72), floorZMat);
    floorZ.rotation.x = -Math.PI / 2; floorZ.scale.set(Z.rx - 0.32, Z.rz - 0.32, 1); floorZ.position.set(Z.cx, YTX, Z.cz);
    floorZ.receiveShadow = true; zodiacPlaza.add(floorZ);
    // 바닥 동심원 장식 띠 (중앙 제단 둘레 · v3.9.0 넓어진 광장에 맞춰 조정 · v3.11.0: polygonOffset 으로 바닥과의 깜빡임 방지)
    [3.4, 7.4, 12.2].forEach((rr, i) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(rr - 0.06, rr + 0.06, 72), new THREE.MeshStandardMaterial({ color: i === 0 ? 0xc9a75e : 0xb3a88f, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(Z.cx, YTX + 0.008, Z.cz); ring.receiveShadow = true; zodiacPlaza.add(ring);
    });

    // 3) 광장 테두리 돌난간 (북쪽 다리 어귀는 비워 둔다)
    {
      const a = Z.rx - 0.18, b = Z.rz - 0.18, NSEG = 112;
      const posts = [], caps = [], topRail = [], midRail = [];
      const pts = [];
      for (let i = 0; i <= NSEG; i++) {
        const th = (i / NSEG) * Math.PI * 2;
        pts.push([Z.cx + Math.cos(th) * a, Z.cz + Math.sin(th) * b]);
      }
      for (let i = 0; i < NSEG; i++) {
        const thMid = ((i + 0.5) / NSEG) * Math.PI * 2;
        const mx = Z.cx + Math.cos(thMid) * a, mz = Z.cz + Math.sin(thMid) * b;
        // 북쪽 다리 어귀( |x−91| < outerHalf+0.25 & z < cz )는 개구부 (v3.4.4: 넓힌 다리 폭에 맞춤)
        if (mz < Z.cz && Math.abs(mx - BRIDGE3.x) < BRIDGE3.outerHalf + 0.25) continue;
        // 남쪽 반원은 황토·기와 담장이 광장 경계를 지킨다 (v3.4.3 — 그 구간 돌난간은 두지 않는다)
        if (thMid >= Z.thEnd - 0.12 && thMid <= Z.thStart + 0.12) continue;
        const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
        const dx = x2 - x1, dz = z2 - z1, L2 = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx);
        const cmx = (x1 + x2) / 2, cmz = (z1 + z2) / 2;
        topRail.push({ p: [cmx, Y + 0.84, cmz], r: [0, ang, 0], s: [L2 + 0.04, 0.13, 0.2] });
        midRail.push({ p: [cmx, Y + 0.46, cmz], r: [0, ang, 0], s: [L2 + 0.02, 0.1, 0.12] });
        if (i % 2 === 0) {
          posts.push({ p: [x1, Y + 0.47, z1], s: [0.22, 0.96, 0.22] });
          caps.push({ p: [x1, Y + 1.0, z1], s: [0.3, 0.1, 0.3] });
        }
      }
      // 다리 어귀 양끝 기둥
      [-1, 1].forEach((sx) => {
        posts.push({ p: [BRIDGE3.x + sx * (BRIDGE3.outerHalf + 0.2), Y + 0.58, Z.cz - (Z.rz - 0.18)], s: [0.34, 1.2, 0.34] });
        caps.push({ p: [BRIDGE3.x + sx * (BRIDGE3.outerHalf + 0.2), Y + 1.24, Z.cz - (Z.rz - 0.18)], s: [0.44, 0.12, 0.44] });
      });
      makeInst(UNIT_BOX, M.stonePlain, posts, zodiacPlaza);
      makeInst(UNIT_BOX, M.stoneDark, caps, zodiacPlaza);
      makeInst(UNIT_BOX, M.stonePlain, topRail, zodiacPlaza);
      makeInst(UNIT_BOX, M.stoneDark, midRail, zodiacPlaza);
    }

    // 4) 12지신 기단 — 남쪽 반원을 따라 길게 이어지는 2단 석조 단상
    const stepMatZ = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xdcd4c0 });
    stepMatZ.map.wrapS = stepMatZ.map.wrapT = THREE.RepeatWrapping; stepMatZ.map.repeat.set(16, 1); stepMatZ.map.needsUpdate = true;
    const stepMatZ2 = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xc9c0a9 });
    stepMatZ2.map.wrapS = stepMatZ2.map.wrapT = THREE.RepeatWrapping; stepMatZ2.map.repeat.set(16, 1); stepMatZ2.map.needsUpdate = true;
    zodiacMood.mats.platform = stepMatZ; zodiacMood.mats.platformLow = stepMatZ2;
    const platA = [], platB = [], platCap = [];
    const thA = Z.thEnd - 0.12, thB = Z.thStart + 0.12, NSEG2 = 46;
    for (let i = 0; i < NSEG2; i++) {
      const th = thA + (thB - thA) * ((i + 0.5) / NSEG2);
      const segLen = (thB - thA) / NSEG2 * Z.rMid + 0.06;
      const px = Z.cx + Math.cos(th) * Z.rMid, pz = Z.cz + Math.sin(th) * Z.rMid;
      platA.push({ p: [px, Y + 0.15, pz], r: [0, th + Math.PI / 2, 0], s: [segLen, 0.3, 2.02] });          // 아랫단 (0 ~ 0.30)
      platB.push({ p: [px, Y + 0.4, pz], r: [0, th + Math.PI / 2, 0], s: [segLen, 0.24, 1.86] });            // 윗단 (0.28 ~ 0.52)
      platCap.push({ p: [px, Y + 0.535, pz], r: [0, th + Math.PI / 2, 0], s: [segLen + 0.02, 0.05, 1.94] }); // 갑석
    }
    makeInst(UNIT_BOX, stepMatZ2, platA, zodiacPlaza);
    makeInst(UNIT_BOX, stepMatZ, platB, zodiacPlaza);
    makeInst(UNIT_BOX, M.stoneDark, platCap, zodiacPlaza);
    const PLAT_Y = Y + 0.56;   // 기단 윗면 높이

    // 5) 황토 담장 · 붉은 기둥 · 청록 단청 띠 · 검은 기와 담장 (남쪽 반원)
    {
      const RW = Z.rWall, WH = 2.34;
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xe4c78c, roughness: 0.96 });
      const wallMatLow = new THREE.MeshStandardMaterial({ color: 0xc9ab74, roughness: 0.97 });
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x2f7f6c, roughness: 0.7 });
      const roofMat = new THREE.MeshStandardMaterial({ map: texRoof.clone(), roughness: 0.86, metalness: 0.06 });
      roofMat.map.wrapS = roofMat.map.wrapT = THREE.RepeatWrapping; roofMat.map.repeat.set(15, 1); roofMat.map.needsUpdate = true;
      const eaveMat = new THREE.MeshStandardMaterial({ color: 0x3a444c, roughness: 0.8 });
      const pillarMat = M.woodRed, pillarCapMat = new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 });
      const wA = Z.thEnd - 0.14, wB = Z.thStart + 0.14, NW = 40;
      const wallItems = [], wallLow = [], bandItems = [], roofItems = [], eaveItems = [];
      for (let i = 0; i < NW; i++) {
        const th = wA + (wB - wA) * ((i + 0.5) / NW);
        const segLen = (wB - wA) / NW * RW + 0.08;
        const px = Z.cx + Math.cos(th) * RW, pz = Z.cz + Math.sin(th) * RW;
        const ry = th + Math.PI / 2;
        wallItems.push({ p: [px, Y + 0.26 + WH / 2, pz], r: [0, ry, 0], s: [segLen, WH, 0.3] });             // 황토 벽 (아랫돌 안에 2cm 묻어 틈·겹침 제거)
        wallLow.push({ p: [px, Y + 0.14, pz], r: [0, ry, 0], s: [segLen, 0.28, 0.42] });                       // 벽 아랫돌
        bandItems.push({ p: [px, Y + 0.35 + WH - 0.16, pz], r: [0, ry, 0], s: [segLen + 0.02, 0.34, 0.36] }); // 청록 단청 띠
        // 검은 기와 담장 지붕 (앞뒤로 경사진 두 겹 + 용마루) — v3.11.0: 두 패널이 맞닿게 하고 처마와 5mm만 겹쳐 Z-fighting 제거
        roofItems.push({ p: [Z.cx + Math.cos(th) * (RW - 0.20), Y + 0.35 + WH + 0.165, Z.cz + Math.sin(th) * (RW - 0.20)], r: [0, ry, 0], s: [segLen + 0.06, 0.1, 0.40] });
        roofItems.push({ p: [Z.cx + Math.cos(th) * (RW + 0.22), Y + 0.35 + WH + 0.165, Z.cz + Math.sin(th) * (RW + 0.22)], r: [0, ry, 0], s: [segLen + 0.06, 0.1, 0.44] });
        eaveItems.push({ p: [px, Y + 0.35 + WH + 0.05, pz], r: [0, ry, 0], s: [segLen + 0.04, 0.14, 1.04] });   // 처마 띠
      }
      makeInst(UNIT_BOX, wallMat, wallItems, zodiacPlaza);
      makeInst(UNIT_BOX, wallMatLow, wallLow, zodiacPlaza);
      makeInst(UNIT_BOX, bandMat, bandItems, zodiacPlaza);
      makeInst(UNIT_BOX, roofMat, roofItems, zodiacPlaza);
      makeInst(UNIT_BOX, eaveMat, eaveItems, zodiacPlaza);
      zodiacMood.mats.wall = wallMat; zodiacMood.mats.wallLow = wallMatLow; zodiacMood.mats.band = bandMat;
      zodiacMood.mats.roof = roofMat; zodiacMood.mats.eave = eaveMat;
      // 용마루 (담장 지붕 꼭대기 — 둥근 검은 기와 줄)
      {
        const pts = [];
        for (let i = 0; i <= 30; i++) {
          const th = wA + (wB - wA) * (i / 30);
          pts.push(new THREE.Vector3(Z.cx + Math.cos(th) * RW, Y + 0.35 + WH + 0.26, Z.cz + Math.sin(th) * RW));
        }
        const ridge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 46, 0.11, 6, false), eaveMat);
        ridge.castShadow = true; zodiacPlaza.add(ridge);
      }
      // 붉은 기둥 — 석상 사이마다 12기 + 양 끝 2기
      const pillars = [], pCaps = [], pBases = [];
      const pillarAt = (th) => {
        const px = Z.cx + Math.cos(th) * (RW - 0.2), pz = Z.cz + Math.sin(th) * (RW - 0.2);
        pillars.push({ p: [px, Y + 1.68, pz], s: [0.5, 2.7, 0.5] });
        pCaps.push({ p: [px, Y + 3.02, pz], s: [0.6, 0.24, 0.6] });
        pBases.push({ p: [px, Y + 0.16, pz], s: [0.66, 0.32, 0.66] });
      };
      pillarAt(wA + 0.05);
      pillarAt(wB - 0.05);
      for (let i = 0; i < ZODIAC_STATUES.length - 1; i++) {
        const thm = (ZODIAC_STATUES[i].th + ZODIAC_STATUES[i + 1].th) / 2;
        pillarAt(thm);
      }
      makeInst(UNIT_CYL28, pillarMat, pillars.map((it) => ({ p: it.p, s: [it.s[0] * 0.5, it.s[1], it.s[0] * 0.5] })), zodiacPlaza);
      makeInst(UNIT_BOX, pillarCapMat, pCaps, zodiacPlaza);
      makeInst(UNIT_BOX, M.stoneDark, pBases, zodiacPlaza);
    }

    // 6) 12지신 화강암 석상 12기 — 공용 지오메트리 인스턴싱 (드로우콜 최소화)
    {
      const texGranite = canvasTex(128, 128, (g) => {
        g.fillStyle = '#cfc8ba'; g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 1500; i++) {
          const v = Math.random();
          g.fillStyle = v > 0.55 ? 'rgba(90,84,72,0.35)' : 'rgba(255,252,244,0.4)';
          g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2);
        }
      });
      const granMat = new THREE.MeshStandardMaterial({ map: texGranite, color: 0xdcd6c8, roughness: 0.96 });
      const granDark = new THREE.MeshStandardMaterial({ color: 0x8f897b, roughness: 0.95 });
      zodiacMood.mats.granite = granMat; zodiacMood.mats.graniteDark = granDark;
      const GEOS = {
        box: UNIT_BOX, sph: new THREE.SphereGeometry(1, 12, 9), cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
        cone: new THREE.ConeGeometry(1, 1, 8), torus: new THREE.TorusGeometry(1, 0.26, 8, 16),
        robe: new THREE.CylinderGeometry(0.62, 1, 1, 14)
      };
      const buckets = new Map();
      const _lm = new THREE.Matrix4(), _lq = new THREE.Quaternion(), _le = new THREE.Euler(), _lp = new THREE.Vector3(), _ls = new THREE.Vector3();
      const addPart = (baseM, geoKey, matKey, p, s, r) => {
        const key = geoKey + '|' + matKey;
        let bk = buckets.get(key);
        if (!bk) { bk = { geo: GEOS[geoKey], mat: matKey === 'd' ? granDark : granMat, mats: [] }; buckets.set(key, bk); }
        _le.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0); _lq.setFromEuler(_le);
        _lp.set(p[0], p[1], p[2]);
        if (typeof s === 'number') _ls.set(s, s, s); else _ls.set(s[0], s[1], s[2]);
        _lm.compose(_lp, _lq, _ls);
        bk.mats.push(new THREE.Matrix4().multiplyMatrices(baseM, _lm));
      };
      const HALF = Math.PI / 2;
      // 공통 몸체 (도포를 입은 사람 모습 · 합장한 손) — 원점 = 받침 돌 위, 정면 +z
      const COMMON = [
        ['box', 'd', [0, 0.17, 0], [0.92, 0.34, 0.92]],
        ['box', 'l', [0, 0.36, 0], [0.8, 0.06, 0.8]],
        ['robe', 'l', [0, 0.92, 0], [0.42, 1.05, 0.42]],
        ['sph', 'l', [0, 1.5, 0], [0.37, 0.33, 0.3]],
        ['sph', 'l', [-0.3, 1.57, 0], [0.16, 0.15, 0.15]],
        ['sph', 'l', [0.3, 1.57, 0], [0.16, 0.15, 0.15]],
        ['cyl', 'l', [-0.37, 1.33, 0.07], [0.1, 0.52, 0.1], [0.3, 0, 0.34]],
        ['cyl', 'l', [0.37, 1.33, 0.07], [0.1, 0.52, 0.1], [0.3, 0, -0.34]],
        ['sph', 'l', [-0.22, 1.1, 0.22], [0.08, 0.085, 0.085]],
        ['sph', 'l', [0.22, 1.1, 0.22], [0.08, 0.085, 0.085]],
        ['box', 'd', [0, 1.4, 0.27], [0.5, 0.06, 0.07]],
        ['cyl', 'l', [0, 1.86, 0], [0.13, 0.16, 0.13]],
        ['sph', 'l', [0, 2.14, 0], [0.28, 0.3, 0.27]]
      ];
      // 띠별 동물 머리 특징 (원점 = 머리 중심 2.14 기준)
      const FEAT = {
        rat: [
          ['sph', 'l', [-0.25, 2.38, 0.0], [0.17, 0.19, 0.06], [0, 0, 0.25]], ['sph', 'l', [0.25, 2.38, 0.0], [0.17, 0.19, 0.06], [0, 0, -0.25]],
          ['sph', 'd', [-0.25, 2.38, 0.04], [0.1, 0.12, 0.03], [0, 0, 0.25]], ['sph', 'd', [0.25, 2.38, 0.04], [0.1, 0.12, 0.03], [0, 0, -0.25]],
          ['cone', 'l', [0, 2.05, 0.36], [0.15, 0.34, 0.15], [HALF, 0, 0]], ['sph', 'd', [0, 2.05, 0.54], [0.05, 0.045, 0.05]],
          ['cyl', 'd', [-0.2, 2.03, 0.42], [0.012, 0.34, 0.012], [0, 0, 1.15]], ['cyl', 'd', [0.2, 2.03, 0.42], [0.012, 0.34, 0.012], [0, 0, -1.15]],
          ['cyl', 'd', [-0.2, 1.98, 0.44], [0.012, 0.3, 0.012], [0.25, 0, 1.05]], ['cyl', 'd', [0.2, 1.98, 0.44], [0.012, 0.3, 0.012], [0.25, 0, -1.05]],
          ['box', 'l', [0, 1.96, 0.45], [0.07, 0.09, 0.04]]
        ],
        ox: [
          ['cone', 'l', [-0.24, 2.42, 0.02], [0.075, 0.4, 0.075], [0, 0, 0.75]], ['cone', 'l', [0.24, 2.42, 0.02], [0.075, 0.4, 0.075], [0, 0, -0.75]],
          ['cone', 'l', [-0.4, 2.56, 0.02], [0.05, 0.24, 0.05], [0, 0, 0.4]], ['cone', 'l', [0.4, 2.56, 0.02], [0.05, 0.24, 0.05], [0, 0, -0.4]],
          ['sph', 'l', [-0.34, 2.2, 0.0], [0.13, 0.06, 0.09]], ['sph', 'l', [0.34, 2.2, 0.0], [0.13, 0.06, 0.09]],
          ['sph', 'l', [0, 2.0, 0.3], [0.24, 0.19, 0.19]], ['sph', 'd', [-0.08, 2.02, 0.46], [0.035, 0.03, 0.03]], ['sph', 'd', [0.08, 2.02, 0.46], [0.035, 0.03, 0.03]],
          ['torus', 'd', [0, 1.93, 0.45], [0.08, 0.08, 0.08]], ['sph', 'l', [0, 1.62, -0.06], [0.44, 0.28, 0.33]]
        ],
        tiger: [
          ['sph', 'l', [-0.22, 2.4, 0.0], [0.11, 0.11, 0.06]], ['sph', 'l', [0.22, 2.4, 0.0], [0.11, 0.11, 0.06]],
          ['sph', 'd', [-0.22, 2.4, 0.03], [0.06, 0.06, 0.03]], ['sph', 'd', [0.22, 2.4, 0.03], [0.06, 0.06, 0.03]],
          ['sph', 'l', [0, 2.02, 0.24], [0.22, 0.16, 0.17]], ['sph', 'd', [0, 2.08, 0.38], [0.06, 0.045, 0.04]],
          ['cone', 'd', [-0.09, 1.9, 0.34], [0.03, 0.11, 0.03], [Math.PI, 0, 0]], ['cone', 'd', [0.09, 1.9, 0.34], [0.03, 0.11, 0.03], [Math.PI, 0, 0]],
          ['box', 'd', [0, 2.4, 0.14], [0.3, 0.045, 0.07], [-0.5, 0, 0]], ['box', 'd', [-0.24, 2.26, 0.14], [0.13, 0.04, 0.06], [0, 0, 0.6]], ['box', 'd', [0.24, 2.26, 0.14], [0.13, 0.04, 0.06], [0, 0, -0.6]],
          ['box', 'd', [-0.26, 2.14, 0.12], [0.11, 0.035, 0.06], [0, 0, 0.38]], ['box', 'd', [0.26, 2.14, 0.12], [0.11, 0.035, 0.06], [0, 0, -0.38]]
        ],
        rabbit: [
          ['sph', 'l', [-0.12, 2.72, -0.02], [0.085, 0.42, 0.06], [0, 0, 0.12]], ['sph', 'l', [0.12, 2.72, -0.02], [0.085, 0.42, 0.06], [0, 0, -0.12]],
          ['sph', 'd', [-0.12, 2.7, 0.03], [0.045, 0.3, 0.025], [0, 0, 0.12]], ['sph', 'd', [0.12, 2.7, 0.03], [0.045, 0.3, 0.025], [0, 0, -0.12]],
          ['sph', 'l', [0, 2.0, 0.24], [0.15, 0.11, 0.11]], ['sph', 'd', [0, 2.05, 0.34], [0.04, 0.035, 0.03]],
          ['box', 'l', [0, 1.94, 0.32], [0.06, 0.08, 0.03]],
          ['cyl', 'd', [-0.16, 2.0, 0.32], [0.011, 0.26, 0.011], [0, 0, 1.2]], ['cyl', 'd', [0.16, 2.0, 0.32], [0.011, 0.26, 0.011], [0, 0, -1.2]]
        ],
        dragon: [
          ['cyl', 'l', [-0.15, 2.5, -0.02], [0.045, 0.42, 0.045], [-0.2, 0, 0.28]], ['cyl', 'l', [0.15, 2.5, -0.02], [0.045, 0.42, 0.045], [-0.2, 0, -0.28]],
          ['cone', 'l', [-0.27, 2.64, -0.02], [0.035, 0.24, 0.035], [0, 0, 0.9]], ['cone', 'l', [0.27, 2.64, -0.02], [0.035, 0.24, 0.035], [0, 0, -0.9]],
          ['sph', 'l', [0, 2.06, 0.32], [0.17, 0.13, 0.26]], ['sph', 'd', [-0.06, 2.1, 0.55], [0.03, 0.025, 0.03]], ['sph', 'd', [0.06, 2.1, 0.55], [0.03, 0.025, 0.03]],
          ['cyl', 'd', [-0.16, 2.02, 0.4], [0.018, 0.55, 0.018], [0.4, 0, 1.0]], ['cyl', 'd', [0.16, 2.02, 0.4], [0.018, 0.55, 0.018], [0.4, 0, -1.0]],
          ['cone', 'l', [0, 2.5, -0.12], [0.05, 0.2, 0.05], [-0.7, 0, 0]], ['cone', 'l', [0, 2.4, -0.26], [0.05, 0.22, 0.05], [-1.2, 0, 0]],
          ['cone', 'l', [0, 1.9, 0.28], [0.06, 0.16, 0.06], [Math.PI, 0, 0]],
          ['box', 'd', [-0.13, 2.3, 0.22], [0.13, 0.045, 0.05], [0, 0, 0.25]], ['box', 'd', [0.13, 2.3, 0.22], [0.13, 0.045, 0.05], [0, 0, -0.25]]
        ],
        snake: [
          ['sph', 'l', [0, 2.16, 0.1], [0.26, 0.17, 0.3]], ['sph', 'l', [0, 2.16, -0.14], [0.36, 0.3, 0.12]],
          ['sph', 'd', [-0.14, 2.22, 0.24], [0.04, 0.045, 0.03]], ['sph', 'd', [0.14, 2.22, 0.24], [0.04, 0.045, 0.03]],
          ['box', 'd', [0, 2.03, 0.42], [0.02, 0.03, 0.3]], ['box', 'd', [-0.035, 2.03, 0.6], [0.02, 0.02, 0.12], [0, 0.45, 0]], ['box', 'd', [0.035, 2.03, 0.6], [0.02, 0.02, 0.12], [0, -0.45, 0]]
        ],
        horse: [
          ['cone', 'l', [-0.12, 2.5, 0.0], [0.05, 0.2, 0.05], [0, 0, 0.12]], ['cone', 'l', [0.12, 2.5, 0.0], [0.05, 0.2, 0.05], [0, 0, -0.12]],
          ['sph', 'l', [0, 2.0, 0.3], [0.16, 0.17, 0.26]], ['sph', 'd', [-0.06, 1.98, 0.5], [0.035, 0.03, 0.03]], ['sph', 'd', [0.06, 1.98, 0.5], [0.035, 0.03, 0.03]],
          ['box', 'd', [0, 2.44, -0.06], [0.06, 0.16, 0.26], [-0.35, 0, 0]], ['box', 'd', [0, 2.3, -0.24], [0.06, 0.2, 0.14], [-0.9, 0, 0]], ['box', 'd', [0, 2.12, -0.32], [0.06, 0.24, 0.1], [-1.2, 0, 0]]
        ],
        sheep: [
          ['torus', 'l', [-0.24, 2.3, 0.05], [0.15, 0.15, 0.15], [0, 1.25, 0.4]], ['torus', 'l', [0.24, 2.3, 0.05], [0.15, 0.15, 0.15], [0, -1.25, -0.4]],
          ['sph', 'l', [-0.34, 2.14, 0.02], [0.14, 0.05, 0.07]], ['sph', 'l', [0.34, 2.14, 0.02], [0.14, 0.05, 0.07]],
          ['sph', 'l', [0, 2.02, 0.24], [0.16, 0.13, 0.13]], ['sph', 'l', [0, 2.42, 0.0], [0.17, 0.12, 0.16]],
          ['sph', 'l', [-0.15, 2.36, -0.04], [0.13, 0.1, 0.12]], ['sph', 'l', [0.15, 2.36, -0.04], [0.13, 0.1, 0.12]],
          ['cone', 'l', [0, 1.9, 0.22], [0.06, 0.18, 0.06], [Math.PI, 0, 0]]
        ],
        monkey: [
          ['sph', 'l', [-0.3, 2.16, 0.0], [0.11, 0.13, 0.05]], ['sph', 'l', [0.3, 2.16, 0.0], [0.11, 0.13, 0.05]],
          ['sph', 'd', [-0.3, 2.16, 0.03], [0.06, 0.08, 0.03]], ['sph', 'd', [0.3, 2.16, 0.03], [0.06, 0.08, 0.03]],
          ['sph', 'l', [0, 2.02, 0.24], [0.19, 0.14, 0.14]], ['box', 'd', [0, 2.26, 0.22], [0.3, 0.05, 0.07]], ['sph', 'd', [0, 2.08, 0.36], [0.035, 0.03, 0.025]]
        ],
        rooster: [
          ['cone', 'l', [0, 2.1, 0.36], [0.09, 0.24, 0.09], [HALF, 0, 0]],
          ['sph', 'l', [0, 2.48, 0.02], [0.06, 0.13, 0.09]], ['sph', 'l', [-0.1, 2.44, 0.0], [0.05, 0.1, 0.07]], ['sph', 'l', [0.1, 2.44, 0.0], [0.05, 0.1, 0.07]], ['sph', 'l', [0, 2.42, -0.12], [0.05, 0.1, 0.07]],
          ['sph', 'd', [0, 1.96, 0.3], [0.05, 0.08, 0.05]]
        ],
        dog: [
          ['sph', 'l', [-0.3, 2.12, 0.02], [0.08, 0.2, 0.1], [0, 0, 0.45]], ['sph', 'l', [0.3, 2.12, 0.02], [0.08, 0.2, 0.1], [0, 0, -0.45]],
          ['sph', 'l', [0, 2.02, 0.3], [0.16, 0.14, 0.2]], ['sph', 'd', [0, 2.06, 0.48], [0.055, 0.045, 0.04]]
        ],
        pig: [
          ['sph', 'l', [0, 2.04, 0.34], [0.17, 0.14, 0.11]], ['sph', 'd', [-0.055, 2.04, 0.44], [0.035, 0.045, 0.02]], ['sph', 'd', [0.055, 2.04, 0.44], [0.035, 0.045, 0.02]],
          ['sph', 'l', [-0.24, 2.4, 0.02], [0.13, 0.11, 0.05], [0, 0, 0.35]], ['sph', 'l', [0.24, 2.4, 0.02], [0.13, 0.11, 0.05], [0, 0, -0.35]],
          ['cone', 'l', [-0.11, 1.94, 0.34], [0.025, 0.1, 0.025], [0.3, 0, -0.2]], ['cone', 'l', [0.11, 1.94, 0.34], [0.025, 0.1, 0.025], [0.3, 0, 0.2]]
        ]
      };
      const EYES = [
        ['sph', 'd', [-0.11, 2.22, 0.225], [0.042, 0.05, 0.03]], ['sph', 'd', [0.11, 2.22, 0.225], [0.042, 0.05, 0.03]]
      ];
      const NO_EYES = { snake: 1, dragon: 1 };
      const statueHitMat2 = lanternHitMat;
      ZODIAC_STATUES.forEach((st) => {
        const baseM = new THREE.Matrix4().compose(new THREE.Vector3(st.x, PLAT_Y, st.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, st.rotY, 0)), new THREE.Vector3(1, 1, 1));
        COMMON.forEach(([g, m, p, s, r]) => addPart(baseM, g, m, p, s, r));
        (FEAT[st.key] || []).forEach(([g, m, p, s, r]) => addPart(baseM, g, m, p, s, r));
        if (!NO_EYES[st.key]) EYES.forEach(([g, m, p, s, r]) => addPart(baseM, g, m, p, s, r));
        if (st.key === 'dragon' || st.key === 'snake') EYES.forEach(([g, m, p, s, r]) => addPart(baseM, g, m, [p[0] * 1.25, p[1] + 0.0, p[2] * 1.2], s, r));
        // 터치 판정 (석상)
        const hit = new THREE.Mesh(new THREE.SphereGeometry(1.25, 8, 6), statueHitMat2);
        hit.position.set(st.x, PLAT_Y + 1.5, st.z); hit.userData = { kind: 'zodiac', id: st.key };
        zodiacPlaza.add(hit); hitMeshes.push(hit);
      });
      for (const bk of buckets.values()) {
        const inst = new THREE.InstancedMesh(bk.geo, bk.mat, bk.mats.length);
        bk.mats.forEach((m, i) => inst.setMatrixAt(i, m));
        inst.instanceMatrix.needsUpdate = true;
        inst.castShadow = true; inst.receiveShadow = true;
        zodiacPlaza.add(inst);
      }

      // 띠 명패 — 석상 앞 기단 위 작은 돌기둥에 세운 한자·한글 명패
      const plaqueMats = [];
      ZODIAC_STATUES.forEach((st) => {
        const tex = canvasTex(256, 108, (g, w, h) => {
          g.fillStyle = '#f5f0e2'; g.fillRect(0, 0, w, h);
          g.strokeStyle = '#2f2a22'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
          g.fillStyle = '#241f18'; g.textAlign = 'center'; g.textBaseline = 'middle';
          const txt = `${st.hanja} ${st.label}`;
          let size = 60;
          g.font = `700 ${size}px "TempleSerif", "Noto Serif KR", serif`;
          while (g.measureText(txt).width > w - 26 && size > 26) { size -= 2; g.font = `700 ${size}px "TempleSerif", "Noto Serif KR", serif`; }
          g.fillText(txt, w / 2, h / 2 + 3);
        });
        const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: 0x2a2418, emissiveIntensity: 0.16 });
        plaqueMats.push(mat);
        const px = Z.cx + Math.cos(st.th) * Z.rLabel, pz = Z.cz + Math.sin(st.th) * Z.rLabel;
        const g2 = new THREE.Group();
        g2.position.set(px, PLAT_Y, pz); g2.rotation.y = st.rotY;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), M.stoneDark); post.position.y = 0.25; g2.add(post);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.42, 0.05), M.stoneDark); back.position.set(0, 0.62, -0.03); g2.add(back);
        const board = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.36), mat); board.position.set(0, 0.62, 0.005); g2.add(board);
        zodiacPlaza.add(g2);
      });
      zodiacMood.plaqueMats = plaqueMats;
    }

    // 7) 광장 중앙 제단 — 태극·팔괘·방위석 원형 제단
    {
      const altarMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), color: 0xe0d7c0, roughness: 0.94 });
      altarMat.map.wrapS = altarMat.map.wrapT = THREE.RepeatWrapping; altarMat.map.repeat.set(3, 3); altarMat.map.needsUpdate = true;
      zodiacMood.mats.altar = altarMat;
      [[2.45, 2.5, 0.18, Y + 0.09], [2.0, 2.05, 0.18, Y + 0.27], [1.5, 1.55, 0.16, Y + 0.44]].forEach(([rt, rb, h, cy]) => {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 48), altarMat);
        t.position.set(Z.cx, cy, Z.cz); t.castShadow = true; t.receiveShadow = true; zodiacPlaza.add(t);
      });
      // 제단 윗면 — 태극·팔괘·방위 문양
      const texTaegeuk = canvasTex(512, 512, (g, w, h) => {
        const c = w / 2;
        g.fillStyle = '#3f434a'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#d9b25e'; g.lineWidth = 10; g.beginPath(); g.arc(c, c, 238, 0, Math.PI * 2); g.stroke();
        g.lineWidth = 4; g.beginPath(); g.arc(c, c, 214, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(c, c, 110, 0, Math.PI * 2); g.stroke();
        // 팔괘 (8방위 — 효 3개)
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
          g.save(); g.translate(c + Math.cos(a) * 166, c + Math.sin(a) * 166); g.rotate(a + Math.PI / 2);
          g.fillStyle = '#e8c877';
          for (let k = 0; k < 3; k++) {
            const yy = -30 + k * 24;
            const split = ((i + k) % 2 === 0);
            if (split) { g.fillRect(-30, yy, 26, 12); g.fillRect(4, yy, 26, 12); }
            else g.fillRect(-30, yy, 60, 12);
          }
          g.restore();
        }
        // 태극 (홍·청)
        g.fillStyle = '#c63a2f'; g.beginPath(); g.arc(c, c, 96, Math.PI, 0); g.fill();
        g.fillStyle = '#2c5fa8'; g.beginPath(); g.arc(c, c, 96, 0, Math.PI); g.fill();
        g.fillStyle = '#c63a2f'; g.beginPath(); g.arc(c - 48, c, 48, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2c5fa8'; g.beginPath(); g.arc(c + 48, c, 48, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#c63a2f'; g.beginPath(); g.arc(c + 48, c, 24, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2c5fa8'; g.beginPath(); g.arc(c - 48, c, 24, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#f0d58a'; g.lineWidth = 6; g.beginPath(); g.arc(c, c, 96, 0, Math.PI * 2); g.stroke();
      });
      const altarTopMat = new THREE.MeshStandardMaterial({ map: texTaegeuk, roughness: 0.6, emissive: 0x2a1e08, emissiveIntensity: 0.3 });
      zodiacMood.altarTopMat = altarTopMat;
      const top = new THREE.Mesh(new THREE.CircleGeometry(1.46, 48), altarTopMat);
      top.rotation.x = -Math.PI / 2; top.position.set(Z.cx, Y + 0.53, Z.cz); zodiacPlaza.add(top);
      // 금빛 태극 고리 (제단 위)
      const goldRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.05, 8, 48), M.gold);
      goldRing.rotation.x = Math.PI / 2; goldRing.position.set(Z.cx, Y + 0.53, Z.cz); zodiacPlaza.add(goldRing);
      // 팔방위석 (제단 둘레 작은 돌기둥 8기)
      const dirStones = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        dirStones.push({ p: [Z.cx + Math.cos(a) * 3.0, Y + 0.26, Z.cz + Math.sin(a) * 3.0], r: [0, -a, 0], s: [0.34, 0.52, 0.22] });
      }
      makeInst(UNIT_BOX, M.stonePlain, dirStones, zodiacPlaza);
      // 터치 판정 (제단)
      const ahit = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.7, 16), lanternHitMat);
      ahit.position.set(Z.cx, Y + 0.9, Z.cz); ahit.userData = { kind: 'zodiacaltar', id: 'zodiacaltar' };
      zodiacPlaza.add(ahit); hitMeshes.push(ahit);
    }

    // 8) (v3.5.0) 제단 위 수직 빛기둥은 삭제 — 다른 조명·후광만 유지
  }

  /* v3.5.0 — 치유의 공원 상태 (연못 수면 · 대불 · 소원 연꽃) */
  let parkWater = null;
  let healBuddha = null;
  const wishLotusState = { items: [], next: 0, max: 10, pet: null, cen: null, pad: null };

  /* ══════════ v3.5.0 — 네 번째 전통 아치 목교 (제1대웅전 서쪽 ↔ 치유의 공원) ══════════ */
  const bridge4 = new THREE.Group();
  bridge4.name = 'bridge4';
  root.add(bridge4);
  {
    const BR = BRIDGE4, L = BR.x0 - BR.x1;
    const archY = (x) => bridge4HeightAt(x);
    const slopeAt = (x) => (bridge4HeightAt(Math.min(BR.x0, x + 0.06)) - bridge4HeightAt(Math.max(BR.x1, x - 0.06))) / ((Math.min(BR.x0, x + 0.06) - Math.max(BR.x1, x - 0.06)) || 0.12);
    const woodMatB = new THREE.MeshStandardMaterial({ color: 0x8a4a26, roughness: 0.72 });
    const woodRedB = new THREE.MeshStandardMaterial({ color: 0xa53725, roughness: 0.6, emissive: 0x2a0c06, emissiveIntensity: 0.25 });
    const woodRedD = new THREE.MeshStandardMaterial({ color: 0x7a2418, roughness: 0.68, emissive: 0x200906, emissiveIntensity: 0.2 });
    const stoneB = new THREE.MeshStandardMaterial({ map: texRock, color: 0xcfc6b2, roughness: 0.95 });

    // 1) 양끝 돌 교각 + 바다에서 솟은 돌기둥 3개
    [[BR.x0 + 0.55, 0.06], [BR.x1 - 0.45, 0.06]].forEach(([cx2, top]) => {
      const ab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.4, 4.6), stoneB);
      ab.position.set(cx2, top - 1.7, BR.z); ab.castShadow = true; ab.receiveShadow = true; bridge4.add(ab);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 4.8), M.stoneDark);
      cap.position.set(cx2, top + 0.07, BR.z); bridge4.add(cap);
    });
    [0.28, 0.5, 0.72].forEach((t) => {
      const px = BR.x0 - L * t;
      const topY = archY(px) - 0.36;
      const botY = SEA_Y - 3.4;
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 1.0, topY - botY, 12), stoneB);
      pier.position.set(px, (topY + botY) / 2, BR.z); pier.castShadow = true; bridge4.add(pier);
      const pierCap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 3.4), M.stoneDark);
      pierCap.position.set(px, archY(px) - 0.34, BR.z); pierCap.rotation.z = Math.atan(slopeAt(px)); bridge4.add(pierCap);
    });

    // 2) 아치 마루 널빤지 (Instanced) — 다리 축은 x (동 → 서)
    const planks = [];
    const NP = 46;
    for (let i = 0; i < NP; i++) {
      const x = BR.x0 - (i + 0.5) * L / NP;
      planks.push({ p: [x, archY(x) - 0.045, BR.z], r: [0, 0, Math.atan(slopeAt(x))], s: [L / NP * 0.9, 0.085, BR.outerHalf * 2 - 0.1] });
    }
    makeInst(UNIT_BOX, woodMatB, planks, bridge4);

    // 3) 아치 들보 · 난간 손잡이 · 중간 난간 (곡선 Tube)
    const arcPts = (zOff, yOff, radius) => {
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const x = BR.x0 - (i / 18) * L;
        pts.push(new THREE.Vector3(x, archY(x) + yOff, BR.z + zOff));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 34, radius, 7, false);
    };
    [-1, 1].forEach((sd) => {
      const str = new THREE.Mesh(arcPts(sd * (BR.outerHalf - 0.43), -0.16, 0.13), woodRedD); str.castShadow = true; bridge4.add(str);
      const hand = new THREE.Mesh(arcPts(sd * (BR.outerHalf - 0.18), 1.08, 0.075), woodRedB); hand.castShadow = true; bridge4.add(hand);
      const midR = new THREE.Mesh(arcPts(sd * (BR.outerHalf - 0.18), 0.56, 0.05), woodRedD); bridge4.add(midR);
    });

    // 4) 난간 기둥 · 금빛 꼭지 · 단청 판 (Instanced)
    const posts = [], caps = [], panels = [];
    const NPost = 14;
    [-1, 1].forEach((sd) => {
      for (let i = 0; i < NPost; i++) {
        const x = BR.x0 - 0.12 - (i / (NPost - 1)) * (L - 0.24);
        const z = BR.z + sd * (BR.outerHalf - 0.18);
        const y = archY(x);
        posts.push({ p: [x, y + 0.52, z], s: [0.15, 1.05, 0.15] });
        caps.push({ p: [x, y + 1.16, z], s: 0.13 });
        if (i < NPost - 1) {
          const xm = x - (L - 0.24) / (NPost - 1) / 2;
          panels.push({ p: [xm, archY(xm) + 0.82, z], r: [0, 0, Math.atan(slopeAt(xm))], s: [(L - 0.24) / (NPost - 1) * 0.7, 0.38, 0.05] });
        }
      }
    });
    makeInst(UNIT_BOX, woodRedB, posts, bridge4);
    makeInst(UNIT_SPH, M.gold, caps, bridge4);
    makeInst(UNIT_BOX, M.dancheong, panels, bridge4);
  }

  /* ══════════ v3.5.0 — 치유의 공원 섬 (풀밭 · 절벽 · 기암) ══════════ */
  const healPark = new THREE.Group();
  healPark.name = 'healPark';
  root.add(healPark);
  const parkLight = new THREE.DirectionalLight(0xffdd9a, 1.05);
  parkLight.position.set(-38, 24, 18);
  parkLight.target.position.set(PARK.cx, 9, PARK.cz);
  root.add(parkLight, parkLight.target);
  {
    const N = 120, RINGS = [0.0, 0.35, 0.7, 1.0];
    const pos = [PARK.cx, -0.03, PARK.cz], uv = [PARK.cx / 3.65, PARK.cz / 3.65], idx = [];
    for (let k = 1; k < RINGS.length; k++) {
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2, r = parkR(th) * RINGS[k];
        const x = PARK.cx + Math.cos(th) * r, z = PARK.cz + Math.sin(th) * r;
        pos.push(x, -0.03, z); uv.push(x / 3.65, z / 3.65);
      }
    }
    for (let i = 0; i < N; i++) idx.push(0, 1 + ((i + 1) % N), 1 + i);
    for (let k = 1; k < RINGS.length - 1; k++) {
      const base = 1 + (k - 1) * N, next = base + N;
      for (let i = 0; i < N; i++) {
        const a = base + i, b = base + ((i + 1) % N), c = next + i, d = next + ((i + 1) % N);
        idx.push(a, b, c, b, d, c);
      }
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gg.setIndex(idx); gg.computeVertexNormals();
    const plateauP = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ map: texGrass, roughness: 1 }));
    plateauP.receiveShadow = true; healPark.add(plateauP);

    // 해안 절벽면 (위 터 가장자리 → 바다 밑)
    const sp = [-0.3, 1.4, 4.1, 7.6, 10.5];
    const ys = [-0.02, -2.4, -5.6, -9.2, SEA_Y - 2.5];
    const cp = [], cuv = [], cidx = [];
    for (let k = 0; k < sp.length; k++) {
      for (let i = 0; i <= N; i++) {
        const th = ((i % N) / N) * Math.PI * 2;
        const R0 = parkR(th);
        const jag = Math.sin(th * 13 + k * 1.7 + 0.5) * 0.6 + Math.sin(th * 23 + k * 0.9 + 1.4) * 0.4;
        const r = R0 + sp[k] + (k > 0 ? sp[k] * 0.22 * jag : 0);
        const y = ys[k] + (k > 0 && k < sp.length - 1 ? 0.9 * jag : 0);
        cp.push(PARK.cx + Math.cos(th) * r, y, PARK.cz + Math.sin(th) * r);
        cuv.push((th / (Math.PI * 2)) * 30, (k / (sp.length - 1)) * 3.2);
      }
    }
    for (let k = 0; k < sp.length - 1; k++) {
      for (let i = 0; i < N; i++) {
        const a = k * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
        cidx.push(a, b, c, b, d, c);
      }
    }
    const cgg = new THREE.BufferGeometry();
    cgg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    cgg.setAttribute('uv', new THREE.Float32BufferAttribute(cuv, 2));
    cgg.setIndex(cidx); cgg.computeVertexNormals();
    const cliffP = new THREE.Mesh(cgg, new THREE.MeshStandardMaterial({ map: texRock, color: 0xd8cdb8, roughness: 0.96, flatShading: true }));
    cliffP.receiveShadow = true; healPark.add(cliffP);

    // 가장자리 기암 (다리 어귀·다리 축은 비워 둔다) + 바다에 솟은 해식암
    const rockMatP = new THREE.MeshStandardMaterial({ map: texRock, color: 0xffffff, roughness: 0.95, flatShading: true });
    const rocksP = [];
    const rimN = 46;
    for (let i = 0; i < rimN; i++) {
      const th = (i / rimN) * Math.PI * 2 + 0.17 * Math.sin(i * 2.2);
      const r = parkR(th) + 0.1 + ((i * 7) % 5) * 0.5;
      const s = 1.1 + ((i * 11) % 7) * 0.22;
      const rxP = PARK.cx + Math.cos(th) * r, rzP = PARK.cz + Math.sin(th) * r;
      if (nearBridgeCorridor(rxP, rzP, 1.0)) continue;   // 다리 어귀(동쪽)는 비워 둔다
      rocksP.push([rxP, -0.42 * s, rzP, s * 1.5, s * 0.95, s * 1.25, i * 0.7]);
    }
    [[-104.0, 16.0, 2.6, 8.4, 2.3], [-99.0, -14.0, 2.4, 7.8, 2.1], [-60.0, 42.5, 2.6, 8.2, 2.3], [-72.0, -38.0, 2.2, 7.2, 2.0], [-46.0, 38.0, 2.0, 6.8, 1.8]].forEach(([x, z, sx2, sy2, sz2], i) => {
      if (nearBridgeCorridor(x, z, 1.5)) return;
      rocksP.push([x, SEA_Y + sy2 * 0.82, z, sx2, sy2, sz2, i * 1.3]);
    });
    const instP = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), rockMatP, rocksP.length);
    rocksP.forEach(([x, y, z, sx2, sy2, sz2, rot], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rot * 0.6, rot, rot * 0.4);
      dummy.scale.set(sx2, sy2, sz2);
      dummy.updateMatrix(); instP.setMatrixAt(i, dummy.matrix);
      _col.setHSL(0.095 + (i % 5) * 0.008, 0.09 + (i % 3) * 0.015, 0.56 + (i % 4) * 0.035);
      instP.setColorAt(i, _col);
    });
    instP.receiveShadow = true;
    if (instP.instanceColor) instP.instanceColor.needsUpdate = true;
    healPark.add(instP);
  }

  /* ══════════ v3.5.0 — 치유의 공원 산책로 · 입구 광장 · 둘레길 ══════════ */
  {
    const paveMat = (rx, rz, tone = 0xe8dfc8) => {
      const t = texStone.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, rz);
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, color: tone });
    };
    // 1) 다리 → 천왕문 입구 광장
    const plazaE = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 6.4), paveMat(3, 4));
    plazaE.rotation.x = -Math.PI / 2; plazaE.position.set(CHEONWANG.x + 3.6, 0.015, CHEONWANG.z); plazaE.receiveShadow = true; healPark.add(plazaE);
    // 2) 천왕문 통로 바닥
    const gateFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 4.5), paveMat(2.4, 3));
    gateFloor.rotation.x = -Math.PI / 2; gateFloor.position.set(CHEONWANG.x, 0.02, CHEONWANG.z); gateFloor.receiveShadow = true; healPark.add(gateFloor);
    // 3) 천왕문 → 연못 둘레길 (동쪽 직선 길 · v3.9.0 폭 4.0 → 5.2m)
    const pathAx0 = CHEONWANG.x - 1.7, pathAx1 = PARK.cx + HEAL_PATH.r1 + 0.3;
    const pathA = new THREE.Mesh(new THREE.PlaneGeometry(pathAx1 - pathAx0, 5.2), paveMat(2.4, 6.4));
    pathA.rotation.x = -Math.PI / 2; pathA.position.set((pathAx0 + pathAx1) / 2, 0.018, PARK.cz); pathA.receiveShadow = true; healPark.add(pathA);
    // 4) 연못 둘레길 (원형 산책로)
    const ringPath = new THREE.Mesh(new THREE.RingGeometry(HEAL_PATH.r0, HEAL_PATH.r1, 96), paveMat(14, 14, 0xece3cd));
    ringPath.rotation.x = -Math.PI / 2; ringPath.position.set(PARK.cx, 0.024, PARK.cz); ringPath.receiveShadow = true; healPark.add(ringPath);
    // 5) 정자·쉼터 가는 길
    const spurPav = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2), paveMat(2.6, 2));
    spurPav.rotation.x = -Math.PI / 2; spurPav.position.set(PARK.cx - HEAL_PATH.r1 - 1.9, 0.02, PARK.cz); spurPav.receiveShadow = true; healPark.add(spurPav);
    const spurShel = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.2), paveMat(2.2, 3.2));
    spurShel.rotation.x = -Math.PI / 2; spurShel.position.set(PARK.cx, 0.02, PARK.cz - HEAL_PATH.r1 - 2.7); spurShel.receiveShadow = true; healPark.add(spurShel);
    // 6) 제1대웅전 마당 → 다리 어귀 돌길 (본섬 서쪽 가장자리)
    const approach = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), paveMat(2.2, 2.2));
    approach.rotation.x = -Math.PI / 2; approach.position.set(-12.6, 0.02, BRIDGE4.z); approach.receiveShadow = true; root.add(approach);
  }

  /* ══════════ v3.5.0 — 중앙 연꽃 연못 · 연화대좌 · 근엄한 대불 ══════════ */
  {
    const P = HEAL_POND;
    // 1) 연못 물 (잔잔한 물결 — 수면이 천천히 숨 쉰다)
    const wMatP = new THREE.MeshStandardMaterial({
      color: 0x2f8fb5, roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.9,
      emissive: 0x0c3a50, emissiveIntensity: 0.55
    });
    parkWater = new THREE.Mesh(new THREE.CircleGeometry(P.r, 72), wMatP);
    parkWater.rotation.x = -Math.PI / 2; parkWater.position.set(P.x, P.waterY, P.z);
    parkWater.receiveShadow = true; healPark.add(parkWater);
    const bedP = new THREE.Mesh(new THREE.CircleGeometry(P.r - 0.1, 48), new THREE.MeshStandardMaterial({ color: 0x123c4a, roughness: 0.9 }));
    bedP.rotation.x = -Math.PI / 2; bedP.position.set(P.x, 0.03, P.z); healPark.add(bedP);

    // 2) 돌 테두리 (원형 석조 띠 + 덮개돌 + 28개 돌 블록)
    const rimMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), color: 0xd9cfb8, roughness: 0.95 });
    rimMat.map.wrapS = rimMat.map.wrapT = THREE.RepeatWrapping; rimMat.map.repeat.set(14, 2); rimMat.map.needsUpdate = true;
    const rimRing = new THREE.Mesh(new THREE.CylinderGeometry(P.rim + 0.35, P.rim + 0.44, 0.36, 72, 1, true), rimMat);
    rimRing.position.set(P.x, 0.15, P.z); rimRing.receiveShadow = true; rimRing.castShadow = true; healPark.add(rimRing);
    const rimTop = new THREE.Mesh(new THREE.RingGeometry(P.r + 0.1, P.rim + 0.37, 72), rimMat);
    rimTop.rotation.x = -Math.PI / 2; rimTop.position.set(P.x, 0.33, P.z); rimTop.receiveShadow = true; healPark.add(rimTop);
    const rimBlocks = [];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      rimBlocks.push({ p: [P.x + Math.cos(a) * (P.rim + 0.02), 0.26, P.z + Math.sin(a) * (P.rim + 0.02)], r: [0, -(a + Math.PI / 2), 0], s: [2.3, 0.34, 0.66] });
    }
    makeInst(UNIT_BOX, M.stonePlain, rimBlocks, healPark);

    // 3) 연꽃 군락 · 연잎 (인스턴스)
    const lotusPet = [], lotusCen = [], pads = [];
    const cluster = (x, z, s, col) => {
      pads.push({ p: [x + 0.34 * s, P.waterY + 0.02, z + 0.12 * s], s: [0.78 * s, 0.05 * s, 0.78 * s], c: 0x3f8a52 });
      pads.push({ p: [x - 0.42 * s, P.waterY + 0.018, z - 0.3 * s], s: [0.55 * s, 0.045 * s, 0.55 * s], c: 0x4a9a5c });
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        lotusPet.push({ p: [x + Math.cos(a) * 0.2 * s, P.waterY + 0.38 * s, z + Math.sin(a) * 0.2 * s], r: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6], s: [0.18 * s, 0.52 * s, 0.18 * s], c: col });
      }
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + 0.5;
        lotusPet.push({ p: [x + Math.cos(a) * 0.1 * s, P.waterY + 0.48 * s, z + Math.sin(a) * 0.1 * s], r: [Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28], s: [0.14 * s, 0.44 * s, 0.14 * s], c: col });
      }
      lotusCen.push({ p: [x, P.waterY + 0.42 * s, z], s: [0.14 * s, 0.12 * s, 0.14 * s], c: 0xffcf5e });
    };
    const colsL = [0xff9ec2, 0xfff2f6, 0xffd85e, 0xff86b5];
    [
      [-52.7, 5.4], [-53.8, 1.6], [-71.4, 5.0], [-70.6, -1.4], [-65.6, 11.3], [-58.2, 11.0],
      [-60.0, -7.2], [-64.4, -7.0], [-52.6, -1.2], [-71.2, -0.8], [-56.5, 5.5], [-67.2, 5.8],
      [-57.0, -3.4], [-67.0, -3.8], [-56.2, 7.6], [-66.8, 7.2]
    ].forEach(([x, z], i) => cluster(x, z, 0.9 + (i % 4) * 0.14, colsL[i % colsL.length]));
    makeInst(UNIT_CONE, new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x3a1c2a, emissiveIntensity: 0.3, side: THREE.DoubleSide }), lotusPet, healPark);
    makeInst(UNIT_SPH, new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0x4a3208, emissiveIntensity: 0.4 }), lotusCen, healPark);
    makeInst(new THREE.CylinderGeometry(1, 1, 1, 12), new THREE.MeshStandardMaterial({ roughness: 0.85, color: 0xffffff, side: THREE.DoubleSide }), pads, healPark);

    // 4) 연못 정중앙 — 돌 좌대 + 대형 연화대좌
    const pedStone = new THREE.MeshStandardMaterial({ map: texStone.clone(), color: 0xd8cfb9, roughness: 0.95 });
    pedStone.map.wrapS = pedStone.map.wrapT = THREE.RepeatWrapping; pedStone.map.repeat.set(10, 2); pedStone.map.needsUpdate = true;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.9, 2.3, 56), pedStone);
    drum.position.set(P.x, -0.25, P.z); drum.castShadow = true; drum.receiveShadow = true; healPark.add(drum);
    [[5.36, 5.52, 0.38, 0.42, M.stoneDark], [4.96, 5.12, 0.3, 0.86, M.stonePlain]].forEach(([rt, rb, h, y, mat]) => {
      const ringM = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 56), mat);
      ringM.position.set(P.x, y, P.z); ringM.receiveShadow = true; healPark.add(ringM);
    });
    // 4-b) v3.5.2 — 대불이 서는 화강암 좌대 한 단 + 연화대좌 자리를 받치는 청동 원판·테 (연화대좌는 실사 사진 패널에 포함)
    const HB = healBronzeMaterials();
    {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.35, 0.34, 56), pedStone);
      st.position.set(P.x, 0.9 + 0.17, P.z); st.castShadow = true; st.receiveShadow = true; healPark.add(st);
      // 실사 연화대좌 밑면(반지름 약 3.3m)이 앉는 청동 원판과 둘레 테 — 컷 밑면을 자연스럽게 감춘다
      const seatDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.30, 3.34, 0.07, 64), HB.deep);
      seatDisc.position.set(P.x, 1.24 + 0.035, P.z); seatDisc.receiveShadow = true; healPark.add(seatDisc);
      const seatRim = new THREE.Mesh(new THREE.TorusGeometry(3.36, 0.085, 10, 72), HB.light);
      seatRim.rotation.x = Math.PI / 2; seatRim.position.set(P.x, 1.30, P.z); seatRim.castShadow = true; healPark.add(seatRim);
    }

    // 5) v3.5.2 — 실사 청동 대불 (사진 패널 + 3D 청동 배광판 · 입상 1.85배 · 높이 약 19.2m · 동쪽 참배석을 향해 서 있다)
    healBuddha = makeHealBuddha(HB);
    healBuddha.name = 'healBuddha';
    healBuddha.scale.setScalar(1.85);
    healBuddha.position.set(P.x, 1.24, P.z);       // 로컬 y=0 이 연화대좌 밑면 → 화강암 좌대 윗면(1.24)에 딱 얹힌다
    healBuddha.rotation.y = Math.PI / 2;
    healPark.add(healBuddha);


    // 6) 대불 터치 판정 (안내·치유 메시지)
    const bhit = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 19.4, 16), lanternHitMat);
    bhit.position.set(P.x, 10.8, P.z); bhit.userData = { kind: 'bigbuddha', id: 'healbuddha' }; healPark.add(bhit); hitMeshes.push(bhit);
  }

  /* ══════════ v3.5.0 — 소원 연꽃 띄우기 (연못 위에 떠서 천천히 흘러가는 연꽃 · 인스턴스) ══════════ */
  {
    const matPet = new THREE.MeshStandardMaterial({ color: 0xffa8cc, roughness: 0.55, emissive: 0x6a2540, emissiveIntensity: 0.55, side: THREE.DoubleSide });
    const matCen = new THREE.MeshStandardMaterial({ color: 0xffd35e, roughness: 0.45, emissive: 0x7a4c08, emissiveIntensity: 0.65 });
    const matPad = new THREE.MeshStandardMaterial({ color: 0x3e8f58, roughness: 0.8, emissive: 0x0c2a14, emissiveIntensity: 0.3 });
    wishLotusState.pet = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5), matPet, wishLotusState.max * 8);
    wishLotusState.cen = new THREE.InstancedMesh(UNIT_SPH, matCen, wishLotusState.max);
    wishLotusState.pad = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 14), matPad, wishLotusState.max);
    healPark.add(wishLotusState.pet, wishLotusState.cen, wishLotusState.pad);
    // v3.12.0: 인스턴스 바운딩 구가 원점에 고정되어 연못 쪽에서 통째로 컬링되던 문제 수정
    wishLotusState.pet.frustumCulled = false; wishLotusState.cen.frustumCulled = false; wishLotusState.pad.frustumCulled = false;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < wishLotusState.max * 8; i++) wishLotusState.pet.setMatrixAt(i, zero);
    for (let i = 0; i < wishLotusState.max; i++) { wishLotusState.cen.setMatrixAt(i, zero); wishLotusState.pad.setMatrixAt(i, zero); }
    wishLotusState.pet.instanceMatrix.needsUpdate = true;
    wishLotusState.cen.instanceMatrix.needsUpdate = true;
    wishLotusState.pad.instanceMatrix.needsUpdate = true;
  }

  /* ══════════ v3.5.0 — 천왕문 (사천왕 입구 · 다리 → 치유의 공원 초입) ══════════
     로컬 좌표: +x = 세계 +z(남쪽), +z = 세계 −x(서쪽 = 공원 안쪽).
     2단 석조 기단 위 붉은 기둥 4기 · 단청 들보 · 맞배 기와지붕 · 금빛 현판 「천왕문」.
     양옆 2기씩 사천왕 4기가 통로를 마주 보고 서 있다 (중앙 통로 실폭 4.1m). */
  const cheonwangmun = new THREE.Group();
  cheonwangmun.name = 'cheonwangmun';
  cheonwangmun.position.set(CHEONWANG.x, 0, CHEONWANG.z);
  cheonwangmun.rotation.y = -Math.PI / 2;
  root.add(cheonwangmun);
  {
    const CW = CHEONWANG;
    const pedMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xe3dac4 });
    pedMat.map.wrapS = pedMat.map.wrapT = THREE.RepeatWrapping; pedMat.map.repeat.set(2.2, 1.6); pedMat.map.needsUpdate = true;
    const beamMatG = M.dancheong.clone();
    beamMatG.map = texDancheong.clone(); beamMatG.map.wrapS = beamMatG.map.wrapT = THREE.RepeatWrapping; beamMatG.map.repeat.set(6, 1); beamMatG.map.needsUpdate = true;
    const greenCap = new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 });

    // 1) 2단 석조 기단 (좌우 페데스탈 — 중앙 4.1m 통로는 트여 있다) · 주춧돌 · 연꽃 봉오리
    const pedX = (CW.passHalf + CW.pedOuter) / 2;
    const pedW = CW.pedOuter - CW.passHalf;
    const PB = CW.baseTop, PT = 6.72, SH = PT - PB;
    const cols = [], pedItems = [], capItems = [], drumItems = [], lotusBaseI = [], lotusTipI = [], petalItems = [];
    [-1, 1].forEach((sx) => {
      pedItems.push({ p: [sx * pedX, -0.68, 0], s: [pedW, 2.0, 2.6] });
      pedItems.push({ p: [sx * pedX, 0.45, 0], s: [pedW - 0.2, 0.28, 2.34] });
      capItems.push({ p: [sx * pedX, 0.65, 0], s: [pedW - 0.06, 0.13, 2.44] });
      [-1, 1].forEach((sz) => {
        cols.push([sx * CW.pillarZ, sz * CW.pillarX]);
        drumItems.push({ p: [sx * CW.pillarZ, 0.88, sz * CW.pillarX], s: [1, 0.32, 1] });
        const bx = sx * (CW.pedOuter - 0.35), bz = sz * (CW.depthHalf - 0.22), by = CW.baseTop;
        lotusBaseI.push({ p: [bx, by + 0.06, bz], s: [0.22, 0.12, 0.22] });
        lotusTipI.push({ p: [bx, by + 0.6, bz], s: 0.1 });
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          petalItems.push({ p: [bx + Math.cos(a) * 0.13, by + 0.26, bz + Math.sin(a) * 0.13], r: [0.4 * Math.sin(a), 0, -0.4 * Math.cos(a)], s: [0.14, 0.26, 0.11] });
        }
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.3;
          petalItems.push({ p: [bx + Math.cos(a) * 0.075, by + 0.38, bz + Math.sin(a) * 0.075], r: [0.2 * Math.sin(a), 0, -0.2 * Math.cos(a)], s: [0.12, 0.2, 0.1] });
        }
        petalItems.push({ p: [bx, by + 0.52, bz], s: [0.1, 0.19, 0.1] });
      });
    });
    makeInst(UNIT_BOX, pedMat, pedItems, cheonwangmun);
    makeInst(UNIT_BOX, M.stoneDark, capItems, cheonwangmun);
    makeInst(new THREE.CylinderGeometry(0.46, 0.54, 1, 14), M.stonePlain, drumItems, cheonwangmun);
    makeInst(UNIT_CYL, GOLD_L, lotusBaseI, cheonwangmun);
    makeInst(UNIT_SPH, GOLD_L, lotusTipI, cheonwangmun);
    makeInst(UNIT_SPH, GOLD_L, petalItems, cheonwangmun);

    // 2) 굵은 붉은 기둥 4기 + 머리 단청 띠 · 금빛 고리
    makeInst(new THREE.CylinderGeometry(0.32, 0.38, SH, 16), M.woodRed, cols.map(([x, z]) => ({ p: [x, PB + SH / 2, z], s: 1 })), cheonwangmun);
    makeInst(new THREE.CylinderGeometry(0.42, 0.44, 0.34, 16), greenCap, cols.map(([x, z]) => ({ p: [x, PT - 0.17, z], s: 1 })), cheonwangmun);
    makeInst(new THREE.TorusGeometry(0.4, 0.05, 6, 18), M.gold, cols.map(([x, z]) => ({ p: [x, PT - 0.72, z], r: [Math.PI / 2, 0, 0], s: 1 })), cheonwangmun);

    // 3) 단청 들보 · 중방 · 공포
    const beamItems = [
      { p: [0, 6.98, CW.pillarX], s: [8.7, 0.52, 0.46] }, { p: [0, 6.98, -CW.pillarX], s: [8.7, 0.52, 0.46] },
      { p: [0, 6.5, CW.pillarX], s: [8.1, 0.32, 0.36] }, { p: [0, 6.5, -CW.pillarX], s: [8.1, 0.32, 0.36] },
      { p: [CW.pillarZ, 6.98, 0], s: [0.44, 0.52, 2.4] }, { p: [-CW.pillarZ, 6.98, 0], s: [0.44, 0.52, 2.4] }
    ];
    cols.forEach(([x, z]) => {
      beamItems.push({ p: [x, 7.34, z], s: [1.0, 0.22, 0.78] });
      beamItems.push({ p: [x, 7.54, z], s: [1.45, 0.2, 1.05] });
    });
    makeInst(UNIT_BOX, beamMatG, beamItems, cheonwangmun);

    // 4) 맞배 기와지붕 (용마루는 좌우로 — 로컬 x = 세계 z)
    const RGHX = 4.55, RGHW = 0.62, RGHD = 2.2, APEX = 9.15, EAVE = 7.78, LIFT = 0.55;
    const roofHalfCW = (sign) => {
      const su = 24, sv = 6, pos = [], uvs = [], idx = [];
      for (let iv = 0; iv <= sv; iv++) {
        const v = iv / sv;
        for (let iu = 0; iu <= su; iu++) {
          const u = (iu / su) * 2 - 1, ax = Math.abs(u);
          const x = u * (RGHX + RGHW * Math.pow(v, 0.9));
          const z = sign * (v * RGHD + ax * ax * 0.14 * v * v);
          let y = APEX - (APEX - EAVE) * Math.pow(v, 0.85);
          y += LIFT * Math.pow(ax, 2.4) * Math.pow(v, 2);
          pos.push(x, y, z); uvs.push((u * 0.5 + 0.5) * 4.6, v * 2.4);
        }
      }
      for (let iv = 0; iv < sv; iv++) for (let iu = 0; iu < su; iu++) {
        const a = iv * (su + 1) + iu, b = a + 1, c = a + (su + 1), d = c + 1;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const eaveTrimCW = (sign) => {
      const su = 22, pos = [], idx = [];
      for (let iu = 0; iu <= su; iu++) {
        const u = (iu / su) * 2 - 1, ax = Math.abs(u);
        const x = u * (RGHX + RGHW);
        const z = sign * (RGHD + ax * ax * 0.14);
        const y = EAVE + LIFT * Math.pow(ax, 2.4);
        pos.push(x, y + 0.02, z, x, y - 0.26, z);
      }
      for (let iu = 0; iu < su; iu++) {
        const a = iu * 2, b = a + 1, c = a + 2, d = a + 3;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const roofCW1 = new THREE.Mesh(roofHalfCW(1), M.roof); roofCW1.receiveShadow = true; roofCW1.castShadow = true;
    const roofCW2 = new THREE.Mesh(roofHalfCW(-1), M.roof); roofCW2.receiveShadow = true; roofCW2.castShadow = true;
    cheonwangmun.add(roofCW1, roofCW2);
    cheonwangmun.add(new THREE.Mesh(eaveTrimCW(1), M.eaveTrim), new THREE.Mesh(eaveTrimCW(-1), M.eaveTrim));
    put(cheonwangmun, new THREE.BoxGeometry(10.1, 0.44, 0.56), M.roofRidge, 0, APEX + 0.02, 0);
    put(cheonwangmun, new THREE.BoxGeometry(10.18, 0.14, 0.34), new THREE.MeshStandardMaterial({ color: 0x4c565c, roughness: 0.8 }), 0, APEX + 0.3, 0);
    const chiMiCW = [];
    [-1, 1].forEach((sx) => {
      chiMiCW.push({ p: [sx * 5.02, APEX + 0.36, 0], s: [0.5, 0.95, 0.5], r: [0, 0, -sx * 0.34] });
      chiMiCW.push({ p: [sx * 4.9, APEX + 0.12, 0], s: [0.52, 0.44, 0.62] });
    });
    makeInst(new THREE.ConeGeometry(1, 1, 6), M.roofRidge, chiMiCW, cheonwangmun);
    put(cheonwangmun, new THREE.SphereGeometry(0.24, 14, 12), M.gold, 0, APEX + 0.5, 0);
    put(cheonwangmun, new THREE.CylinderGeometry(0.07, 0.17, 0.36, 10), M.goldDark, 0, APEX + 0.26, 0);

    // 박공면 (맞배지붕 양 끝 삼각 벽) + 금빛 둥근 장식
    const gableMat = new THREE.MeshStandardMaterial({ color: 0xf0e6d0, roughness: 0.95, side: THREE.DoubleSide });
    const gableBeam = [], gableDisc = [];
    [-1, 1].forEach((sx) => {
      const gx = sx * (RGHX - 0.04);
      const tri = new THREE.BufferGeometry();
      tri.setAttribute('position', new THREE.Float32BufferAttribute([
        gx, 7.24, -RGHD + 0.06, gx, 7.24, RGHD - 0.06, gx, APEX - 0.06, 0
      ], 3));
      tri.setIndex([0, 1, 2]); tri.computeVertexNormals();
      cheonwangmun.add(new THREE.Mesh(tri, gableMat));
      gableBeam.push({ p: [gx + sx * 0.06, 7.26, 0], s: [0.16, 0.3, RGHD * 2 - 0.16] });
      gableDisc.push({ p: [gx + sx * 0.1, 8.05, 0], r: [0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0], s: 0.3 });
    });
    makeInst(UNIT_BOX, M.woodRedDark, gableBeam, cheonwangmun);
    makeInst(new THREE.CircleGeometry(1, 20), M.gold, gableDisc, cheonwangmun);

    // 처마 서까래 (앞뒤)
    const rafG = [];
    for (let i = 0; i < 18; i++) {
      const x = -4.3 + i * (8.6 / 17);
      rafG.push({ p: [x, 7.53, RGHD - 0.58], r: [1.2, 0, 0], s: [1, 1.27, 1] });
      rafG.push({ p: [x, 7.53, -(RGHD - 0.58)], r: [-1.2, 0, 0], s: [1, 1.27, 1] });
    }
    makeInst(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), greenCap, rafG, cheonwangmun);

    // 5) 금빛 현판 「천왕문」 — 앞면(동쪽 다리 쪽)과 뒷면(서쪽 공원 쪽) 양쪽
    //    v3.11.0: 단청 들보 아래·앞쪽으로 내려 현판 윗부분이 가리지 않고 글자 전체가 보이게 했다
    const plaqueTex = texPlaque('천왕문');
    const plaqueMat = new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.42, metalness: 0.45, emissive: 0x2a1a04, emissiveIntensity: 0.42 });
    [1, -1].forEach((front) => {
      const pg = new THREE.Group();
      pg.position.set(0, 5.58, front * 1.54);
      if (front < 0) pg.rotation.y = Math.PI;
      cheonwangmun.add(pg);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.14, 0.1), M.woodRedDark);
      frame.position.z = -0.04; frame.rotation.x = 0.07; frame.castShadow = true; pg.add(frame);
      const plq = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.9, 0.12), plaqueMat);
      plq.position.z = 0.03; plq.rotation.x = 0.07; plq.castShadow = true; pg.add(plq);
      // v3.11.0: 현판 뒷면에도 같은 금빛 글씨를 붙여 반대쪽에서 올려다봐도 시원한 현판으로 보이게
      const plqBack = new THREE.Mesh(new THREE.PlaneGeometry(2.74, 0.9), plaqueMat);
      plqBack.position.set(0, 0, -0.095); plqBack.rotation.set(-0.07, Math.PI, 0); pg.add(plqBack);
      makeInst(UNIT_CYL, M.woodDark, [
        { p: [-1.15, 0.82, 0], s: [0.02, 0.5, 0.02] }, { p: [1.15, 0.82, 0], s: [0.02, 0.5, 0.02] }
      ], pg);
    });

    // 6) 사천왕 4기 — 양옆 2기씩, 중앙 통로를 마주 보고 선다 (동+남 · 서+남 · 서+북 · 동+북)
    const plazaDefs = [];
    CHEONWANG_GUARDIANS.forEach((gd) => {
      const wx = CW.x + gd.x * CW.statueX;
      const wz = CW.z + gd.z * CW.statueZ;
      const ry = gd.z > 0 ? Math.PI : 0;     // 남쪽 기단 → 북쪽(통로)을, 북쪽 기단 → 남쪽(통로)을 본다
      plazaDefs.push({ ...gd, wx, wz, ry });
      // 돌 좌대 (기단 위 연꽃 좌대) + 이름표
      const drumGW = new THREE.CylinderGeometry(0.72, 0.84, 0.56, 20);
      const drumG = new THREE.Mesh(drumGW, pedMat);
      drumG.position.set(wx, CW.baseTop + 0.28, wz); drumG.castShadow = true; drumG.receiveShadow = true; root.add(drumG);
      const capGW = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.07, 8, 24), GOLD_L);
      capGW.rotation.x = Math.PI / 2; capGW.position.set(wx, CW.baseTop + 0.55, wz); root.add(capGW);
      const nameTex = canvasTex(512, 128, (c, w, h) => {
        const gr = c.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#3a2a14'); gr.addColorStop(1, '#22160a');
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.lineWidth = 6; c.strokeStyle = '#d9a84a'; c.strokeRect(4, 4, w - 8, h - 8);
        // v3.5.3: 이름표 두 줄도 폭·높이에 맞춰 자동 축소
        drawBoardText(c, w, h, [
          { lines: [`${gd.dir} ${gd.hanja}`], size: 42, color: '#ffe6a8', lh: 1.45 },
          { lines: [`${gd.name} · ${gd.item}`], size: 42, color: '#fff3d2', lh: 1.45 }
        ], { padX: 26, padY: 6 });
      });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.44, 0.07), new THREE.MeshStandardMaterial({ map: nameTex, roughness: 0.6, emissive: 0x2a1a06, emissiveIntensity: 0.35 }));
      plate.position.set(wx, 0.48, wz + (gd.z > 0 ? -(CW.statueZ - 0.75) : (CW.statueZ - 0.75)) - gd.z * CW.z * 0);
      // 안쪽(통로 쪽) 기단 면에 세운다: z = CW.z ± (passHalf + 0.06)
      plate.position.z = CW.z + gd.z * (CW.passHalf + 0.04);
      plate.rotation.y = gd.z > 0 ? Math.PI : 0;
      root.add(plate);
    });

    // 사천왕 입상 조형 — 갑옷·표정·지물(비파·칼·용/여의주·보탑)을 3D로 정성껏
    const matArmor = new THREE.MeshStandardMaterial({ color: 0x2e6b5e, metalness: 0.4, roughness: 0.5, emissive: 0x0a1f1a, emissiveIntensity: 0.35 });
    const matRed = new THREE.MeshStandardMaterial({ color: 0xa33224, metalness: 0.2, roughness: 0.6, emissive: 0x2a0a06, emissiveIntensity: 0.3 });
    const matSkin = new THREE.MeshStandardMaterial({ color: 0xd9a05a, metalness: 0.35, roughness: 0.55, emissive: 0x3a220a, emissiveIntensity: 0.28 });
    const matHair = new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.7 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xf5efe2, roughness: 0.6 });
    const matSteel = new THREE.MeshStandardMaterial({ color: 0xd7dde2, metalness: 0.8, roughness: 0.25 });
    const matWoodG = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.7 });
    const matBronzeG = new THREE.MeshStandardMaterial({ color: 0xb98a3c, metalness: 0.65, roughness: 0.4, emissive: 0x2a1a06, emissiveIntensity: 0.3 });
    const matDragon = new THREE.MeshStandardMaterial({ color: 0x2f8f7a, metalness: 0.45, roughness: 0.45, emissive: 0x0a2a22, emissiveIntensity: 0.3 });

    const makeGuardian = (def) => {
      const g = new THREE.Group();
      const B = { armor: [], red: [], gold: [], steel: [], wood: [], dark: [], white: [], skin: [], hair: [], bronze: [] };
      const S = { armor: [], red: [], gold: [], steel: [], skin: [], hair: [], white: [], dark: [], bronze: [], wood: [] };
      const limbs = { armor: [], gold: [], skin: [], red: [], wood: [], bronze: [] };
      const box = (m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => B[m].push({ p: [x, y, z], s: [sx, sy, sz], r: [rx, ry, rz] });
      const sph = (m, x, y, z, sx, sy = sx, sz = sx) => S[m].push({ p: [x, y, z], s: [sx, sy, sz] });
      const limb = (m, ax, ay, az, bx, by, bz, r) => limbs[m].push([ax, ay, az, bx, by, bz, r]);

      // 발 · 다리 (갑옷 투구 다리)
      [-1, 1].forEach((sd) => {
        box('armor', sd * 0.34, 0.16, 0.07, 0.5, 0.34, 0.66);              // 발목 장화
        box('armor', sd * 0.34, 0.82, 0.02, 0.46, 1.1, 0.5);               // 정강이 갑옷
        sph('gold', sd * 0.36, 0.98, 0.26, 0.2, 0.17, 0.15);               // 무릎
        box('gold', sd * 0.34, 0.48, 0.3, 0.34, 0.12, 0.1);                // 발목 띠
      });
      // 치마 갑옷 (홍색 전포) · 허리띠
      box('red', 0, 1.48, 0, 0.96, 0.66, 0.56);
      box('red', -0.56, 1.36, 0, 0.24, 0.8, 0.5, 0, 0, 0.18);
      box('red', 0.56, 1.36, 0, 0.24, 0.8, 0.5, 0, 0, -0.18);
      box('gold', 0, 1.82, 0, 1.04, 0.16, 0.62);
      sph('gold', 0, 1.82, 0.33, 0.17, 0.17, 0.1);
      // 몸통 갑옷 · 가슴 판 · 배
      box('armor', 0, 2.32, 0, 1.0, 1.0, 0.62);
      box('gold', 0, 2.48, 0.32, 0.62, 0.08, 0.04);
      box('gold', 0, 2.14, 0.32, 0.7, 0.07, 0.04);
      sph('skin', 0, 2.06, 0.32, 0.35, 0.37, 0.28);
      // 어깨 갑옷 · 목
      [-1, 1].forEach((sd) => {
        sph('armor', sd * 0.64, 2.68, 0, 0.38, 0.3, 0.4);
        sph('gold', sd * 0.68, 2.84, 0, 0.25, 0.14, 0.27);
      });
      limb('skin', 0, 2.84, 0, 0, 3.02, 0, 0.17);
      // 머리 · 얼굴 (부릅뜬 눈썹 · 수염 · 긴 귀)
      sph('skin', 0, 3.2, 0.02, 0.31, 0.33, 0.31);
      [-1, 1].forEach((sd) => {
        sph('skin', sd * 0.32, 3.2, 0.02, 0.075, 0.14, 0.07);
        sph('gold', sd * 0.34, 3.02, 0.03, 0.065);
        box('dark', sd * 0.14, 3.3, 0.28, 0.18, 0.05, 0.05, 0, 0, sd * 0.38);   // 부릅뜬 눈썹
        sph('white', sd * 0.14, 3.21, 0.285, 0.095, 0.065, 0.045);
        sph('dark', sd * 0.145, 3.21, 0.315, 0.04, 0.045, 0.03);
        box('dark', sd * 0.1, 3.02, 0.3, 0.19, 0.05, 0.05, 0, 0, sd * 0.32);    // 팔자 수염
      });
      sph('skin', 0, 3.12, 0.32, 0.065, 0.095, 0.085);
      box('dark', 0, 2.99, 0.29, 0.17, 0.035, 0.035);
      box('dark', 0, 2.9, 0.27, 0.17, 0.22, 0.09);                              // 턱수염
      // 투구 · 관 · 상투
      sph('hair', 0, 3.4, -0.01, 0.33, 0.25, 0.34);
      box('gold', 0, 3.45, 0.02, 0.56, 0.1, 0.4);
      sph('gold', 0, 3.66, 0, 0.11, 0.17, 0.11);
      [-1, 1].forEach((sd) => sph('gold', sd * 0.16, 3.6, 0, 0.08, 0.13, 0.08));
      // 등 뒤 천의 띠
      [-1, 1].forEach((sd) => {
        box('red', sd * 0.52, 2.95, -0.24, 0.14, 0.55, 0.08, 0, 0, sd * 0.3);
        box('red', sd * 0.66, 3.24, -0.3, 0.55, 0.11, 0.07, 0, 0, sd * 0.5);
      });

      if (def.key === 'jiguk') {
        // 지국천왕 — 비파를 두 손으로 받쳐 든다 (왼손 넥, 오른손 줄)
        limb('armor', -0.62, 2.62, 0, -0.86, 2.24, 0.3, 0.2);
        limb('skin', -0.86, 2.24, 0.3, -0.24, 2.66, 0.62, 0.15);
        sph('skin', -0.24, 2.66, 0.64, 0.16);
        limb('armor', 0.62, 2.62, 0, 0.86, 2.14, 0.32, 0.2);
        limb('skin', 0.86, 2.14, 0.32, 0.16, 2.04, 0.64, 0.15);
        sph('skin', 0.16, 2.04, 0.66, 0.16);
        sph('gold', -0.74, 2.42, 0.38, 0.19, 0.18, 0.19);      // 팔찌
        sph('gold', 0.76, 2.3, 0.4, 0.19, 0.18, 0.19);
        // 비파 (몸통 · 넥 · 머리 · 줄감개 · 줄)
        box('wood', -0.08, 2.18, 0.58, 0.64, 0.56, 0.15, 0, 0, 0.5);
        sph('wood', -0.1, 2.16, 0.6, 0.32, 0.29, 0.1);
        sph('gold', -0.1, 2.16, 0.66, 0.1, 0.1, 0.04);
        box('wood', -0.4, 2.72, 0.58, 0.1, 0.66, 0.08, 0, 0, 0.5);
        box('wood', -0.64, 3.06, 0.58, 0.13, 0.2, 0.08, 0, 0, 0.5);
        [-1, 1].forEach((sd) => {
          sph('gold', -0.72 + sd * 0.05, 3.16, 0.6, 0.045);
          sph('gold', -0.66 + sd * 0.05, 3.06, 0.6, 0.045);
        });
        [-0.06, 0, 0.06].forEach((ox) => box('gold', -0.12 + ox, 2.42, 0.67, 0.015, 1.15, 0.015, 0, 0, 0.5));
      } else if (def.key === 'jeungjang') {
        // 증장천왕 — 오른손을 치켜들어 지혜의 칼을 세운다
        limb('armor', 0.62, 2.62, 0, 0.96, 2.98, 0.12, 0.2);
        limb('skin', 0.96, 2.98, 0.12, 0.92, 2.62, 0.34, 0.15);
        sph('skin', 0.92, 2.62, 0.36, 0.16);
        sph('gold', 0.95, 2.86, 0.24, 0.19, 0.18, 0.19);
        limb('armor', -0.62, 2.62, 0, -0.84, 2.16, 0.24, 0.2);
        limb('skin', -0.84, 2.16, 0.24, -0.54, 1.86, 0.42, 0.15);
        sph('skin', -0.52, 1.86, 0.44, 0.16);
        sph('gold', -0.72, 2.34, 0.32, 0.19, 0.18, 0.19);
        // 칼 (칼자루 · 칼코등이 · 은빛 칼날 · 금빛 등줄)
        limb('wood', 0.92, 2.5, 0.34, 0.92, 2.82, 0.34, 0.06);
        sph('gold', 0.92, 2.5, 0.34, 0.1);
        box('gold', 0.92, 2.86, 0.34, 0.42, 0.09, 0.13);
        box('steel', 0.92, 3.58, 0.34, 0.12, 1.42, 0.04);
        box('gold', 0.92, 3.58, 0.36, 0.03, 1.38, 0.02);
        sph('steel', 0.92, 4.32, 0.34, 0.055, 0.1, 0.03);
      } else if (def.key === 'gwangmok') {
        // 광목천왕 — 왼손에 여의주를 들고, 용이 팔과 몸을 휘감는다
        limb('armor', -0.62, 2.62, 0, -0.86, 2.24, 0.3, 0.2);
        limb('skin', -0.86, 2.24, 0.3, -0.48, 2.58, 0.58, 0.15);
        sph('skin', -0.46, 2.58, 0.6, 0.16);
        sph('gold', -0.72, 2.4, 0.4, 0.19, 0.18, 0.19);
        limb('armor', 0.62, 2.62, 0, 0.84, 2.2, 0.24, 0.2);
        limb('skin', 0.84, 2.2, 0.24, 0.56, 1.9, 0.42, 0.15);
        sph('skin', 0.54, 1.9, 0.44, 0.16);
        sph('gold', 0.73, 2.36, 0.32, 0.19, 0.18, 0.19);
        // 여의주 (빛나는 구슬) + 빛무리
        sph('gold', -0.46, 2.8, 0.62, 0.16);
        const orbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffd27a, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        orbGlow.scale.set(1.25, 1.25, 1); orbGlow.position.set(-0.46, 2.82, 0.62); g.add(orbGlow);
        // 용 — 몸통이 어깨에서 팔·가슴을 휘감아 여의주로 향한다
        tubeFrom([[0.66, 2.9, -0.1], [0.3, 2.62, 0.5], [-0.2, 2.24, 0.62], [-0.62, 2.36, 0.56], [-0.58, 2.66, 0.58]], 0.09, matDragon, g, 26, 7);
        sph('hair', -0.5, 2.9, 0.64, 0.14, 0.13, 0.22);            // 용 머리
        sph('gold', -0.52, 3.04, 0.6, 0.045, 0.11, 0.045);       // 용 뿔
        sph('gold', -0.4, 3.02, 0.62, 0.045, 0.1, 0.045);
        sph('white', -0.42, 2.94, 0.76, 0.03, 0.03, 0.03);
        sph('white', -0.58, 2.94, 0.76, 0.03, 0.03, 0.03);
        sph('gold', -0.5, 2.8, 0.76, 0.06, 0.04, 0.04);
      } else {
        // 다문천왕 — 왼손에 보탑을 받들고 오른손에 창을 세운다
        limb('armor', -0.62, 2.62, 0, -0.86, 2.2, 0.3, 0.2);
        limb('skin', -0.86, 2.2, 0.3, -0.56, 2.54, 0.56, 0.15);
        sph('skin', -0.54, 2.54, 0.58, 0.16);
        sph('gold', -0.72, 2.38, 0.4, 0.19, 0.18, 0.19);
        limb('armor', 0.62, 2.62, 0, 0.86, 2.24, 0.26, 0.2);
        limb('skin', 0.86, 2.24, 0.26, 0.7, 2.34, 0.5, 0.15);
        sph('skin', 0.7, 2.34, 0.52, 0.16);
        sph('gold', 0.76, 2.32, 0.36, 0.19, 0.18, 0.19);
        // 보탑 (3층 — 기단 · 탑신 · 지붕 · 상륜)
        const px = -0.54, pz = 0.6;
        box('bronze', px, 2.72, pz, 0.4, 0.09, 0.4);
        box('gold', px, 2.9, pz, 0.3, 0.26, 0.3);
        box('bronze', px, 3.07, pz, 0.44, 0.06, 0.44);
        box('gold', px, 3.2, pz, 0.24, 0.2, 0.24);
        box('bronze', px, 3.34, pz, 0.36, 0.06, 0.36);
        box('gold', px, 3.46, pz, 0.18, 0.18, 0.18);
        box('bronze', px, 3.59, pz, 0.28, 0.06, 0.28);
        limb('gold', px, 3.62, pz, px, 3.98, pz, 0.035);
        sph('gold', px, 4.0, pz, 0.07);
        // 창 (긴 자루 + 금빛 창날)
        limb('wood', 0.7, 1.5, 0.52, 0.7, 3.86, 0.52, 0.05);
        sph('gold', 0.7, 4.0, 0.52, 0.085, 0.2, 0.045);
      }

      ['armor', 'red', 'gold', 'steel', 'wood', 'dark', 'white', 'skin', 'hair', 'bronze'].forEach((k) => {
        if (B[k].length) makeInst(UNIT_BOX, { armor: matArmor, red: matRed, gold: GZ.gold, steel: matSteel, wood: matWoodG, dark: matHair, white: matWhite, skin: matSkin, hair: matHair, bronze: matBronzeG }[k], B[k], g);
      });
      ['armor', 'red', 'gold', 'steel', 'skin', 'hair', 'white', 'dark', 'bronze', 'wood'].forEach((k) => {
        if (S[k].length) makeInst(UNIT_SPH, { armor: matArmor, red: matRed, gold: GZ.gold, steel: matSteel, skin: matSkin, hair: matHair, white: matWhite, dark: matHair, bronze: matBronzeG, wood: matWoodG }[k], S[k], g);
      });
      ['armor', 'gold', 'skin', 'red', 'wood', 'bronze'].forEach((k) => {
        if (limbs[k].length) makeLimbs(limbs[k], { armor: matArmor, gold: GZ.gold, skin: matSkin, red: matRed, wood: matWoodG, bronze: matBronzeG }[k], g);
      });
      return g;
    };
    plazaDefs.forEach((def) => {
      const gg = makeGuardian(def);
      gg.name = 'cheonwang-' + def.key;
      gg.position.set(def.wx, CW.baseTop + 0.56, def.wz);
      gg.rotation.y = def.ry;
      root.add(gg);
    });
  }

  /* ══════════ v3.5.0 — 천왕문 안내도 · 공원 표지판 (v3.5.3: 글자 자동 맞춤 · 기둥 뒤로 · 1024px 캔버스) ══════════ */
  function makeBoardSign(x, z, rotY, w, h, drawFn, postH = 2.0) {
    const g = new THREE.Group();
    // v3.5.3: 512 → 1024px 캔버스 · v3.12.0: 2배 해상도(2048px)로 그려 모바일에서도 글자 획이 또렷하다
    const TW = 1024, TH = Math.round(TW * h / w);
    const tex = canvasTex(TW * 2, TH * 2, (c) => { c.scale(2, 2); drawFn(c, TW, TH); });
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, emissive: 0x2a1a06, emissiveIntensity: 0.26 }));
    board.position.y = postH; board.castShadow = true; g.add(board);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06), M.woodDark);
    back.position.set(0, postH, -0.05); g.add(back);
    [-1, 1].forEach((sd) => {
      // v3.5.3: 기둥을 게시판 뒤로 돌렸다 — 전에는 앞면 양옆 0.22m 를 덮어 글자·테두리를 가렸다
      const ph = postH + h / 2 - 0.08;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, ph, 0.14), M.woodDark);
      post.position.set(sd * (w / 2 - 0.34), ph / 2, -0.16); post.castShadow = true; g.add(post);
    });
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.3, 4), M.woodRedDark);
    cap.position.set(0, postH + h / 2 + 0.2, -0.05); cap.rotation.y = Math.PI / 4; g.add(cap);
    g.position.set(x, 0, z); g.rotation.y = rotY;
    root.add(g);
    return g;
  }
  {
    // 천왕문 안내도 — v3.5.3: 다리 끝 석등 기둥 바로 뒤(가림)에서 남쪽 잔디로 옮기고 다리 쪽을 향해 비스듬히 세웠다
    makeBoardSign(PARK_GUIDE.x, PARK_GUIDE.z, PARK_GUIDE.rot != null ? PARK_GUIDE.rot : Math.PI / 2, 2.5, 1.9, (c, w, h) => {
      boardFrame(c, w, h, '#fbf0d2');
      drawBoardText(c, w, h, [
        { lines: ['천왕문 · 사천왕 안내도'], size: 78, gap: 34 },
        { lines: [
          '東方 持國天王  지국천왕 — 비파 🎼',
          '南方 增長天王  증장천왕 — 칼 🗡',
          '西方 廣目天王  광목천왕 — 용·여의주 🐉',
          '北方 多聞天王  다문천왕 — 보탑 🏯'
        ], size: 54, lh: 1.42, gap: 30 },
        { lines: ['사천왕을 지나 걸어 들어가면 치유의 공원 · 대불'], size: 40, color: '#3a2208' }
      ], { padX: 68, padY: 48 });
    }, 2.15);
    // 안내도 터치 판정 (v3.5.3: 게시판과 같은 각도로 돌려 판정 범위를 맞춤)
    const gh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.3, 0.5), lanternHitMat);
    gh.position.set(PARK_GUIDE.x, 1.6, PARK_GUIDE.z); gh.rotation.y = PARK_GUIDE.rot != null ? PARK_GUIDE.rot : Math.PI / 2;
    gh.userData = { kind: 'parkguide', id: 'parkguide' }; root.add(gh); hitMeshes.push(gh);

    // 천왕문 안쪽 공원 안내 표지판 — v3.5.3: 문 안쪽 북서쪽 길가로 옮겨 기둥에 가리지 않고 길을 걷는 쪽을 향하게
    makeBoardSign(-39.2, -1.8, 0.58, 1.9, 1.35, (c, w, h) => {
      boardFrame(c, w, h, '#f8ecca');
      drawBoardText(c, w, h, [
        { lines: ['🌿 치유의 공원'], size: 100, gap: 36 },
        { lines: ['대불 참배석 →  소원 연꽃 ↓', '인연의 쉼터 ↑  치유의 정자 ←'], size: 58, lh: 1.42, gap: 30 },
        { lines: ['만남의 공간 — 참배객과 인연을 나누는 자리'], size: 44, color: '#3a2208' }
      ]);
    }, 1.8);

    // 제1대웅전 마당 쪽 표지판 (다리 어귀 북쪽 풀밭) — 「치유의 공원 →」
    makeBoardSign(-12.5, 3.2, Math.PI / 2, 1.7, 0.95, (c, w, h) => {
      boardFrame(c, w, h, '#f8ecca');
      drawBoardText(c, w, h, [
        { lines: ['← 치유의 공원'], size: 126, gap: 28 },
        { lines: ['천왕문 · 연꽃 연못 · 대불'], size: 72, color: '#331e08' }
      ]);
    }, 1.75);

    // 소원 연꽃 자리 표지석
    makeBoardSign(-64.8, 18.3, 2.2, 1.5, 0.9, (c, w, h) => {
      boardFrame(c, w, h, '#fbf0d2');
      drawBoardText(c, w, h, [
        { lines: ['🪷 소원 연꽃'], size: 130, gap: 26 },
        { lines: ['연못에 마음의 연꽃을 띄워 보세요'], size: 60 }
      ]);
    }, 1.55);

    // 인연의 쉼터 표지판
    makeBoardSign(HEAL_SHELTER.x + 4.4, HEAL_SHELTER.z + 1.9, 0.5, 1.9, 1.2, (c, w, h) => {
      boardFrame(c, w, h, '#f8ecca');
      drawBoardText(c, w, h, [
        { lines: ['🍃 인연의 쉼터'], size: 108, gap: 30 },
        { lines: ['만남의 공간 · 참배객과 함께', '오늘의 치유 한마디를 뽑아 보세요'], size: 54, lh: 1.42 }
      ]);
    }, 1.85);

    // 연못 입구 「만남의 공간」 안내 테이블 (동쪽 참배석 옆)
    makeBoardSign(-45.4, -3.2, Math.PI / 2, 1.9, 1.05, (c, w, h) => {
      boardFrame(c, w, h, '#fbf0d2');
      drawBoardText(c, w, h, [
        { lines: ['🧭 만남의 공간'], size: 106, gap: 28 },
        { lines: ['연못 둘레 산책로', '실시간 참배객과 인사하세요'], size: 54, lh: 1.42 }
      ]);
    }, 1.7);
  }

  /* ══════════ v3.5.0 — 치유의 정자 (서쪽 · v3.14.0 관불의식(욕불) 장소 · 연등) · 인연의 쉼터 (북쪽) ══════════ */
  const pavRig = { lanterns: [], rimLadle: null, babyG: null, babyGold: null, babyPhotoMat: null, babyExtrude: null, babyPhoto: null, babyMotes: null, babyInfo: null, haloGlow: null, haloDisc: null, haloRing: null, haloRing2: null, haloDiscMat: null, waterMat: null, babyLight: null, signMat: null, plaqueMat: null };
  {
    const PV = HEAL_PAVILION;
    // ── 치유의 정자 (전통 사각 정자) ──
    const pavG = new THREE.Group(); pavG.name = 'healPavilion';
    pavG.position.set(PV.x, 0, PV.z);
    healPark.add(pavG);
    const floorP = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 5.4), new THREE.MeshStandardMaterial({ map: texStone, color: 0xe6dcc4, roughness: 0.95 }));
    floorP.position.y = 0.04; floorP.receiveShadow = true; pavG.add(floorP);
    const stepP = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.5), M.stoneDark);
    stepP.position.set(2.9, 0.06, 0); pavG.add(stepP);
    const pilP = [];
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
      pilP.push({ p: [sx * 2.15, 1.62, sz * 2.15], s: 1 });
    }));
    makeInst(new THREE.CylinderGeometry(0.19, 0.22, 3.1, 12), M.woodRed, pilP, pavG);
    makeInst(new THREE.CylinderGeometry(0.28, 0.32, 0.24, 12), M.stonePlain, pilP.map((it) => ({ p: [it.p[0], 0.16, it.p[2]], s: 1 })), pavG);
    const beamP = [];
    [-1, 1].forEach((sd) => {
      beamP.push({ p: [0, 3.22, sd * 2.15], s: [4.9, 0.26, 0.22] });
      beamP.push({ p: [sd * 2.15, 3.22, 0], s: [0.22, 0.26, 4.9] });
    });
    makeInst(UNIT_BOX, M.dancheong, beamP, pavG);
    const eaveP = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.16, 6.0), M.roofRidge);
    eaveP.position.y = 3.62; eaveP.castShadow = true; pavG.add(eaveP);
    const roofP = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2.0, 4), M.roof);
    roofP.position.y = 4.55; roofP.rotation.y = Math.PI / 4; roofP.castShadow = true; pavG.add(roofP);
    const topP = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), M.gold);
    topP.position.y = 5.6; pavG.add(topP);
    // 현판 「치유의 정자」
    const pvPlqTex = texPlaque('치유의 정자');
    const pvPlqMat = new THREE.MeshStandardMaterial({ map: pvPlqTex, roughness: 0.45, metalness: 0.4, emissive: 0xffe2a8, emissiveMap: pvPlqTex, emissiveIntensity: 0.08 });
    const pvPlq = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.1), pvPlqMat);
    pvPlq.position.set(2.12, 3.0, 0); pvPlq.rotation.y = Math.PI / 2; pavG.add(pvPlq);
    pavRig.plaqueMat = pvPlqMat;
    // 정자 뒤편 돌 벤치 (v3.14.0: 관불단 자리를 비우고 정자 뒤 서쪽 잔디로 옮겨 관불단을 바라보며 쉬는 자리로)
    const benchPad = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 2.96), M.stoneDark);
    benchPad.position.set(-3.45, 0.03, 0); benchPad.receiveShadow = true; pavG.add(benchPad);
    const benchP = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 2.6), M.stonePlain);
    benchP.position.set(-3.45, 0.29, 0); benchP.castShadow = true; benchP.receiveShadow = true; pavG.add(benchP);
    // 정자 등불 두 기 (따뜻한 등불 — 관불단 위 천장)
    [-1, 1].forEach((sd) => {
      const lampG = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb347, emissiveIntensity: 1.0, roughness: 0.5 }));
      lampG.position.set(0.6, 2.95, sd * 1.0); pavG.add(lampG);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffcf7a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      glow.scale.set(1.6, 1.6, 1); glow.position.set(0.6, 2.95, sd * 1.0); pavG.add(glow);
    });

    /* ══════ v3.14.0 — 관불단(욕불단) : 옥빛 연꽃 수반 + 금빛 아기 부처님(탄생불) + 감로수 국자 ══════ */
    const abG = new THREE.Group(); abG.name = 'ablutionAltar'; pavG.add(abG);
    const jadeMat = new THREE.MeshStandardMaterial({ color: 0xcfe9df, roughness: 0.40, metalness: 0.14, emissive: 0x143a33, emissiveIntensity: 0.30, side: THREE.DoubleSide });
    const jadeDark = new THREE.MeshStandardMaterial({ color: 0x8fc6b6, roughness: 0.50, metalness: 0.12, emissive: 0x0f2a24, emissiveIntensity: 0.28 });
    const jadePale = new THREE.MeshStandardMaterial({ color: 0xeaf7f0, roughness: 0.38, metalness: 0.10, emissive: 0x1c443c, emissiveIntensity: 0.28 });
    // 1) 2단 옥석 좌대
    put(abG, new THREE.CylinderGeometry(1.36, 1.50, 0.16, 32), M.stonePlain, 0, 0.16, 0);
    put(abG, new THREE.CylinderGeometry(1.18, 1.32, 0.08, 32), jadeDark, 0, 0.28, 0);
    // 2) 연꽃 수반 외벽 (옥빛 곡면 — 위로 벌어지는 수반)
    const basinProf = [
      new THREE.Vector2(0.88, 0.0), new THREE.Vector2(0.99, 0.10), new THREE.Vector2(1.08, 0.26),
      new THREE.Vector2(1.13, 0.42), new THREE.Vector2(1.16, 0.52)
    ];
    const basinWall = new THREE.Mesh(new THREE.LatheGeometry(basinProf, 36), jadeMat);
    basinWall.position.y = 0.32; basinWall.castShadow = true; basinWall.receiveShadow = true; abG.add(basinWall);
    // 3) 수반 테두리 (옥빛 원형 림)
    const rimT = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.085, 12, 40), jadePale);
    rimT.rotation.x = Math.PI / 2; rimT.position.y = 0.845; rimT.castShadow = true; abG.add(rimT);
    // 4) 수반 안쪽 · 맑은 감로수 물결 표면
    const innerFloor = new THREE.Mesh(new THREE.CircleGeometry(1.04, 32), new THREE.MeshStandardMaterial({ color: 0x2a707c, roughness: 0.8 }));
    innerFloor.rotation.x = -Math.PI / 2; innerFloor.position.y = 0.34; abG.add(innerFloor);
    const amritaMat = new THREE.MeshStandardMaterial({ color: 0x86e0ee, roughness: 0.06, metalness: 0.42, transparent: true, opacity: 0.78, emissive: 0x1b6372, emissiveIntensity: 0.42, side: THREE.DoubleSide });
    const waterP = new THREE.Mesh(new THREE.CircleGeometry(1.095, 40), amritaMat);
    waterP.rotation.x = -Math.PI / 2; waterP.position.y = 0.72; abG.add(waterP);
    pavRig.waterMat = amritaMat;
    // 수면에 떠 있는 작은 연잎 세 장
    [[0.62, 0.52, 0.20], [-0.70, 0.34, 0.15], [-0.30, -0.66, 0.17]].forEach(([lx, lz, lr], i) => {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(lr, 14, 0.5, Math.PI * 1.72), new THREE.MeshStandardMaterial({ color: 0x5aa564, roughness: 0.7, emissive: 0x143a1c, emissiveIntensity: 0.3, side: THREE.DoubleSide }));
      pad.rotation.x = -Math.PI / 2; pad.rotation.z = i * 1.3; pad.position.set(lx, 0.727, lz); abG.add(pad);
    });
    // 5) 수반 둘레 연꽃잎 장식 (2겹 — 옥빛 14장 · 연분홍 10장)
    {
      const p1 = [], p2 = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        p1.push({ p: [Math.cos(a) * 1.03, 0.44, Math.sin(a) * 1.03], r: [Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72], s: [0.26, 0.42, 0.16], c: i % 2 ? 0xd9f0e6 : 0xeef9f3 });
      }
      makeInst(UNIT_CONE, new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.10, emissive: 0x1d4a40, emissiveIntensity: 0.30, side: THREE.DoubleSide }), p1, abG);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.31;
        p2.push({ p: [Math.cos(a) * 1.10, 0.62, Math.sin(a) * 1.10], r: [Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95], s: [0.20, 0.33, 0.12], c: i % 2 ? 0xffd6e2 : 0xffe9f0 });
      }
      makeInst(UNIT_CONE, new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0x5a2438, emissiveIntensity: 0.35, side: THREE.DoubleSide }), p2, abG);
    }
    // 6) 아기 부처님 연화좌대 (수면 위)
    put(abG, new THREE.CylinderGeometry(0.34, 0.26, 0.10, 20), jadePale, 0, 0.77, 0);
    {
      const petals = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        petals.push({ p: [Math.cos(a) * 0.28, 0.80, Math.sin(a) * 0.28], r: [Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85], s: [0.13, 0.24, 0.08], c: i % 2 ? 0xffd9e4 : 0xffeef3 });
      }
      makeInst(UNIT_CONE, new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0x5a2a3a, emissiveIntensity: 0.35, side: THREE.DoubleSide }), petals, abG);
    }
    // 7) 흰 코끼리 위 아기 부처님(탄생불) — 대표님이 보내주신 사진(투명 누끼)을 세운 입체 패널 (v3.14.1)
    //    · 실루엣 외곽선(THREE.Shape)을 ExtrudeGeometry(금빛 두께 8.5cm · 베벨 1.8cm) 입체 몸체로
    //    · 앞면은 투명 누끼 WebP 사진 패널(알파 매트 · 노멀맵 · 은은한 자발광)
    //    · 코끼리·금빛 좌대까지 온전히 살려 연화좌대 위에 안착, 입구(+x)를 바라본다
    const BABY = new THREE.Group(); BABY.name = 'babyBuddha';
    const BABY_H = 0.70, BABY_ASPECT = 0.53199, BABY_W = BABY_H * BABY_ASPECT;
    const BABY_DEPTH = 0.085, BABY_BEVEL = 0.018;
    BABY.position.set(0, 0.805, 0); BABY.rotation.y = Math.PI / 2; abG.add(BABY);
    const BABY_HEAD_X = 0.004, BABY_HEAD_Y = 0.632, BABY_SHOULDER_Y = 0.554;   // 아기 부처님 머리 중심·어깨 (BABY 로컬 · m)
    const babyAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
    // (a) 실루엣 외곽선 — 정규화 좌표(x 중심 기준 · y 좌대 바닥 0 → 머리 꼭대기 1) → 미터
    const babyOutline = [
      [0.0337, 0.9918], [0.0152, 0.9923], [-0.0014, 0.9869], [-0.0137, 0.9716], [-0.0298, 0.9578], [-0.0406, 0.9393], [-0.0434, 0.9393], [-0.0459, 0.9413],
      [-0.0546, 0.9589], [-0.0574, 0.9605], [-0.0622, 0.9599], [-0.0656, 0.9562], [-0.0659, 0.9461], [-0.0679, 0.9395], [-0.078, 0.9289], [-0.082, 0.9209],
      [-0.0803, 0.9091], [-0.0709, 0.8872], [-0.073, 0.8687], [-0.0722, 0.8535], [-0.07, 0.8434], [-0.0608, 0.8218], [-0.0306, 0.7793], [-0.0255, 0.7508],
      [-0.0255, 0.7374], [-0.0315, 0.7037], [-0.0286, 0.6886], [-0.0336, 0.6465], [-0.0337, 0.5825], [-0.0368, 0.5673], [-0.0406, 0.5572], [-0.0481, 0.5487],
      [-0.0599, 0.5413], [-0.062, 0.537], [-0.063, 0.527], [-0.0674, 0.5226], [-0.0741, 0.5224], [-0.0844, 0.5269], [-0.1061, 0.5321], [-0.1296, 0.526],
      [-0.1431, 0.5203], [-0.1485, 0.5226], [-0.1524, 0.5404], [-0.16, 0.5511], [-0.1869, 0.5639], [-0.197, 0.5707], [-0.2003, 0.5717], [-0.2049, 0.5707],
      [-0.2083, 0.5656], [-0.2106, 0.5407], [-0.207, 0.5373], [-0.1909, 0.531], [-0.1893, 0.5284], [-0.1899, 0.5236], [-0.1937, 0.5194], [-0.2273, 0.497],
      [-0.2465, 0.478], [-0.2537, 0.4663], [-0.2607, 0.4411], [-0.2605, 0.4192], [-0.2535, 0.3872], [-0.2547, 0.3822], [-0.2607, 0.3719], [-0.2599, 0.3653],
      [-0.2565, 0.3587], [-0.2456, 0.3492], [-0.2239, 0.3409], [-0.2121, 0.3411], [-0.1987, 0.3392], [-0.1787, 0.3411], [-0.1758, 0.3381], [-0.1734, 0.3218],
      [-0.1698, 0.3185], [-0.1605, 0.3139], [-0.1573, 0.3081], [-0.1579, 0.2997], [-0.1696, 0.2856], [-0.1762, 0.2694], [-0.1776, 0.2609], [-0.1762, 0.2494],
      [-0.1824, 0.2401], [-0.1876, 0.2273], [-0.1902, 0.2088], [-0.1898, 0.1902], [-0.1828, 0.1414], [-0.1793, 0.1313], [-0.1665, 0.106], [-0.1648, 0.0825],
      [-0.163, 0.0758], [-0.1444, 0.0457], [-0.1311, 0.0305], [-0.1075, 0.0166], [-0.0724, 0.0069], [-0.0488, 0.0051], [-0.0202, 0.0051], [-0.0084, 0.0065],
      [0.0303, 0.0051], [0.0438, 0.0067], [0.0673, 0.0068], [0.1027, 0.0103], [0.1397, 0.0169], [0.1515, 0.022], [0.1717, 0.0275], [0.1902, 0.0364],
      [0.203, 0.0444], [0.2187, 0.0569], [0.2316, 0.0725], [0.2386, 0.0943], [0.2391, 0.1178], [0.2431, 0.1364], [0.2574, 0.1801], [0.2577, 0.2155],
      [0.2554, 0.2323], [0.2492, 0.2525], [0.2385, 0.266], [0.2365, 0.2727], [0.2468, 0.303], [0.2535, 0.3316], [0.254, 0.367], [0.2484, 0.3838],
      [0.2462, 0.3973], [0.2387, 0.4095], [0.2381, 0.4192], [0.2359, 0.4257], [0.2281, 0.4387], [0.218, 0.4497], [0.2119, 0.4613], [0.2026, 0.4721],
      [0.1895, 0.4835], [0.153, 0.5025], [0.1169, 0.5158], [0.1158, 0.5198], [0.1213, 0.5305], [0.1232, 0.542], [0.1207, 0.5464], [0.105, 0.5606],
      [0.0969, 0.5758], [0.0961, 0.5875], [0.0928, 0.5993], [0.0929, 0.6549], [0.0949, 0.6592], [0.0993, 0.6606], [0.1096, 0.6555], [0.1142, 0.655],
      [0.1165, 0.6569], [0.1178, 0.6616], [0.1178, 0.6801], [0.1132, 0.7071], [0.1126, 0.7323], [0.102, 0.7862], [0.0975, 0.798], [0.0869, 0.8133],
      [0.0808, 0.8194], [0.0693, 0.8269], [0.0668, 0.8316], [0.0681, 0.8367], [0.0748, 0.8467], [0.0902, 0.8609], [0.0948, 0.8872], [0.0884, 0.9009],
      [0.0876, 0.9343], [0.085, 0.9461], [0.0818, 0.9528], [0.0737, 0.9626], [0.0593, 0.9737], [0.0467, 0.9869],
    ];
    const babyShape = new THREE.Shape();
    babyOutline.forEach(([ux, uy], i) => {
      const px = ux * BABY_H, py = uy * BABY_H;
      if (i === 0) babyShape.moveTo(px, py); else babyShape.lineTo(px, py);
    });
    babyShape.closePath();
    // (b) 금빛 입체 몸체 — 실루엣 ExtrudeGeometry (두께·베벨 · 옆/뒤에서도 금빛 조각으로 보인다)
    const babyGold = new THREE.MeshStandardMaterial({ color: 0xf3c453, metalness: 0.86, roughness: 0.28, emissive: 0x8a5a10, emissiveIntensity: 0.42, envMapIntensity: 0.9 });
    pavRig.babyGold = babyGold;
    const babyExtrudeGeo = new THREE.ExtrudeGeometry(babyShape, {
      depth: BABY_DEPTH, bevelEnabled: true, bevelThickness: BABY_BEVEL, bevelSize: BABY_BEVEL,
      bevelSegments: 3, curveSegments: 1, steps: 1
    });
    babyExtrudeGeo.translate(0, 0, BABY_BEVEL);           // 뒷면 z=0 · 앞면 z=BABY_FRONT_Z
    const BABY_FRONT_Z = BABY_DEPTH + BABY_BEVEL * 2;
    const babyBody = new THREE.Mesh(babyExtrudeGeo, babyGold);
    babyBody.name = 'babyBuddhaBody'; babyBody.castShadow = true; BABY.add(babyBody);
    // (c) 사진 프론트 패널 — 투명 누끼 WebP(알파 매트) + 노멀맵(얼굴·옷 주름·코끼리 관·좌대 굴곡)
    const babyPhotoMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.46, metalness: 0.16, envMapIntensity: 0.65,
      emissive: 0xffffff, emissiveIntensity: 0.30,
      alphaTest: 0.46, alphaToCoverage: false, side: THREE.FrontSide
    });
    const babyLoader = new THREE.TextureLoader();
    babyLoader.load(babyAsset('assets/baby-buddha.webp?v=3.18.3'), (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
      babyPhotoMat.map = tex; babyPhotoMat.emissiveMap = tex; babyPhotoMat.needsUpdate = true;
    }, undefined, () => {});
    babyLoader.load(babyAsset('assets/baby-buddha-normal.webp?v=3.18.3'), (tex) => {
      tex.anisotropy = maxAniso;
      babyPhotoMat.normalMap = tex; babyPhotoMat.normalScale.set(0.85, 0.85); babyPhotoMat.needsUpdate = true;
    }, undefined, () => {});
    const babyPhotoGeo = new THREE.ShapeGeometry(babyShape);
    {
      const pos = babyPhotoGeo.attributes.position, uv = babyPhotoGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, pos.getX(i) / BABY_W + 0.5, pos.getY(i) / BABY_H);
      }
      uv.needsUpdate = true;
    }
    const babyPhoto = new THREE.Mesh(babyPhotoGeo, babyPhotoMat);
    babyPhoto.name = 'babyBuddhaPhoto'; babyPhoto.position.set(0, 0, BABY_FRONT_Z + 0.002); BABY.add(babyPhoto);
    pavRig.babyPhotoMat = babyPhotoMat; pavRig.babyExtrude = babyBody; pavRig.babyPhoto = babyPhoto;

    // (d) 뒤편 둥근 3D 금빛 두광 + 빛망울 — 아기 부처님 머리 높이(BABY_HEAD_Y)에 맞춤
    const texBabyHalo = canvasTex(512, 512, (g, w, h) => {
      const c0 = w / 2, R = w / 2;
      g.clearRect(0, 0, w, h);
      const rg = g.createRadialGradient(c0, c0, 8, c0, c0, R);
      rg.addColorStop(0, 'rgba(255,248,214,0.95)');
      rg.addColorStop(0.36, 'rgba(255,216,118,0.62)');
      rg.addColorStop(0.74, 'rgba(228,158,58,0.30)');
      rg.addColorStop(1, 'rgba(158,88,22,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(c0, c0, R, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        g.save(); g.translate(c0, c0); g.rotate(a);
        const gr = g.createLinearGradient(0, -R * 0.42, 0, -R * 0.97);
        gr.addColorStop(0, 'rgba(255,238,176,0.55)'); gr.addColorStop(1, 'rgba(255,214,120,0)');
        g.fillStyle = gr;
        g.beginPath(); g.moveTo(-R * 0.026, -R * 0.44); g.lineTo(R * 0.026, -R * 0.44); g.lineTo(R * 0.068, -R * 0.97); g.lineTo(-R * 0.068, -R * 0.97); g.closePath(); g.fill();
        g.restore();
      }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        g.save(); g.translate(c0 + Math.cos(a) * R * 0.6, c0 + Math.sin(a) * R * 0.6); g.rotate(a + Math.PI / 2);
        g.fillStyle = 'rgba(255,226,152,0.30)'; g.strokeStyle = 'rgba(255,244,208,0.68)'; g.lineWidth = 3;
        g.beginPath(); g.ellipse(0, 0, R * 0.08, R * 0.155, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.restore();
      }
      [0.44, 0.78, 0.96].forEach((f, k) => {
        g.strokeStyle = k === 1 ? 'rgba(255,238,180,0.85)' : 'rgba(255,214,120,0.55)';
        g.lineWidth = k === 1 ? 6 : 3;
        g.beginPath(); g.arc(c0, c0, R * f, 0, Math.PI * 2); g.stroke();
      });
    });
    const haloDiscMat = new THREE.MeshBasicMaterial({ map: texBabyHalo, color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const haloDisc = new THREE.Mesh(new THREE.CircleGeometry(0.235, 48), haloDiscMat);
    haloDisc.position.set(BABY_HEAD_X, BABY_HEAD_Y, -0.018); BABY.add(haloDisc);
    const haloRingMat = new THREE.MeshStandardMaterial({ color: 0xffdf80, metalness: 0.75, roughness: 0.24, emissive: 0xffb84a, emissiveIntensity: 0.9 });
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.017, 10, 56), haloRingMat);
    haloRing.position.set(BABY_HEAD_X, BABY_HEAD_Y, -0.012); BABY.add(haloRing);
    const haloRing2Mat = new THREE.MeshStandardMaterial({ color: 0xfff0b8, metalness: 0.65, roughness: 0.28, emissive: 0xffd27a, emissiveIntensity: 0.8 });
    const haloRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.008, 8, 48), haloRing2Mat);
    haloRing2.position.set(BABY_HEAD_X, BABY_HEAD_Y, -0.012); BABY.add(haloRing2);
    // 바깥 3D 금빛 광선 16기 (교대로 길이) — 옆에서 봐도 도드라지는 입체 광배
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const len = i % 2 ? 0.052 : 0.082;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.0145, len, 6), i % 2 ? haloRing2Mat : haloRingMat);
      ray.position.set(BABY_HEAD_X + Math.cos(a) * (0.275 + len / 2), BABY_HEAD_Y + Math.sin(a) * (0.275 + len / 2), -0.012);
      ray.rotation.z = a - Math.PI / 2;
      ray.castShadow = true; BABY.add(ray);
    }
    const haloGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffd98a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    haloGlow.position.set(BABY_HEAD_X, BABY_HEAD_Y, -0.03); haloGlow.scale.set(1.30, 1.30, 1); BABY.add(haloGlow);
    // 빛망울 6기 — 아기 부처님 둘레를 은은히 떠돈다 (낮·밤·관불의식에 따라 밝아진다)
    const babyMotes = [];
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: i % 2 ? 0xfff0c0 : 0xffd88a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      sp.scale.set(0.12, 0.12, 1); BABY.add(sp);
      babyMotes.push({ sp, a: (i / 6) * Math.PI * 2, r: 0.15 + (i % 3) * 0.06, y: 0.46 + (i % 4) * 0.065, sz: 0.10 + (i % 2) * 0.05, ph: i * 1.7 });
    }
    pavRig.babyMotes = babyMotes;
    pavRig.babyG = BABY; pavRig.haloGlow = haloGlow; pavRig.haloDisc = haloDisc; pavRig.haloDiscMat = haloDiscMat; pavRig.haloRing = haloRing; pavRig.haloRing2 = haloRing2;
    pavRig.babyInfo = {
      baseY: 0.805, h: BABY_H, w: +BABY_W.toFixed(3), depth: +BABY_FRONT_Z.toFixed(3),
      frontX: +(HEAL_PAVILION.x + BABY_FRONT_Z + 0.002).toFixed(3),
      headLocalX: BABY_HEAD_X, headLocalY: BABY_HEAD_Y,
      headWorldY: +(0.805 + BABY_HEAD_Y).toFixed(3), topWorldY: +(0.805 + BABY_H).toFixed(3),
      shoulderWorldY: +(0.805 + BABY_SHOULDER_Y).toFixed(3), haloR: 0.245, outline: babyOutline.length
    };
    // 9) 아기 부처님 앞 은은한 금빛 조명 (관불의식 동안 밝아진다)
    const babyLight = new THREE.PointLight(0xffe2a6, 0, 7.5, 1.8);
    babyLight.position.set(0.62, 1.64, 0.04); abG.add(babyLight); pavRig.babyLight = babyLight;

    // 10) 감로수 국자 (나무 손잡이 · 금빛 국자 통) — 수반 동쪽 테두리에 걸어 둔다
    const makeLadleMesh = (scale = 1) => {
      const g = new THREE.Group(); g.name = 'amritaLadle';
      const handleMat = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.55, metalness: 0.08, emissive: 0x2a1a08, emissiveIntensity: 0.3 });
      const goldL = new THREE.MeshStandardMaterial({ color: 0xffd76a, metalness: 0.85, roughness: 0.24, emissive: 0x6a4208, emissiveIntensity: 0.5, side: THREE.DoubleSide });
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.030, 0.46, 10), handleMat);
      handle.rotation.x = Math.PI / 2; handle.position.z = -0.14; handle.castShadow = true; g.add(handle);
      [0.07, -0.33].forEach((hz) => {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.011, 6, 12), goldL);
        band.position.z = hz; g.add(band);
      });
      const cupEnd = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), goldL); cupEnd.scale.set(1, 1, 0.7); cupEnd.position.z = -0.375; g.add(cupEnd);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), goldL);
      cup.position.set(0, 0.05, 0.20); cup.castShadow = true; g.add(cup);
      const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 20), goldL);
      cupRim.rotation.x = Math.PI / 2; cupRim.position.set(0, 0.05, 0.20); g.add(cupRim);
      // 국자 안쪽 맑은 감로수
      const cupWater = new THREE.Mesh(new THREE.CircleGeometry(0.102, 16), new THREE.MeshStandardMaterial({ color: 0xa8ecf6, transparent: true, opacity: 0.85, roughness: 0.1, emissive: 0x2b7f90, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
      cupWater.rotation.x = -Math.PI / 2; cupWater.position.set(0, 0.035, 0.20); g.add(cupWater);
      g.scale.setScalar(scale);
      return g;
    };
    const rimWrap = new THREE.Group(); rimWrap.name = 'rimLadle';
    rimWrap.position.set(1.0, 0.90, -0.30); rimWrap.rotation.y = -Math.PI / 2;   // 국자 통은 수반 안쪽(−x) · 손잡이는 테두리 밖(+x)으로
    const rimLadle = makeLadleMesh(1.0); rimLadle.rotation.x = -0.20; rimWrap.add(rimLadle);
    pavG.add(rimWrap); pavRig.rimLadle = rimWrap;

    /* ── v3.14.0 정자 연등 — 처마 네 모서리 · 네 면 가운데 · 네 기둥에 오색·금빛·연분홍 전통 연등 12기 ── */
    const PAV_L_DEFS = {
      gold:  { body: 0xffb233, emissive: 0xf3940c, glow: 0xffd780, tassel: 0xc9861a },
      pink:  { body: 0xff8fb4, emissive: 0xf2558e, glow: 0xffa8c8, tassel: 0xc9436f },
      white: { body: 0xffe6ee, emissive: 0xffc0d8, glow: 0xffe2ee, tassel: 0xd0658f },
      blue:  { body: 0x6aa4f0, emissive: 0x3f7ee0, glow: 0x9cc8ff, tassel: 0x3a67b0 },
      red:   { body: 0xff6a5e, emissive: 0xe03a2c, glow: 0xff9a86, tassel: 0xb02a1e },
      jade:  { body: 0x7fe0b2, emissive: 0x2fa86a, glow: 0xa8f2cc, tassel: 0x2a7a52 },
      orange:{ body: 0xffa64d, emissive: 0xe07010, glow: 0xffc27a, tassel: 0xb86a1a }
    };
    const makePavLantern = (key, scale = 1) => {
      const D = PAV_L_DEFS[key] || PAV_L_DEFS.gold;
      const g = new THREE.Group(); g.name = 'pavLantern';
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.30, 4), M.woodDark);
      cord.position.y = -0.15; g.add(cord);
      const prof = [
        new THREE.Vector2(0.02, 0.19), new THREE.Vector2(0.105, 0.17), new THREE.Vector2(0.16, 0.095),
        new THREE.Vector2(0.175, 0.0), new THREE.Vector2(0.155, -0.095), new THREE.Vector2(0.095, -0.17), new THREE.Vector2(0.02, -0.19)
      ];
      const bodyMat = new THREE.MeshStandardMaterial({ color: D.body, emissive: D.emissive, emissiveIntensity: 0.62, roughness: 0.5, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
      const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 18), bodyMat);
      body.position.y = -0.49; g.add(body);
      const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.088, 0.045, 12), M.gold); capT.position.y = -0.29; g.add(capT);
      const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.055, 0.045, 12), M.gold); capB.position.y = -0.69; g.add(capB);
      const petalMat = new THREE.MeshStandardMaterial({ color: 0xffe9c8, emissive: D.glow, emissiveIntensity: 0.55, roughness: 0.55 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), petalMat);
        pt.position.set(Math.cos(a) * 0.168, -0.49, Math.sin(a) * 0.168);
        pt.scale.set(0.85, 0.52, 0.3); pt.rotation.y = -a + Math.PI / 2; g.add(pt);
      }
      const tasselMat = new THREE.MeshStandardMaterial({ color: D.tassel, emissive: D.tassel, emissiveIntensity: 0.3, roughness: 0.7 });
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), M.gold); knot.position.y = -0.72; g.add(knot);
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.17, 8), tasselMat); tassel.position.y = -0.83; g.add(tassel);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: D.glow, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.position.y = -0.49; glow.scale.set(1.15, 1.15, 1); g.add(glow);
      g.scale.setScalar(scale);
      return { group: g, bodyMat, glowMat: glow.material, glow, baseEm: 0.62, glowScale: 1.15, phase: Math.random() * Math.PI * 2 };
    };
    const PAV_LANTERNS = [
      // 처마 네 모서리 (조금 크게)
      { p: [ 2.62, 3.50,  2.62], k: 'pink',   s: 1.16 },
      { p: [-2.62, 3.50,  2.62], k: 'gold',   s: 1.16 },
      { p: [-2.62, 3.50, -2.62], k: 'red',    s: 1.16 },
      { p: [ 2.62, 3.50, -2.62], k: 'jade',   s: 1.16 },
      // 처마 앞면 — 현판 「치유의 정자」를 가리지 않게 좌우 두 기, 뒤·남·북면 가운데 한 기씩
      { p: [ 2.68, 3.50,  1.42], k: 'gold',   s: 0.96 },
      { p: [ 2.68, 3.50, -1.42], k: 'blue',   s: 0.96 },
      { p: [-2.70, 3.50,  0.0 ], k: 'orange', s: 1.00 },
      { p: [ 0.0 , 3.50,  2.70], k: 'red',    s: 1.00 },
      { p: [ 0.0 , 3.50, -2.70], k: 'white',  s: 1.00 },
      // 네 기둥 안쪽 (작은 나무 괄호에 매단 연등)
      { p: [ 1.76, 3.04,  1.76], k: 'orange', s: 0.86, pillar: [ 1,  1] },
      { p: [-1.76, 3.04,  1.76], k: 'white',  s: 0.86, pillar: [-1,  1] },
      { p: [-1.76, 3.04, -1.76], k: 'pink',   s: 0.86, pillar: [-1, -1] },
      { p: [ 1.76, 3.04, -1.76], k: 'gold',   s: 0.86, pillar: [ 1, -1] }
    ];
    PAV_LANTERNS.forEach((L) => {
      const rec = makePavLantern(L.k, L.s);
      rec.group.position.set(L.p[0], L.p[1], L.p[2]);
      pavG.add(rec.group);
      pavRig.lanterns.push(rec);
      if (L.pillar) {
        const [sx, sz] = L.pillar;
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.60), M.woodDark);
        br.position.set(sx * 1.955, 3.09, sz * 1.955);
        br.rotation.y = Math.atan2(-sx, -sz);
        pavG.add(br);
      }
    });
    // 관불의식 안내판 (정자 동쪽 계단 옆 북쪽 — 다가오는 길에서 잘 보이고 관불의식 연출 시야를 가리지 않는다)
    {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.95, 0.10), M.woodDark);
      post.position.set(3.30, 0.475, -1.35); post.castShadow = true; pavG.add(post);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.34), M.stoneDark);
      foot.position.set(3.30, 0.06, -1.35); pavG.add(foot);
      const signTex = texPlaque('관불의식');
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5, metalness: 0.25, emissive: 0xffe2a8, emissiveMap: signTex, emissiveIntensity: 0.08 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 0.08), signMat);
      sign.position.set(3.30, 1.12, -1.35); sign.rotation.y = Math.PI / 2; sign.castShadow = true; pavG.add(sign);
      pavRig.signMat = signMat;
    }

    // ── 인연의 쉼터 (북쪽) — 큰 인연의 나무 + 둥근 돌벤치 + 작은 돌벤치 4기 ──
    const SH = HEAL_SHELTER;
    const shelG = new THREE.Group();
    shelG.position.set(SH.x, 0, SH.z);
    healPark.add(shelG);
    const shelFloor = new THREE.Mesh(new THREE.CircleGeometry(3.9, 48), new THREE.MeshStandardMaterial({ map: texStone, color: 0xece2ca, roughness: 0.95 }));
    shelFloor.rotation.x = -Math.PI / 2; shelFloor.position.y = 0.028; shelFloor.receiveShadow = true; shelG.add(shelFloor);
    // 인연의 나무 (굵은 줄기 + 봄꽃빛 수관)
    const trunkS = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.84, 3.8, 14), M.bark);
    trunkS.position.y = 1.9; trunkS.castShadow = true; trunkS.receiveShadow = true; shelG.add(trunkS);
    const branchItems = [
      { p: [0.7, 3.9, 0.1], r: [0, 0, -0.6], s: [0.22, 1.5, 0.22] },
      { p: [-0.7, 3.9, -0.1], r: [0, 0, 0.6], s: [0.22, 1.5, 0.22] },
      { p: [0, 3.9, 0.65], r: [0.55, 0, 0], s: [0.2, 1.4, 0.2] },
      { p: [0, 3.9, -0.65], r: [-0.55, 0, 0], s: [0.2, 1.4, 0.2] }
    ];
    makeInst(new THREE.CylinderGeometry(1, 0.7, 1, 8), M.bark, branchItems, shelG);
    const canCols = [0xffc4d6, 0xffd9e3, 0xffb3c9, 0xffe6ee, 0xffd1dc];
    const canopy = [];
    [[0, 5.4, 0, 2.5], [1.7, 5.0, 0.4, 1.7], [-1.7, 5.0, -0.3, 1.75], [0.4, 4.8, 1.7, 1.55], [-0.4, 4.9, -1.7, 1.6], [0.2, 6.3, 0.2, 1.5], [-0.9, 5.6, 0.9, 1.35]].forEach(([x, y, z, r], i) => {
      canopy.push({ p: [x, y, z], r: [i * 0.4, i * 0.7, i * 0.2], s: [r, r * 0.82, r], c: canCols[i % canCols.length] });
    });
    makeInst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, emissive: 0x3a1822, emissiveIntensity: 0.28 }), canopy, shelG);
    // 나무에 매단 소원 패 (금빛 · 분홍 작은 패)
    const tags = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2, rr = 1.25 + (i % 3) * 0.22;
      tags.push({ p: [Math.cos(a) * rr, 2.9 + (i % 4) * 0.22, Math.sin(a) * rr], r: [0, a, 0], s: [0.16, 0.22, 0.04], c: i % 3 === 0 ? 0xffd36a : (i % 3 === 1 ? 0xffb3c9 : 0xfff0d0) });
    }
    makeInst(UNIT_BOX, new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x3a2408, emissiveIntensity: 0.35 }), tags, shelG);
    // 둥근 돌벤치 (나무 둘레 2.25m)
    const ringBench = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ringBench.push({ p: [Math.cos(a) * 2.3, 0.3, Math.sin(a) * 2.3], r: [0, -(a + Math.PI / 2), 0], s: [1.05, 0.42, 0.5] });
    }
    makeInst(UNIT_BOX, M.stonePlain, ringBench, shelG);
    // 작은 돌벤치 4기 (대각선)
    [[3.05, 3.05], [-3.05, 3.05], [3.05, -3.05], [-3.05, -3.05]].forEach(([bx, bz]) => {
      const bn = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 0.52), M.stonePlain);
      bn.position.set(bx, 0.24, bz); bn.rotation.y = Math.atan2(bx, bz) + Math.PI / 2; bn.castShadow = true; bn.receiveShadow = true; shelG.add(bn);
    });
    // 치유 한마디 뽑기 안내 돌 (쉼터 입구 남쪽)
    const drawMark = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0xffd98a, metalness: 0.4, roughness: 0.4, emissive: 0x6a4a10, emissiveIntensity: 0.55 }));
    drawMark.position.set(0, 0.08, 2.9); shelG.add(drawMark);
  }

  /* ══════════ v3.8.0 — 공양품점(법물점) : 제1대웅전 마당 남동쪽 모서리의 기와 한옥 상점 ══════════
     소원 연등 · 수능기원 촛불 · 염주 · 목탁을 진열하고, 상점 안내 도반이 손님을 맞는다.
     로컬 +z = 정면(세계 −x · 마당 안쪽) · 로컬 +x = 세계 +z(남쪽) */
  const shopGroup = new THREE.Group();
  shopGroup.name = 'gongyangShop';
  {
    const S = SHOP;
    const g = shopGroup;
    g.position.set(S.x, 0, S.z);
    g.rotation.y = S.ry;
    root.add(g);

    const shopWood = new THREE.MeshStandardMaterial({ color: 0x9a5a2e, roughness: 0.62 });
    const CTR_Y = 1.26;                       // 판매대 상판 윗면 높이

    // 1) 화강암 기단 + 디딤돌 + 원목 마루
    put(g, new THREE.BoxGeometry(5.5, 0.34, 3.6), M.stonePlain, 0, 0.17, 0.05);
    put(g, new THREE.BoxGeometry(5.66, 0.07, 3.76), M.stoneDark, 0, 0.375, 0.05);
    put(g, new THREE.BoxGeometry(1.9, 0.14, 0.42), M.stoneDark, 0, 0.07, 2.0);
    put(g, new THREE.BoxGeometry(4.9, 0.08, 2.9), M.woodFloor, 0, 0.38, 0);

    // 2) 붉은 기둥 4기 + 주춧돌
    const colH = 2.42;
    [[-2.05, -1.15], [2.05, -1.15], [-2.05, 1.15], [2.05, 1.15]].forEach(([cx, cz]) => {
      put(g, new THREE.CylinderGeometry(0.115, 0.14, colH, 10), M.woodRed, cx, 0.42 + colH / 2, cz);
      put(g, new THREE.CylinderGeometry(0.2, 0.24, 0.14, 10), M.stonePlain, cx, 0.49, cz);
    });

    // 3) 벽체 — 뒤벽·옆벽은 회벽 + 나무 틀, 앞면은 판매대(카운터)로 트여 있다
    const wallH = 1.95, wallY = 0.42 + wallH / 2;
    put(g, new THREE.BoxGeometry(4.1, wallH, 0.12), M.plaster, 0, wallY, -1.15);
    put(g, new THREE.BoxGeometry(4.2, 0.14, 0.2), M.woodDark, 0, 0.49, -1.15);
    put(g, new THREE.BoxGeometry(4.2, 0.14, 0.2), M.woodDark, 0, 0.42 + wallH - 0.07, -1.15);
    [-1, 1].forEach((sd) => {
      put(g, new THREE.BoxGeometry(0.12, wallH, 2.3), M.plaster, sd * 2.05, wallY, 0);
      put(g, new THREE.BoxGeometry(0.2, 0.14, 2.3), M.woodDark, sd * 2.05, 0.49, 0);
      put(g, new THREE.BoxGeometry(0.2, 0.14, 2.3), M.woodDark, sd * 2.05, 0.42 + wallH - 0.07, 0);
      for (let k = -1; k <= 1; k++) {
        put(g, new THREE.BoxGeometry(0.07, wallH - 0.36, 0.07), M.woodDark, sd * 2.05, wallY, k * 0.6);
      }
    });
    // 앞면 낮은 판벽 + 판매대 상판 + 진열 장식
    put(g, new THREE.BoxGeometry(4.1, 0.74, 0.12), M.woodFloor, 0, 0.79, 1.15);
    put(g, new THREE.BoxGeometry(4.5, 0.1, 0.58), M.woodDark, 0, 1.21, 1.12);
    put(g, new THREE.BoxGeometry(4.14, 0.08, 0.05), M.goldDark, 0, 1.13, 1.215);

    // 4) 단청 들보 · 평방 · 공포
    [-1, 1].forEach((sd) => {
      put(g, new THREE.BoxGeometry(4.5, 0.36, 0.22), M.dancheong, 0, 2.62, sd * 1.15);
      put(g, new THREE.BoxGeometry(4.74, 0.2, 0.3), M.woodDark, 0, 2.92, sd * 1.15);
    });
    [-1, 1].forEach((sd) => {
      put(g, new THREE.BoxGeometry(0.22, 0.36, 2.5), M.dancheong, sd * 2.05, 2.62, 0);
      put(g, new THREE.BoxGeometry(0.3, 0.2, 2.7), M.woodDark, sd * 2.05, 2.92, 0);
      [-1, 1].forEach((sz) => put(g, new THREE.BoxGeometry(0.5, 0.26, 0.5), M.dancheong, sd * 2.05, 3.1, sz * 1.15));
    });

    // 5) 맞배 기와지붕 (곡면 · 처마 물림 · 용마루 · 박공면)
    const RGHX = 2.7, RGHW = 0.5, RGHD = 1.95, APEX = 3.92, EAVE = 2.95, LIFT = 0.32;
    const shopRoofHalf = (sign) => {
      const su = 20, sv = 5, pos = [], uvs = [], idx = [];
      for (let iv = 0; iv <= sv; iv++) {
        const v = iv / sv;
        for (let iu = 0; iu <= su; iu++) {
          const u = (iu / su) * 2 - 1, ax = Math.abs(u);
          const x = u * (RGHX + RGHW * Math.pow(v, 0.9));
          const z = sign * (v * RGHD + ax * ax * 0.12 * v * v);
          let y = APEX - (APEX - EAVE) * Math.pow(v, 0.85);
          y += LIFT * Math.pow(ax, 2.4) * Math.pow(v, 2);
          pos.push(x, y, z); uvs.push((u * 0.5 + 0.5) * 3.4, v * 1.9);
        }
      }
      for (let iv = 0; iv < sv; iv++) for (let iu = 0; iu < su; iu++) {
        const a = iv * (su + 1) + iu, b = a + 1, c = a + (su + 1), d = c + 1;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      return geo;
    };
    const shopEaveTrim = (sign) => {
      const su = 20, pos = [], idx = [];
      for (let iu = 0; iu <= su; iu++) {
        const u = (iu / su) * 2 - 1, ax = Math.abs(u);
        const x = u * (RGHX + RGHW);
        const z = sign * (RGHD + ax * ax * 0.12);
        const y = EAVE + LIFT * Math.pow(ax, 2.4);
        pos.push(x, y + 0.02, z, x, y - 0.22, z);
      }
      for (let iu = 0; iu < su; iu++) {
        const a = iu * 2, b = a + 1, c = a + 2, d = a + 3;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      return geo;
    };
    [1, -1].forEach((sign) => {
      const rf = new THREE.Mesh(shopRoofHalf(sign), M.roof); rf.castShadow = true; rf.receiveShadow = true; g.add(rf);
      g.add(new THREE.Mesh(shopEaveTrim(sign), M.eaveTrim));
    });
    // 용마루 · 치미 · 금빛 상륜
    put(g, new THREE.BoxGeometry(RGHX * 2 + 0.5, 0.24, 0.32), M.roofRidge, 0, APEX + 0.02, 0);
    put(g, new THREE.BoxGeometry(RGHX * 2 + 0.58, 0.08, 0.2), new THREE.MeshStandardMaterial({ color: 0x4c565c, roughness: 0.8 }), 0, APEX + 0.19, 0);
    [-1, 1].forEach((sx) => {
      const cm = put(g, new THREE.ConeGeometry(0.17, 0.44, 6), M.roofRidge, sx * (RGHX + 0.28), APEX + 0.17, 0);
      cm.rotation.z = -sx * 0.34;
    });
    put(g, new THREE.SphereGeometry(0.13, 12, 10), M.gold, 0, APEX + 0.28, 0);
    put(g, new THREE.CylinderGeometry(0.04, 0.1, 0.22, 10), M.goldDark, 0, APEX + 0.14, 0);
    // 박공면 (맞배지붕 양 끝 삼각 벽) + 둥근 금빛 장식
    const gableMat = new THREE.MeshStandardMaterial({ color: 0xf0e6d0, roughness: 0.95, side: THREE.DoubleSide });
    [-1, 1].forEach((sx) => {
      const gx = sx * (RGHX - 0.04);
      const tri = new THREE.BufferGeometry();
      tri.setAttribute('position', new THREE.Float32BufferAttribute([gx, 2.8, -(RGHD - 0.06), gx, 2.8, RGHD - 0.06, gx, APEX - 0.04, 0], 3));
      tri.setIndex([0, 1, 2]); tri.computeVertexNormals();
      g.add(new THREE.Mesh(tri, gableMat));
      put(g, new THREE.BoxGeometry(0.14, 0.2, RGHD * 2 - 0.12), M.woodRedDark, sx * (RGHX - 0.06), 2.84, 0);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), M.gold);
      disc.position.set(gx + sx * 0.07, 3.36, 0); disc.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(disc);
    });
    // 처마 서까래 (앞뒤)
    for (let i = 0; i < 12; i++) {
      const x = -2.6 + i * (5.2 / 11);
      [-1, 1].forEach((sd) => {
        const rf = put(g, new THREE.CylinderGeometry(0.045, 0.045, 0.9, 6), M.woodRedDark, x, 2.98, sd * 1.58);
        rf.rotation.x = sd * 1.05;
      });
    }

    // 6) 현판 「공양품점」 — 처마 앞쪽에 매달아 밖에서 올려다봐도 잘 보이게
    {
      const pg = new THREE.Group();
      pg.position.set(0, 2.45, 2.0); pg.rotation.x = 0.1; g.add(pg);
      put(pg, new THREE.BoxGeometry(2.12, 0.78, 0.08), M.woodRedDark, 0, 0, -0.04);
      const plqMat = new THREE.MeshStandardMaterial({ map: texPlaque('공양품점'), roughness: 0.42, metalness: 0.45, emissive: 0x2a1a04, emissiveIntensity: 0.42 });
      const plq = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.6, 0.1), plqMat);
      plq.position.set(0, 0, 0.03); pg.add(plq);
      [-0.86, 0.86].forEach((hx) => put(pg, new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), M.woodDark, hx, 0.5, -0.02));
    }

    // 7) 처마 밑 장식 연등 2기 (터치 판정 없는 기본 연등)
    [-1, 1].forEach((sx, i) => {
      const lt = makeLantern(i ? 'gold' : 'pink', { isDefault: true });
      lt.group.position.set(sx * 1.72, 3.0, 1.82);
      lt.group.scale.setScalar(0.58);
      lt.group.children.forEach((ch) => { if (ch.isMesh && ch.material === lanternHitMat) ch.visible = false; });
      const hi = hitMeshes.indexOf(lt.hit);
      if (hi >= 0) hitMeshes.splice(hi, 1);
      g.add(lt.group);
    });

    // 8) 진열대 — 소원 연등 걸이 · 수능 촛불 · 목탁 · 염주 (판매대 위)
    //  ① 소원 연등 진열 걸이 (작은 나무 선반에 연등 3종)
    put(g, new THREE.BoxGeometry(0.05, 1.22, 0.05), M.woodDark, -1.72, 1.26 + 0.61, 1.12);
    put(g, new THREE.BoxGeometry(0.05, 1.22, 0.05), M.woodDark, -0.36, 1.26 + 0.61, 1.12);
    put(g, new THREE.BoxGeometry(1.46, 0.06, 0.08), M.woodDark, -1.04, 2.53, 1.12);
    ['pink', 'gold', 'blue'].forEach((ck, i) => {
      const lt = makeLantern(ck, { isDefault: true });
      lt.group.position.set(-1.44 + i * 0.4, 2.5, 1.12);
      lt.group.scale.setScalar(0.4);
      lt.group.children.forEach((ch) => { if (ch.isMesh && ch.material === lanternHitMat) ch.visible = false; });
      const hi = hitMeshes.indexOf(lt.hit);
      if (hi >= 0) hitMeshes.splice(hi, 1);
      g.add(lt.group);
    });
    //  ② 수능기원 촛불 3기
    [0.58, 0.86, 1.14].forEach((cx, i) => {
      const cd = makeCandle({ isDefault: true });
      cd.group.position.set(cx, CTR_Y, 1.12);
      cd.group.scale.setScalar(i === 1 ? 0.82 : 0.7);
      cd.group.children.forEach((ch) => { if (ch.isMesh && ch.material === lanternHitMat) ch.visible = false; });
      const hi = hitMeshes.indexOf(cd.hit);
      if (hi >= 0) hitMeshes.splice(hi, 1);
      g.add(cd.group);
    });
    //  ③ 목탁 + 목탁채
    {
      const mk = new THREE.Group();
      mk.position.set(0.16, CTR_Y, 1.12); g.add(mk);
      const bodyMk = put(mk, new THREE.SphereGeometry(0.17, 16, 12), shopWood, 0, 0.15, 0);
      bodyMk.scale.set(1, 0.86, 0.96);
      put(mk, new THREE.BoxGeometry(0.2, 0.028, 0.03), new THREE.MeshStandardMaterial({ color: 0x2a1608, roughness: 0.9 }), 0, 0.115, 0.155);
      put(mk, new THREE.CylinderGeometry(0.022, 0.026, 0.44, 8), M.woodDark, 0.16, 0.06, 0.03).rotation.z = Math.PI / 2 - 0.18;
      put(mk, new THREE.SphereGeometry(0.05, 10, 8), shopWood, 0.38, 0.085, 0.03);
    }
    //  ④ 염주 (나무 구슬 고리 + 작은 술)
    {
      const beads = [];
      const NB = 18;
      for (let i = 0; i < NB; i++) {
        const a = (i / NB) * Math.PI * 2;
        beads.push({ p: [1.66 + Math.cos(a) * 0.2, CTR_Y + 0.05 + (i % 2 ? 0.015 : 0), 1.12 + Math.sin(a) * 0.2], s: 0.05, c: i % 3 === 0 ? 0x7a3b1c : (i % 3 === 1 ? 0xb0762c : 0x8a5a2e) });
      }
      makeInst(UNIT_SPH, new THREE.MeshStandardMaterial({ roughness: 0.45, emissive: 0x2a1608, emissiveIntensity: 0.3 }), beads, g);
      put(g, new THREE.ConeGeometry(0.045, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.7 }), 1.86, CTR_Y + 0.045, 1.12);
    }
    //  ⑤ 판매대 작은 안내패 「공양품 · 3,000원」
    {
      const tagTex = canvasTex(512, 160, (c, w, h) => {
        c.fillStyle = '#f7e9c4'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#7a4a16'; c.lineWidth = 10; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = '#3a2306'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '700 74px "TempleSerif", "Noto Serif KR", serif';
        c.fillText('소원 연등 · 수능 촛불 3,000원', w / 2, h / 2 + 4);
      });
      const tag = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.05), new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.7, emissive: 0x2a1a06, emissiveIntensity: 0.22 }));
      tag.position.set(0, 0.8, 1.235); g.add(tag);
    }

    // 9) 상점 안내판 — drawBoardText 로 글자 자동 맞춤 (1024px 캔버스)
    {
      const bd = new THREE.Group();
      const bw = 2.1, bh = 1.5, postH = 2.05;
      const BW = 1024, BH = Math.round(1024 * bh / bw);
      const tex = canvasTex(BW * 2, BH * 2, (c) => {
        c.scale(2, 2); const cw = BW, ch = BH;
        boardFrame(c, cw, ch, '#fbf0d2');
        drawBoardText(c, cw, ch, [
          { lines: ['🏮 공양품점 · 법물점'], size: 92, gap: 30 },
          { lines: ['소원 연등 3,000원 · 수능기원 촛불 3,000원', '불전 올리기 · 🎨 아바타 꾸미기'], size: 52, lh: 1.42, gap: 26 },
          { lines: ['제1·제2·제3대웅전 부처님 앞에 올려 드립니다', '가까이 가서 누르면 상점이 열립니다'], size: 40, lh: 1.42, color: '#3a2208' }
        ], { padX: 60, padY: 44 });
      });
      const board = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.09), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, emissive: 0x2a1a06, emissiveIntensity: 0.26 }));
      board.position.y = postH; board.castShadow = true; bd.add(board);
      const back = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.14, bh + 0.14, 0.06), M.woodDark);
      back.position.set(0, postH, -0.05); bd.add(back);
      [-1, 1].forEach((sd) => {
        const ph = postH + bh / 2 - 0.08;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, ph, 0.14), M.woodDark);
        post.position.set(sd * (bw / 2 - 0.3), ph / 2, -0.16); post.castShadow = true; bd.add(post);
      });
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.3, 4), M.woodRedDark);
      cap.position.set(0, postH + bh / 2 + 0.2, -0.05); cap.rotation.y = Math.PI / 4; bd.add(cap);
      bd.position.set(S.sign.x, 0, S.sign.z); bd.rotation.y = S.sign.ry;
      root.add(bd);
      const sbHit = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, bh + 0.4, 0.5), lanternHitMat);
      sbHit.position.set(0, postH, 0); sbHit.userData = { kind: 'shop', id: 'shop' };
      bd.add(sbHit); hitMeshes.push(sbHit);
    }

    // 10) 건물 터치 판정 — 상점을 누르면 상점 시트가 열린다
    {
      const shopHit = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.4, 3.4), lanternHitMat);
      shopHit.position.set(0, 1.95, 0.2);
      shopHit.userData = { kind: 'shop', id: 'shop' };
      g.add(shopHit); hitMeshes.push(shopHit);
    }
  }

  /* ══════════ v3.9.0 — 야외 공양단(향·꽃·차) · 사찰 공양간(쉼터) · 광장 공동 발원석 · 공동 이벤트 효과 ══════════ */

  /* ── A) 야외 공양단 — 앞마당 남서쪽, 석재·목재 제단 + 대형 청동 향로 + 꽃병 + 찻잔 올림대 ── */
  const altarGroup = new THREE.Group();
  altarGroup.name = 'outdoorAltar';
  const altarAnim = { incense: 0, flower: 0, tea: 0 };
  let altarSmoke = null, altarIncenseGrp = null, altarLotusGrp = null, altarChrysGrp = null, altarTeaGrp = null;
  let altarSteam = [];
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xf2ecdd, roughness: 0.35, emissive: 0x3a2c12, emissiveIntensity: 0.16 });
  {
    const A = ALTAR;
    const g = altarGroup;
    g.position.set(A.x, 0, A.z);
    g.rotation.y = A.ry;
    root.add(g);

    const woodRedA = new THREE.MeshStandardMaterial({ color: 0x8f3a24, roughness: 0.62 });
    const bronzeA = new THREE.MeshStandardMaterial({ color: 0x7a5a28, metalness: 0.82, roughness: 0.34, emissive: 0x1e1404, emissiveIntensity: 0.3 });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0x6f6557, roughness: 0.95 });

    // 1) 2단 화강암 기단 + 제단 본체 + 금빛 테두리
    put(g, new THREE.BoxGeometry(3.7, 0.16, 2.5), M.stonePlain, 0, 0.08, 0.05);
    put(g, new THREE.BoxGeometry(3.2, 0.2, 2.0), M.stoneDark, 0, 0.26, 0.05);
    put(g, new THREE.BoxGeometry(2.6, 0.56, 1.15), M.stone, 0, 0.64, 0.28);
    put(g, new THREE.BoxGeometry(2.72, 0.1, 1.26), M.woodDark, 0, 0.96, 0.28);
    put(g, new THREE.BoxGeometry(2.6, 0.06, 0.06), M.gold, 0, 0.9, 0.9);
    put(g, new THREE.BoxGeometry(2.1, 0.38, 0.05), M.dancheong, 0, 0.62, 0.87);
    // 기단 앞 양쪽 작은 다육 화분 장식
    [-1, 1].forEach((sx) => {
      put(g, new THREE.CylinderGeometry(0.16, 0.12, 0.24, 10), new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.8 }), sx * 1.45, 0.44, 0.92);
      put(g, new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshStandardMaterial({ color: 0x4f9a5e, roughness: 0.85, flatShading: true }), sx * 1.45, 0.62, 0.92);
    });

    // 2) 대형 청동 향로 (3발 · 둥근 몸통 · 굵은 전 · 양쪽 손잡이) — 제단 가운데 뒤쪽
    const BX = 0, BZ = -0.12, BY = 1.01;               // 향로 밑면 위치 (제단 상판 y=1.01)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      put(g, new THREE.CylinderGeometry(0.055, 0.075, 0.2, 8), bronzeA, BX + Math.cos(a) * 0.24, BY + 0.1, BZ + Math.sin(a) * 0.24);
    }
    put(g, new THREE.CylinderGeometry(0.27, 0.35, 0.48, 18), bronzeA, BX, BY + 0.42, BZ);
    const rimB = put(g, new THREE.TorusGeometry(0.28, 0.045, 8, 24), bronzeA, BX, BY + 0.67, BZ);
    rimB.rotation.x = Math.PI / 2;
    [-1, 1].forEach((sx) => {
      const hd = put(g, new THREE.TorusGeometry(0.1, 0.028, 6, 14, Math.PI), bronzeA, BX + sx * 0.36, BY + 0.6, BZ);
      hd.rotation.set(0, 0, sx * Math.PI / 2);
    });
    const sand = put(g, new THREE.CircleGeometry(0.23, 20), sandMat, BX, BY + 0.655, BZ);
    sand.rotation.x = -Math.PI / 2;

    // 3) 향 3자루 (평소 감춤 — 향을 올리면 피어오른다) + 연기 파티클
    altarIncenseGrp = new THREE.Group();
    altarIncenseGrp.position.set(BX, BY + 0.66, BZ);
    altarIncenseGrp.visible = false;
    g.add(altarIncenseGrp);
    [-0.07, 0, 0.07].forEach((ix, i) => {
      const st = put(altarIncenseGrp, new THREE.CylinderGeometry(0.011, 0.013, 0.52, 6), new THREE.MeshStandardMaterial({ color: 0x7c5a34, roughness: 0.85 }), ix, 0.26, (i - 1) * 0.05);
      st.rotation.z = (i - 1) * 0.06;
      put(altarIncenseGrp, new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false }), ix + (i - 1) * 0.016, 0.52, (i - 1) * 0.05);
    });
    {
      // 연기 — 향로 위에서 천천히 피어오른다 (월드 좌표 기준)
      const n = 34, pos = new Float32Array(n * 3), seed = [];
      const baseX = A.x + BZ, baseY = BY + 0.72, baseZ = A.z;
      for (let i = 0; i < n; i++) {
        seed.push({ t: Math.random(), sp: 0.16 + Math.random() * 0.2, x: (Math.random() - 0.5) * 0.08, z: (Math.random() - 0.5) * 0.08 });
        pos[i * 3] = baseX; pos[i * 3 + 1] = baseY; pos[i * 3 + 2] = baseZ;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({ map: texGlow, color: 0xe9e2d4, size: 0.42, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
      altarSmoke = new THREE.Points(geo, mat);
      altarSmoke.userData = { seed, base: { x: baseX, y: baseY, z: baseZ } };
      altarSmoke.frustumCulled = false;
      root.add(altarSmoke);
    }

    // 4) 꽃병 2기 (청자) — 왼쪽에 연꽃, 오른쪽에 국화를 올린다
    [-1, 1].forEach((sx) => {
      put(g, new THREE.CylinderGeometry(0.075, 0.12, 0.34, 14), new THREE.MeshStandardMaterial({ color: 0x5f9a8a, roughness: 0.3, metalness: 0.2, emissive: 0x102a24, emissiveIntensity: 0.2 }), sx * 0.98, 1.18, -0.08);
      put(g, new THREE.CylinderGeometry(0.11, 0.07, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x5f9a8a, roughness: 0.3, metalness: 0.2 }), sx * 0.98, 1.38, -0.08);
    });
    //  ① 연꽃다발 (왼쪽 꽃병)
    const lotusMat = new THREE.MeshStandardMaterial({ color: 0xff9ec6, roughness: 0.55, emissive: 0x5a2038, emissiveIntensity: 0.3 });
    const leafMatA = new THREE.MeshStandardMaterial({ color: 0x3f8d5a, roughness: 0.8, side: THREE.DoubleSide });
    altarLotusGrp = new THREE.Group();
    altarLotusGrp.position.set(-0.98, 1.42, -0.08);
    altarLotusGrp.visible = false;
    g.add(altarLotusGrp);
    [-0.09, 0, 0.1].forEach((lx, i) => {
      const hgt = 0.42 + (i === 1 ? 0.12 : 0);
      put(altarLotusGrp, new THREE.CylinderGeometry(0.014, 0.018, hgt, 6), leafMatA, lx, hgt / 2, (i - 1) * 0.04);
      const head = new THREE.Group();
      head.position.set(lx, hgt + 0.03, (i - 1) * 0.04);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.19, 5), lotusMat);
        pt.position.set(Math.cos(a) * 0.05, 0.06, Math.sin(a) * 0.05);
        pt.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
        head.add(pt);
      }
      const cen = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd85e, emissive: 0x6b4a10, emissiveIntensity: 0.4 }));
      cen.position.y = 0.08; head.add(cen);
      altarLotusGrp.add(head);
    });
    const lf = put(altarLotusGrp, new THREE.CircleGeometry(0.15, 12, 0.3, Math.PI * 2 - 0.6), leafMatA, 0.2, 0.2, 0.1);
    lf.rotation.set(-1.2, 0.4, 0.5);
    //  ② 국화다발 (오른쪽 꽃병)
    altarChrysGrp = new THREE.Group();
    altarChrysGrp.position.set(0.98, 1.42, -0.08);
    altarChrysGrp.visible = false;
    g.add(altarChrysGrp);
    const chrysCols = [0xffd45e, 0xfff1d0, 0xf2a23c];
    [[-0.1, 0.4], [0.02, 0.5], [0.11, 0.36]].forEach(([lx, hgt], i) => {
      put(altarChrysGrp, new THREE.CylinderGeometry(0.012, 0.016, hgt, 6), leafMatA, lx, hgt / 2, (i - 1) * 0.04);
      const fm = new THREE.MeshStandardMaterial({ color: chrysCols[i % 3], roughness: 0.6, emissive: 0x4a340c, emissiveIntensity: 0.28 });
      const head = new THREE.Group(); head.position.set(lx, hgt + 0.03, (i - 1) * 0.04);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd98a2a, roughness: 0.6 })));
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 5), fm);
        pt.scale.set(1.3, 0.6, 0.66);
        pt.position.set(Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075);
        pt.rotation.y = -a;
        head.add(pt);
      }
      altarChrysGrp.add(head);
    });

    // 5) 찻잔 올림대 — 작은 원목 쟁반 + 따뜻한 찻잔 (평소 감춤)
    put(g, new THREE.BoxGeometry(0.5, 0.05, 0.38), M.woodDark, 0.86, 1.03, 0.52);
    [[-0.2, 0.16], [0.2, 0.16], [-0.2, -0.16], [0.2, -0.16]].forEach(([lx, lz]) => put(g, new THREE.BoxGeometry(0.05, 0.05, 0.05), M.woodDark, 0.86 + lx, 0.9, 0.52 + lz).scale.set(0.5, 1, 0.5));
    altarTeaGrp = new THREE.Group();
    altarTeaGrp.position.set(0.86, 1.06, 0.52);
    altarTeaGrp.visible = false;
    g.add(altarTeaGrp);
    const saucer = put(altarTeaGrp, new THREE.CylinderGeometry(0.13, 0.12, 0.02, 16), porcelain, 0, 0.01, 0);
    saucer.scale.set(1, 1, 1);
    put(altarTeaGrp, new THREE.CylinderGeometry(0.085, 0.062, 0.11, 16), porcelain, 0, 0.075, 0);
    const tea = put(altarTeaGrp, new THREE.CircleGeometry(0.072, 16), new THREE.MeshStandardMaterial({ color: 0xcf9a3a, roughness: 0.25, emissive: 0x5a3a08, emissiveIntensity: 0.45 }), 0, 0.131, 0);
    tea.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2dc, transparent: true, opacity: 0, depthWrite: false }));
      st.position.set(0, 0.2 + i * 0.12, 0);
      st.userData = { phase: i / 3 };
      altarTeaGrp.add(st);
      altarSteam.push(st);
    }
    // 찻잔 온기 — 따뜻한 빛은 발광 재질로만 살짝 준다 (점광 추가 없이 성능 부담 최소화)

    // 6) 안내판 — drawBoardText 자동 맞춤 (1024px)
    makeBoardSign(A.sign.x, A.sign.z, A.sign.ry, 1.9, 1.3, (c, w, h) => {
      boardFrame(c, w, h, '#fbf0d2');
      drawBoardText(c, w, h, [
        { lines: ['🌿 야외 공양단'], size: 96, gap: 28 },
        { lines: ['향 올리기 · 꽃 올리기 · 차 올리기', '가까이 가서 누르면 공양단이 열립니다'], size: 46, lh: 1.42, gap: 20 },
        { lines: ['정성은 모두 부처님께 올라갑니다'], size: 36, color: '#3a2208' }
      ], { padX: 56, padY: 42 });
    }, 1.95);

    // 7) 터치 판정 — 공양단을 누르면 공양단 안내가 열린다
    const aHit = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 2.3), lanternHitMat);
    aHit.position.set(0, 1.2, 0.1);
    aHit.userData = { kind: 'altar', id: 'altar' };
    g.add(aHit); hitMeshes.push(aHit);
  }

  /* ══════════ v3.10.1 — 야외 공양단 뒤 포대화상(미륵보살 좌상) ══════════
     대표님이 보내주신 환하게 웃는 금빛 포대화상 사진(흰 배경 → 투명)으로 입체 릴리프를 모신다.
     · 앞면: 실사 사진(알파 매트 · 노멀맵)을 높이맵으로 살짝 부푼 입체 메쉬
     · 뒷면: 실루엣을 따라 도톰하게 부푼 금빛 볼륨 — 등·옆에서도 조각처럼 보인다
     · 좌대: 2단 화강암 단상 + 금빛 띠 + 연꽃잎 장식 (3D) · 머리 뒤 3D 금빛 두광
     로컬 좌표: y=0 땅 · 정면 +z(세계 +x · 공양단·참배객 쪽) · 좌대 위 y=daisTop 에서 앉아 있다. */
  const hoteiInfo = {
    group: null, relief: false, width: HOTEI.w, height: +HOTEI.h.toFixed(3),
    thickness: +(HOTEI.depthFront + HOTEI.depthBack).toFixed(2),
    x: HOTEI.x, z: HOTEI.z, dais: { top: HOTEI.daisTop, w: HOTEI.daisW, d: HOTEI.daisD }, halo: null
  };
  {
    const G = new THREE.Group();
    G.name = 'outdoorHoteiBuddha';
    G.position.set(HOTEI.x, 0, HOTEI.z);
    G.rotation.y = HOTEI.ry;
    root.add(G);
    hoteiInfo.group = G;
    const hAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };

    // 1) 3D 화강암 좌대 — 2단 기단 · 본체 · 상판 · 금빛 띠 · 연꽃잎 띠
    const DW = HOTEI.daisW, DD = HOTEI.daisD;
    const hStoneA = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.93 });
    hStoneA.map.wrapS = hStoneA.map.wrapT = THREE.RepeatWrapping; hStoneA.map.repeat.set(2.4, 1.4); hStoneA.map.needsUpdate = true;
    const hStoneB = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xdcd6c8 });
    hStoneB.map.wrapS = hStoneB.map.wrapT = THREE.RepeatWrapping; hStoneB.map.repeat.set(2.2, 0.5); hStoneB.map.needsUpdate = true;
    put(G, new THREE.BoxGeometry(DW + 0.42, 0.20, DD + 0.44), M.stonePlain, 0, 0.10, 0);
    put(G, new THREE.BoxGeometry(DW + 0.2, 0.16, DD + 0.22), M.stoneDark, 0, 0.28, 0);
    put(G, new THREE.BoxGeometry(DW, 0.50, DD), hStoneA, 0, 0.61, 0);
    makeInst(UNIT_BOX, M.gold, [
      { p: [0, 0.725, DD / 2 + 0.012], s: [DW - 0.32, 0.045, 0.03] },
      { p: [0, 0.49, DD / 2 + 0.012], s: [DW - 0.32, 0.03, 0.03] },
      { p: [DW / 2 + 0.012, 0.60, 0], s: [0.03, 0.28, DD - 0.32] },
      { p: [-DW / 2 - 0.012, 0.60, 0], s: [0.03, 0.28, DD - 0.32] }
    ], G);
    put(G, new THREE.BoxGeometry(DW + 0.24, 0.16, DD + 0.24), hStoneB, 0, 0.94, 0);
    put(G, new THREE.BoxGeometry(DW + 0.3, 0.04, DD + 0.3), M.stoneDark, 0, 1.04, 0);
    {
      const hp = [];
      const nFront = 10, spanF = DW + 0.1;
      for (let i = 0; i < nFront; i++) {
        const x = -spanF / 2 + (i + 0.5) * (spanF / nFront);
        hp.push({ p: [x, 0.935, DD / 2 + 0.126], r: [0.12, 0, 0], s: [0.36, 0.2, 0.1] });
      }
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const z = -(DD + 0.1) / 2 + (i + 0.5) * (DD + 0.1) / 5;
          hp.push({ p: [sx * (DW / 2 + 0.126), 0.935, z], r: [0.12, sx * Math.PI / 2, 0], s: [0.32, 0.18, 0.09] });
        }
      }
      makeInst(new THREE.SphereGeometry(0.5, 10, 8), lotusPetal, hp, G);
    }

    // 2) 금빛 포대화상 입체 릴리프 (좌대 위 y = daisTop)
    const STAT = { w: HOTEI.w, h: HOTEI.h, depthFront: HOTEI.depthFront, depthBack: HOTEI.depthBack };
    const photoMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.50, metalness: 0.24, envMapIntensity: 0.55,
      emissive: 0xffffff, emissiveIntensity: 0.34,
      alphaTest: 0.46, alphaToCoverage: false, side: THREE.FrontSide
    });
    const hLoader = new THREE.TextureLoader();
    hLoader.load(hAsset('assets/hotei-v3101.webp?v=3.18.3'), (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
      photoMat.map = tex; photoMat.emissiveMap = tex; photoMat.needsUpdate = true;
    }, undefined, () => {});
    hLoader.load(hAsset('assets/hotei-v3101-normal.webp?v=3.18.3'), (tex) => {
      tex.anisotropy = maxAniso;
      photoMat.normalMap = tex; photoMat.normalScale.set(1.0, 1.0); photoMat.needsUpdate = true;
    }, undefined, () => {});
    // 뒷면 금빛 볼륨 재질 — 등·옆모습을 금빛 조각처럼 보완
    const hBackMat = new THREE.MeshStandardMaterial({
      color: 0xb8903f, roughness: 0.52, metalness: 0.55, envMapIntensity: 0.6,
      emissive: 0x3a2808, emissiveIntensity: 0.42, side: THREE.DoubleSide
    });
    const buildHoteiRelief = (hm) => {
      const gw = hm.width, gh = hm.height, px = hm.data, n = gw * gh;
      const posF = new Float32Array(n * 3), posB = new Float32Array(n * 3), uvs = new Float32Array(n * 2);
      const al = new Float32Array(n);
      for (let j = 0; j < gh; j++) {
        const v = 1 - j / (gh - 1);
        for (let i = 0; i < gw; i++) {
          const k = j * gw + i, o = k * 4, u = i / (gw - 1);
          const x = (u - 0.5) * STAT.w, y = v * STAT.h;
          posF[k * 3] = x; posF[k * 3 + 1] = y; posF[k * 3 + 2] = (px[o] / 255) * STAT.depthFront;
          posB[k * 3] = x; posB[k * 3 + 1] = y; posB[k * 3 + 2] = -(px[o + 1] / 255) * STAT.depthBack - 0.02;
          uvs[k * 2] = u; uvs[k * 2 + 1] = v;
          al[k] = px[o + 3] / 255;
        }
      }
      const idxF = [], idxB = [];
      for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
        const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
        if (Math.max(al[a], al[b], al[c], al[d]) < 0.08) continue;
        idxF.push(a, c, b, b, c, d);   // 앞면(+z)
        if ((al[a] + al[b] + al[c] + al[d]) * 0.25 > 0.32) idxB.push(a, b, c, b, d, c);   // 뒷면(−z · 실루엣보다 한 칸 안쪽)
      }
      const mk = (pos, idx) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
        return g;
      };
      return { front: mk(posF, idxF), back: mk(posB, idxB) };
    };
    const statue = new THREE.Group();
    statue.name = 'hoteiStatue';
    statue.position.set(0, HOTEI.daisTop, 0);
    G.add(statue);
    const flatPhoto = new THREE.Mesh(new THREE.PlaneGeometry(STAT.w, STAT.h), photoMat);
    flatPhoto.name = 'hoteiFlatPhoto'; flatPhoto.position.set(0, STAT.h / 2, 0.001);
    statue.add(flatPhoto);
    const hHmImg = new Image();
    hHmImg.onload = () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = hHmImg.naturalWidth || hHmImg.width; cv.height = hHmImg.naturalHeight || hHmImg.height;
        const g2 = cv.getContext('2d', { willReadFrequently: true });
        g2.drawImage(hHmImg, 0, 0);
        const geo = buildHoteiRelief(g2.getImageData(0, 0, cv.width, cv.height));
        statue.remove(flatPhoto);
        const back = new THREE.Mesh(geo.back, hBackMat); back.name = 'hoteiBack'; back.castShadow = true;
        const front = new THREE.Mesh(geo.front, photoMat); front.name = 'hoteiFront';
        statue.add(back, front);
        hoteiInfo.relief = true;
      } catch (e) { /* 실패 시 평면 사진 유지 */ }
    };
    hHmImg.onerror = () => {};
    hHmImg.src = hAsset('assets/hotei-v3101-height.png?v=3.18.3');

    // 3) 머리 뒤 3D 금빛 두광 — 원광 테 2겹 + 은은한 빛무리
    const texHalo = canvasTex(256, 256, (g, w, h) => {
      const c0 = w / 2, R = w / 2;
      g.clearRect(0, 0, w, h);
      const rg = g.createRadialGradient(c0, c0, 6, c0, c0, R);
      rg.addColorStop(0, 'rgba(255,246,204,0.95)');
      rg.addColorStop(0.4, 'rgba(255,214,112,0.62)');
      rg.addColorStop(0.78, 'rgba(228,156,56,0.30)');
      rg.addColorStop(1, 'rgba(158,88,22,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(c0, c0, R, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        g.save(); g.translate(c0, c0); g.rotate(a);
        const gr = g.createLinearGradient(0, -R * 0.42, 0, -R * 0.96);
        gr.addColorStop(0, 'rgba(255,236,170,0.5)'); gr.addColorStop(1, 'rgba(255,214,120,0)');
        g.fillStyle = gr;
        g.beginPath(); g.moveTo(-R * 0.03, -R * 0.44); g.lineTo(R * 0.03, -R * 0.44); g.lineTo(R * 0.07, -R * 0.96); g.lineTo(-R * 0.07, -R * 0.96); g.closePath(); g.fill();
        g.restore();
      }
      [0.46, 0.8, 0.95].forEach((f, k) => {
        g.strokeStyle = k === 1 ? 'rgba(255,238,178,0.85)' : 'rgba(255,214,120,0.55)';
        g.lineWidth = k === 1 ? 5 : 3;
        g.beginPath(); g.arc(c0, c0, R * f, 0, Math.PI * 2); g.stroke();
      });
    });
    const hx = (HOTEI.headU - 0.5) * STAT.w, hy = HOTEI.headV * STAT.h;
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(HOTEI.haloR, 48),
      new THREE.MeshBasicMaterial({ map: texHalo, transparent: true, opacity: 0.94, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
    );
    halo.name = 'hoteiHalo'; halo.position.set(hx, hy, -0.24);
    statue.add(halo);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(HOTEI.haloR, 0.035, 8, 48), GOLD_L);
    haloRing.position.set(hx, hy, -0.21); statue.add(haloRing);
    const haloRing2 = new THREE.Mesh(new THREE.TorusGeometry(HOTEI.haloR * 0.86, 0.02, 8, 44), M.gold);
    haloRing2.position.set(hx, hy, -0.2); statue.add(haloRing2);
    hoteiInfo.halo = { localX: +hx.toFixed(3), localY: +hy.toFixed(3), r: HOTEI.haloR };
  }

  /* ── v3.10.1: 사찰 공양간 3D 연출 상태 — 연잎찻잔 · 공양 한 상 · 김 · 평온 파동(연잎) ── */
  const restFx = { active: false, kind: null, steamOn: false, peace: false, cupOnTable: true, spoonOnTable: true };
  let restTeaCupGrp = null, restMealGrp = null, restMealSpoon = null;
  const restSteam = [];            // 다과상 위 김 스프라이트 (restGroup 로컬)
  const restPetals = [];           // 쉼 연출 — 떠오르는 연잎·연꽃 잎 스프라이트 (월드)
  let restPeaceGlow = null, restPeaceT = 0;
  const RS_REST = restSeatWorld('rest');

  /* ── B) 사찰 공양간(다실·쉼터) — 산책로 오른편의 따뜻한 한옥 건물 + 툇마루 + 다과상 + 방석 ── */
  const restGroup = new THREE.Group();
  restGroup.name = 'templeRestHall';
  {
    const R = REST;
    const g = restGroup;
    g.position.set(R.x, 0, R.z);
    g.rotation.y = R.ry;
    root.add(g);

    const resWood = new THREE.MeshStandardMaterial({ color: 0x9a5a2e, roughness: 0.62 });
    const warmPaper = new THREE.MeshStandardMaterial({ color: 0xf7e2b0, roughness: 0.85, emissive: 0xffb45e, emissiveIntensity: 0.5 });

    // 1) 화강암 기단 + 원목 마루 + 툇마루 + 앞 디딤돌
    put(g, new THREE.BoxGeometry(6.1, 0.32, 4.3), M.stonePlain, 0, 0.16, 0.1);
    put(g, new THREE.BoxGeometry(6.26, 0.06, 4.46), M.stoneDark, 0, 0.35, 0.1);
    put(g, new THREE.BoxGeometry(5.5, 0.08, 3.5), M.woodFloor, 0, 0.42, 0);
    put(g, new THREE.BoxGeometry(5.7, 0.1, 1.2), M.woodFloor, 0, 0.44, 2.42);
    put(g, new THREE.BoxGeometry(5.7, 0.16, 0.12), M.woodDark, 0, 0.36, 3.0);
    [-2.4, 0, 2.4].forEach((sx) => put(g, new THREE.CylinderGeometry(0.16, 0.2, 0.36, 10), M.stonePlain, sx, 0.18, 2.88));
    put(g, new THREE.BoxGeometry(2.0, 0.18, 0.6), M.stoneDark, 0, 0.09, 3.32);

    // 2) 붉은 기둥 6기 + 주춧돌
    const colH = 2.36;
    [[-2.45, -1.72], [2.45, -1.72], [-2.45, 1.78], [-0.85, 1.78], [0.85, 1.78], [2.45, 1.78]].forEach(([cx, cz]) => {
      put(g, new THREE.CylinderGeometry(0.115, 0.14, colH, 10), M.woodRed, cx, 0.46 + colH / 2, cz);
      put(g, new THREE.CylinderGeometry(0.2, 0.24, 0.14, 10), M.stonePlain, cx, 0.5, cz);
    });

    // 3) 벽체 — 뒤·옆벽은 회벽 + 나무 틀, 앞은 다실로 트여 있다. 양옆에는 따뜻한 한지 창호
    const wallH = 1.95, wallY = 0.46 + wallH / 2;
    put(g, new THREE.BoxGeometry(5.2, wallH, 0.12), M.plaster, 0, wallY, -1.78);
    put(g, new THREE.BoxGeometry(5.3, 0.14, 0.2), M.woodDark, 0, 0.5, -1.78);
    put(g, new THREE.BoxGeometry(5.3, 0.14, 0.2), M.woodDark, 0, 0.46 + wallH - 0.07, -1.78);
    [-1, 1].forEach((sd) => {
      put(g, new THREE.BoxGeometry(0.12, wallH, 3.4), M.plaster, sd * 2.68, wallY, 0);
      put(g, new THREE.BoxGeometry(0.2, 0.14, 3.4), M.woodDark, sd * 2.68, 0.5, 0);
      put(g, new THREE.BoxGeometry(0.2, 0.14, 3.4), M.woodDark, sd * 2.68, 0.46 + wallH - 0.07, 0);
      // 한지 창호 (따뜻한 빛이 새어 나온다)
      put(g, new THREE.BoxGeometry(0.05, 0.9, 1.35), warmPaper, sd * 2.72, 1.42, 0.2);
      put(g, new THREE.BoxGeometry(0.08, 1.02, 0.08), M.woodDark, sd * 2.73, 1.42, 0.2 - 0.72);
      put(g, new THREE.BoxGeometry(0.08, 1.02, 0.08), M.woodDark, sd * 2.73, 1.42, 0.2 + 0.72);
      put(g, new THREE.BoxGeometry(0.08, 0.08, 1.5), M.woodDark, sd * 2.73, 1.42, 0.2);
      put(g, new THREE.BoxGeometry(0.07, 0.9, 0.05), M.woodDark, sd * 2.73, 1.42, 0.2);
      for (let k = -1; k <= 1; k++) {
        put(g, new THREE.BoxGeometry(0.07, wallH - 0.36, 0.07), M.woodDark, sd * 2.68, wallY, k * 1.05);
      }
    });
    // 앞면 낮은 난간(툇마루 안쪽 — 기둥 사이)
    [-1, 1].forEach((sd) => {
      put(g, new THREE.BoxGeometry(1.35, 0.09, 0.1), M.woodDark, sd * 1.65, 0.78, 1.78);
      put(g, new THREE.BoxGeometry(0.08, 0.34, 0.08), M.woodDark, sd * 1.1, 0.62, 1.78);
      put(g, new THREE.BoxGeometry(0.08, 0.34, 0.08), M.woodDark, sd * 2.2, 0.62, 1.78);
    });

    // 4) 단청 들보 · 평방 · 공포
    [-1, 1].forEach((sd) => {
      put(g, new THREE.BoxGeometry(5.4, 0.34, 0.22), M.dancheong, 0, 2.98, sd * 1.78);
      put(g, new THREE.BoxGeometry(5.7, 0.2, 0.3), M.woodDark, 0, 3.26, sd * 1.78);
    });
    [-1, 1].forEach((sd) => {
      put(g, new THREE.BoxGeometry(0.22, 0.34, 3.5), M.dancheong, sd * 2.45, 2.98, 0);
      put(g, new THREE.BoxGeometry(0.3, 0.2, 3.8), M.woodDark, sd * 2.45, 3.26, 0);
    });
    [-2.45, -0.85, 0.85, 2.45].forEach((cx) => put(g, new THREE.BoxGeometry(0.46, 0.24, 0.46), M.dancheong, cx, 3.46, 1.78));
    [-2.45, 2.45].forEach((cx) => put(g, new THREE.BoxGeometry(0.46, 0.24, 0.46), M.dancheong, cx, 3.46, -1.78));

    // 5) 맞배 기와지붕 (곡면 · 처마 물림 · 용마루 · 박공면) — 공양품점 양식
    const RGHX = 3.32, RGHW = 0.62, RGHD = 2.5, APEX = 4.42, EAVE = 3.34, LIFT = 0.36;
    const resRoofHalf = (sign) => {
      const su = 22, sv = 5, pos = [], uvs = [], idx = [];
      for (let iv = 0; iv <= sv; iv++) {
        const v = iv / sv;
        for (let iu = 0; iu <= su; iu++) {
          const u = (iu / su) * 2 - 1, ax = Math.abs(u);
          const x = u * (RGHX + RGHW * Math.pow(v, 0.9));
          const z = sign * (v * RGHD + ax * ax * 0.12 * v * v);
          let y = APEX - (APEX - EAVE) * Math.pow(v, 0.85);
          y += LIFT * Math.pow(ax, 2.4) * Math.pow(v, 2);
          pos.push(x, y, z); uvs.push((u * 0.5 + 0.5) * 4.0, v * 2.2);
        }
      }
      for (let iv = 0; iv < sv; iv++) for (let iu = 0; iu < su; iu++) {
        const a = iv * (su + 1) + iu, b = a + 1, c = a + (su + 1), d = c + 1;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      return geo;
    };
    const resEaveTrim = (sign) => {
      const su = 22, pos = [], idx = [];
      for (let iu = 0; iu <= su; iu++) {
        const u = (iu / su) * 2 - 1, ax = Math.abs(u);
        const x = u * (RGHX + RGHW);
        const z = sign * (RGHD + ax * ax * 0.12);
        const y = EAVE + LIFT * Math.pow(ax, 2.4);
        pos.push(x, y + 0.02, z, x, y - 0.22, z);
      }
      for (let iu = 0; iu < su; iu++) {
        const a = iu * 2, b = a + 1, c = a + 2, d = a + 3;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      return geo;
    };
    [1, -1].forEach((sign) => {
      const rf = new THREE.Mesh(resRoofHalf(sign), M.roof); rf.castShadow = true; rf.receiveShadow = true; g.add(rf);
      g.add(new THREE.Mesh(resEaveTrim(sign), M.eaveTrim));
    });
    put(g, new THREE.BoxGeometry(RGHX * 2 + 0.5, 0.24, 0.32), M.roofRidge, 0, APEX + 0.02, 0);
    put(g, new THREE.BoxGeometry(RGHX * 2 + 0.58, 0.08, 0.2), new THREE.MeshStandardMaterial({ color: 0x4c565c, roughness: 0.8 }), 0, APEX + 0.19, 0);
    [-1, 1].forEach((sx) => {
      const cm = put(g, new THREE.ConeGeometry(0.17, 0.44, 6), M.roofRidge, sx * (RGHX + 0.28), APEX + 0.17, 0);
      cm.rotation.z = -sx * 0.34;
    });
    put(g, new THREE.SphereGeometry(0.13, 12, 10), M.gold, 0, APEX + 0.28, 0);
    const gableMat2 = new THREE.MeshStandardMaterial({ color: 0xf0e6d0, roughness: 0.95, side: THREE.DoubleSide });
    [-1, 1].forEach((sx) => {
      const gx = sx * (RGHX - 0.04);
      const tri = new THREE.BufferGeometry();
      tri.setAttribute('position', new THREE.Float32BufferAttribute([gx, 3.12, -(RGHD - 0.06), gx, 3.12, RGHD - 0.06, gx, APEX - 0.04, 0], 3));
      tri.setIndex([0, 1, 2]); tri.computeVertexNormals();
      g.add(new THREE.Mesh(tri, gableMat2));
      put(g, new THREE.BoxGeometry(0.14, 0.2, RGHD * 2 - 0.12), M.woodRedDark, sx * (RGHX - 0.06), 3.16, 0);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), M.gold);
      disc.position.set(gx + sx * 0.07, 3.76, 0); disc.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(disc);
    });
    for (let i = 0; i < 14; i++) {
      const x = -3.1 + i * (6.2 / 13);
      [-1, 1].forEach((sd) => {
        const rf = put(g, new THREE.CylinderGeometry(0.045, 0.045, 0.95, 6), M.woodRedDark, x, 3.34, sd * 2.02);
        rf.rotation.x = sd * 1.05;
      });
    }

    // 6) 현판 「공양간」
    {
      const pg = new THREE.Group();
      pg.position.set(0, 2.72, 2.42); pg.rotation.x = 0.1; g.add(pg);
      put(pg, new THREE.BoxGeometry(2.3, 0.8, 0.08), M.woodRedDark, 0, 0, -0.04);
      const plqMat = new THREE.MeshStandardMaterial({ map: texPlaque('공양간'), roughness: 0.42, metalness: 0.45, emissive: 0x2a1a04, emissiveIntensity: 0.42 });
      const plq = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.62, 0.1), plqMat);
      plq.position.set(0, 0, 0.03); pg.add(plq);
      [-0.94, 0.94].forEach((hx) => put(pg, new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), M.woodDark, hx, 0.5, -0.02));
    }

    // 7) 처마 연등 2기 · 다실 안 연등 1기
    [-1, 1].forEach((sx, i) => {
      const lt = makeLantern(i ? 'gold' : 'pink', { isDefault: true });
      lt.group.position.set(sx * 2.0, 3.24, 2.18);
      lt.group.scale.setScalar(0.58);
      lt.group.children.forEach((ch) => { if (ch.isMesh && ch.material === lanternHitMat) ch.visible = false; });
      const hi = hitMeshes.indexOf(lt.hit);
      if (hi >= 0) hitMeshes.splice(hi, 1);
      g.add(lt.group);
    });
    {
      const lt = makeLantern('gold', { isDefault: true });
      lt.group.position.set(0, 2.62, 0.2);
      lt.group.scale.setScalar(0.62);
      lt.group.children.forEach((ch) => { if (ch.isMesh && ch.material === lanternHitMat) ch.visible = false; });
      const hi = hitMeshes.indexOf(lt.hit);
      if (hi >= 0) hitMeshes.splice(hi, 1);
      g.add(lt.group);
    }

    // 8) 다과상 (낮은 원목 상 + 약과·다식 접시 + 찻주전자) · 방석 4석 (마루 2 · 툇마루 2)
    put(g, new THREE.BoxGeometry(1.9, 0.1, 0.9), M.woodDark, 0, 0.84, 0.2);
    [[-0.8, -0.32], [0.8, -0.32], [-0.8, 0.72], [0.8, 0.72]].forEach(([lx, lz]) => put(g, new THREE.BoxGeometry(0.1, 0.34, 0.1), M.woodDark, lx, 0.63, 0.2 + lz - 0.2 + 0));
    //  ① 약과·다식 접시
    put(g, new THREE.CylinderGeometry(0.19, 0.16, 0.03, 18), porcelain, -0.45, 0.91, 0.2);
    [-0.07, 0, 0.07].forEach((dx, i) => {
      const yak = put(g, new THREE.BoxGeometry(0.09, 0.06, 0.07), new THREE.MeshStandardMaterial({ color: 0xc98a3a, roughness: 0.7, emissive: 0x3a2208, emissiveIntensity: 0.2 }), -0.45 + dx, 0.955, 0.2 + (i - 1) * 0.04);
      yak.rotation.y = i * 0.5;
    });
    put(g, new THREE.CylinderGeometry(0.17, 0.14, 0.03, 18), porcelain, 0.0, 0.91, 0.2);
    [[0xd98cb0, -0.05], [0x8fbf6a, 0.04], [0xe6c25a, 0.0]].forEach(([col, dx], i) => {
      put(g, new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }), dx, 0.965, 0.2 + (i - 1) * 0.06);
    });
    //  ② 찻주전자 + 잔
    {
      const tp = new THREE.Group(); tp.position.set(0.5, 0.95, 0.18); g.add(tp);
      const body = put(tp, new THREE.SphereGeometry(0.14, 14, 10), new THREE.MeshStandardMaterial({ color: 0x6f8f7a, roughness: 0.35, metalness: 0.15, emissive: 0x102a20, emissiveIntensity: 0.2 }), 0, 0.12, 0);
      body.scale.set(1, 0.85, 1);
      put(tp, new THREE.CylinderGeometry(0.05, 0.07, 0.05, 10), new THREE.MeshStandardMaterial({ color: 0x6f8f7a, roughness: 0.35 }), 0, 0.25, 0);
      const spout = put(tp, new THREE.CylinderGeometry(0.02, 0.035, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x6f8f7a, roughness: 0.35 }), 0.17, 0.15, 0);
      spout.rotation.z = -0.9;
      const hd = put(tp, new THREE.TorusGeometry(0.08, 0.02, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x6f8f7a, roughness: 0.35 }), -0.14, 0.14, 0);
      hd.rotation.z = Math.PI / 2;
      put(tp, new THREE.CylinderGeometry(0.055, 0.04, 0.07, 12), porcelain, 0.1, 0.04, 0.22);
    }
    //  ③ 방석 — 다과상 앞 1석(연잎차·공양 자리 · v3.10.1: 상 앞쪽으로 옮겨 앉기 좋게) · 툇마루 2석(쉼터 자리)
    const cushCols = [0x9e2f2b, 0x2f5f8f];
    [[REST_SEATS.tea.lx, 0.46, REST_SEATS.tea.lz], [-1.55, 0.49, 2.42], [1.55, 0.49, 2.42]].forEach(([cx, cy, cz], i) => {
      put(g, new THREE.CylinderGeometry(0.3, 0.32, 0.08, 18), new THREE.MeshStandardMaterial({ color: cushCols[i % 2], roughness: 0.85 }), cx, cy + 0.03, cz);
      put(g, new THREE.CylinderGeometry(0.04, 0.04, 0.02, 10), M.gold, cx, cy + 0.08, cz);
    });
    //  ④ 툇마루 작은 다기 쟁반
    put(g, new THREE.BoxGeometry(0.46, 0.04, 0.34), M.woodDark, 0, 0.51, 2.72);
    put(g, new THREE.CylinderGeometry(0.06, 0.045, 0.08, 12), porcelain, -0.1, 0.57, 2.72);
    put(g, new THREE.CylinderGeometry(0.06, 0.045, 0.08, 12), porcelain, 0.1, 0.57, 2.72);

    //  v3.10.1) 3D 연출 소품 — ① 연잎찻잔(다과상) ② 공양 한 상(밥그릇·국그릇·수저) ③ 따뜻한 김
    const TY = 0.892;                        // 다과상 상판 윗면
    //  ① 연잎찻잔 — 방석 바로 앞 다과상 위에 놓인 잔 (차를 마시는 동안 손으로 옮겨 간다)
    restTeaCupGrp = new THREE.Group();
    restTeaCupGrp.name = 'rest-tea-cup';
    restTeaCupGrp.position.set(-0.12, TY, 0.52);
    restTeaCupGrp.visible = false;
    g.add(restTeaCupGrp);
    {
      const leafT = new THREE.MeshStandardMaterial({ color: 0x4f9a5e, roughness: 0.6, emissive: 0x123a1c, emissiveIntensity: 0.25, side: THREE.DoubleSide });
      const lf = put(restTeaCupGrp, new THREE.CircleGeometry(0.135, 20), leafT, 0, 0.014, 0);
      lf.rotation.x = -Math.PI / 2;
      put(restTeaCupGrp, new THREE.CylinderGeometry(0.072, 0.05, 0.095, 18), porcelain, 0, 0.064, 0);
      const rim = put(restTeaCupGrp, new THREE.TorusGeometry(0.07, 0.008, 6, 20), porcelain, 0, 0.112, 0);
      rim.rotation.x = Math.PI / 2;
      const surf = put(restTeaCupGrp, new THREE.CircleGeometry(0.062, 18), new THREE.MeshStandardMaterial({ color: 0xa9c45e, roughness: 0.25, emissive: 0x4a6a1a, emissiveIntensity: 0.5 }), 0, 0.104, 0);
      surf.rotation.x = -Math.PI / 2;
    }
    //  ② 공양 한 상 — 원목 쟁반 + 밥그릇(흰 쌀밥) + 국그릇(맑은 국) + 나물 반찬 + 수저(숟가락·젓가락)
    restMealGrp = new THREE.Group();
    restMealGrp.name = 'rest-meal-set';
    restMealGrp.position.set(0.24, TY, 0.44);
    restMealGrp.visible = false;
    g.add(restMealGrp);
    {
      const trayM = new THREE.MeshStandardMaterial({ color: 0x7a4a24, roughness: 0.6 });
      put(restMealGrp, new THREE.BoxGeometry(0.68, 0.028, 0.44), trayM, 0, 0.014, 0);
      // 밥그릇 + 흰 쌀밥
      put(restMealGrp, new THREE.CylinderGeometry(0.106, 0.076, 0.082, 20), porcelain, -0.17, 0.068, -0.03);
      const rice = put(restMealGrp, new THREE.SphereGeometry(0.09, 16, 10), new THREE.MeshStandardMaterial({ color: 0xfbf6e8, roughness: 0.9, emissive: 0x3a3424, emissiveIntensity: 0.2 }), -0.17, 0.108, -0.03);
      rice.scale.set(1, 0.42, 1);
      // 국그릇 + 맑은 국
      put(restMealGrp, new THREE.CylinderGeometry(0.088, 0.066, 0.064, 20), porcelain, 0.15, 0.06, -0.04);
      const soup = put(restMealGrp, new THREE.CircleGeometry(0.078, 18), new THREE.MeshStandardMaterial({ color: 0xc9964a, roughness: 0.3, emissive: 0x5a3c10, emissiveIntensity: 0.35 }), 0.15, 0.093, -0.04);
      soup.rotation.x = -Math.PI / 2;
      // 나물 반찬 접시
      put(restMealGrp, new THREE.CylinderGeometry(0.062, 0.05, 0.022, 16), porcelain, 0.02, 0.04, -0.125);
      const namul = put(restMealGrp, new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5c9a4a, roughness: 0.85, flatShading: true }), 0.02, 0.056, -0.125);
      namul.scale.set(1, 0.45, 1);
      // 수저 — 숟가락(쟁반 앞쪽) + 젓가락 두 짝
      restMealSpoon = new THREE.Group();
      restMealSpoon.position.set(0.075, 0.04, 0.045);
      restMealGrp.add(restMealSpoon);
      put(restMealSpoon, new THREE.CylinderGeometry(0.008, 0.011, 0.15, 6), trayM, 0, 0, 0.075).rotation.x = Math.PI / 2;
      const spb = put(restMealSpoon, new THREE.SphereGeometry(0.034, 10, 8), trayM, 0, 0.004, 0.16);
      spb.scale.set(0.95, 0.4, 1.3);
      [-0.175, -0.15].forEach((cx) => put(restMealGrp, new THREE.CylinderGeometry(0.005, 0.006, 0.17, 5), trayM, cx, 0.04, 0.115).rotation.x = Math.PI / 2);
    }
    //  ③ 따뜻한 김 — 다과상 위로 모락모락 (스프라이트 파티클 · 연출 중에만 보인다)
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xfff4e4, transparent: true, opacity: 0, depthWrite: false }));
      sp.position.set(0.06, TY + 0.1, 0.46);
      sp.scale.setScalar(0.15);
      sp.visible = false;
      sp.userData = { phase: i / 12, ox: (Math.random() - 0.5) * 0.12, oz: (Math.random() - 0.5) * 0.1, sp: 0.34 + Math.random() * 0.16, sw: Math.random() * 6.28 };
      g.add(sp);
      restSteam.push(sp);
    }

    // 9) 따뜻한 다실 조명 (실내 은은한 등불 빛)
    const rl = new THREE.PointLight(0xffbe6e, 16, 8.5, 2);
    rl.position.set(0, 2.3, 0.3);
    g.add(rl);

    // 10) 안내판 — drawBoardText 자동 맞춤
    makeBoardSign(R.sign.x, R.sign.z, R.sign.ry, 2.0, 1.35, (c, w, h) => {
      boardFrame(c, w, h, '#fbf0d2');
      drawBoardText(c, w, h, [
        { lines: ['🍵 사찰 공양간'], size: 96, gap: 26 },
        { lines: ['연잎차 마시기 · 공양 한 그릇 나누기', '잠시 쉬어가기 — 마음의 쉼터', '가까이 가서 누르면 공양간이 열립니다'], size: 42, lh: 1.44, gap: 18 },
        { lines: ['따뜻한 차 한 잔에 마음을 쉬어 가세요'], size: 34, color: '#3a2208' }
      ], { padX: 54, padY: 42 });
    }, 1.95);

    // 11) 건물 터치 판정 — 누르면 공양간 안내가 열린다
    const rHit = new THREE.Mesh(new THREE.BoxGeometry(6.0, 4.2, 4.8), lanternHitMat);
    rHit.position.set(0, 2.0, 0.35);
    rHit.userData = { kind: 'rest', id: 'rest' };
    g.add(rHit); hitMeshes.push(rHit);
  }

  /* v3.10.1 — 공양간 '잠시 쉬어가기' 평온 이펙트: 은은한 빛무리 + 떠오르는 연잎·연꽃 잎 (툇마루 자리 주변 · 월드 좌표) */
  const restPetalTex = canvasTex(64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.save(); c.translate(32, 32); c.rotate(-0.5);
    const gr = c.createLinearGradient(-18, 0, 18, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.98)'); gr.addColorStop(1, 'rgba(255,255,255,0.55)');
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(0, -27); c.quadraticCurveTo(21, -4, 0, 27); c.quadraticCurveTo(-21, -4, 0, -27); c.fill();
    c.restore();
  });
  {
    restPeaceGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xb8f2c4, transparent: true, opacity: 0, depthWrite: false }));
    restPeaceGlow.position.set(RS_REST.x, 1.28, RS_REST.z);
    restPeaceGlow.scale.setScalar(2.0);
    restPeaceGlow.visible = false;
    root.add(restPeaceGlow);
    for (let i = 0; i < 14; i++) {
      const pm = new THREE.SpriteMaterial({ map: restPetalTex, color: i % 3 === 0 ? 0xff6fa4 : (i % 3 === 1 ? 0x3fbc6a : 0xffb43c), transparent: true, opacity: 0, depthWrite: false });
      const sp = new THREE.Sprite(pm);
      sp.visible = false;
      sp.userData = { ang: (i / 14) * Math.PI * 2, rad: 0.46 + (i % 4) * 0.1, sp: 0.24 + (i % 5) * 0.04, phase: i / 14, sw: 0.5 + (i % 3) * 0.2 };
      root.add(sp);
      restPetals.push(sp);
    }
  }

  /* v3.10.1 — 공양간 연출 3D 반영 API */
  function showRestAction(kind) {
    restFx.active = true; restFx.kind = kind;
    restFx.steamOn = (kind === 'tea' || kind === 'bowl');
    restFx.peace = (kind === 'rest');
    restFx.cupOnTable = true; restFx.spoonOnTable = true;
    if (restTeaCupGrp) restTeaCupGrp.visible = (kind === 'tea');
    if (restMealGrp) restMealGrp.visible = (kind === 'bowl');
    if (restMealSpoon) restMealSpoon.visible = (kind === 'bowl');
    restPeaceT = 0;
    return { ...restFx };
  }
  function hideRestAction() {
    restFx.active = false; restFx.kind = null; restFx.steamOn = false; restFx.peace = false;
    if (restTeaCupGrp) restTeaCupGrp.visible = false;
    if (restMealGrp) restMealGrp.visible = false;
    for (const sp of restSteam) { sp.visible = false; sp.material.opacity = 0; }
    if (restPeaceGlow) restPeaceGlow.visible = false;
    for (const sp of restPetals) { sp.visible = false; sp.material.opacity = 0; }
    return { ...restFx };
  }
  function setRestHandCup(onTable) {
    restFx.cupOnTable = !!onTable;
    if (restTeaCupGrp) restTeaCupGrp.visible = !!onTable && restFx.kind === 'tea' && restFx.active;
    return restFx.cupOnTable;
  }
  function setRestHandSpoon(onTable) {
    restFx.spoonOnTable = !!onTable;
    if (restMealSpoon) restMealSpoon.visible = !!onTable && restFx.kind === 'bowl' && restFx.active;
    return restFx.spoonOnTable;
  }
  function pulseRestPeace() {
    if (restFx.peace) restPeaceT = 0;
  }

  /* ── C) 광장 공동 발원석 — 앞마당 한가운데의 원형 연꽃 문양 석판 ──
     v3.14.5: 원판 둘레에 금동(청동 금빛) 링 테두리 · 화강암 띠 · 등 간격 지중 무드등 12기를 바닥에 낮게 매립(충돌 박스 없음).
     밤이 되면 연꽃 만다라 문양 자체(emissiveMap)와 무드등 렌즈 · 바닥 빛 고리 · 빛망울이 은은한 금빛으로 살아난다. */
  const vowGroup = new THREE.Group();
  vowGroup.name = 'vowStone';
  {
    const V = VOW_SPOT;
    const g = vowGroup;
    g.position.set(V.x, 0.012, V.z);
    root.add(g);
    const R_DISC = V.r + 0.15;                                   // 1.70 — 원판 지오메트리 반지름 (그려진 돌 원반은 ~1.634)
    const R_BEZEL = 1.655, R_BAND_IN = 1.695, R_BAND_OUT = 2.135; // 금동 베젤 · 화강암 띠 · 바깥 금동 테두리
    const R_LAMP = 1.915, N_LAMP = 12;                            // 지중 무드등 12기 (화강암 띠 한가운데 · 30° 간격)

    /* 연꽃 만다라 도안 — 낮(바탕) 과 밤(발광 emissiveMap) 두 장을 같은 도안으로 그린다 */
    const drawMandala = (c, w, h, glow) => {
      const cx = w / 2, cy = h / 2, S = w / 512;   // 512 기준 도안을 캔버스 크기에 맞춰 확대
      const P = glow ? {
        rim: 'rgba(255,206,124,0.40)', rimW: 22,
        ringOut: '#ffcf78', ringMid: 'rgba(255,196,96,0.40)', ringIn: '#ffd88c',
        petalLine: '#ffd481', petalFill: 'rgba(255,166,64,0.34)', vein: 'rgba(255,214,140,0.6)',
        flowerA: 'rgba(255,198,105,0.96)', flowerB: 'rgba(255,226,158,0.96)', flowerRim: 'rgba(255,244,208,0.65)',
        dot: '#fff1c0', dotHi: '#ffffff', text: 'rgba(255,208,126,0.88)'
      } : {
        rim: '#9a8a5e', rimW: 8,
        ringOut: '#c9a75e', ringMid: 'rgba(201,167,94,0.55)', ringIn: '#c9a75e',
        petalLine: '#b3903f', petalFill: 'rgba(217,178,94,0.28)', vein: 'rgba(179,144,63,0.5)',
        flowerA: 'rgba(255,190,120,0.9)', flowerB: 'rgba(255,215,140,0.9)', flowerRim: 'rgba(255,240,200,0.55)',
        dot: '#e6b048', dotHi: '#ffefc0', text: '#5a3f12'
      };
      if (!glow) {
        // 바탕 돌 원반 + 돌결 점묵(고정 시드 — 매번 같은 결)
        c.fillStyle = 'rgba(206,196,172,0.94)';
        c.beginPath(); c.arc(cx, cy, 246 * S, 0, Math.PI * 2); c.fill();
        let sd = 20261221;
        const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
        for (let i = 0; i < 380; i++) {
          const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 240 * S;
          c.fillStyle = rnd() < 0.5 ? 'rgba(255,250,236,0.10)' : 'rgba(116,102,72,0.10)';
          c.beginPath(); c.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, (0.8 + rnd() * 2.4) * S / 2, 0, Math.PI * 2); c.fill();
        }
        const grd = c.createRadialGradient(cx, cy, 40 * S, cx, cy, 248 * S);
        grd.addColorStop(0, 'rgba(255,246,220,0.34)'); grd.addColorStop(0.62, 'rgba(255,240,205,0.05)'); grd.addColorStop(1, 'rgba(86,72,42,0.18)');
        c.fillStyle = grd; c.beginPath(); c.arc(cx, cy, 246 * S, 0, Math.PI * 2); c.fill();
      }
      // 바깥 테두리 · 금빛 동심원 2겹 + 가는 장식 원
      c.strokeStyle = P.rim; c.lineWidth = P.rimW * S;
      c.beginPath(); c.arc(cx, cy, 240 * S, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = P.ringMid; c.lineWidth = 3 * S;
      c.beginPath(); c.arc(cx, cy, 228 * S, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = P.ringOut; c.lineWidth = 5 * S;
      c.beginPath(); c.arc(cx, cy, 214 * S, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = P.ringIn; c.lineWidth = 5 * S;
      c.beginPath(); c.arc(cx, cy, 118 * S, 0, Math.PI * 2); c.stroke();
      // 8장 연꽃잎 문양 + 잎맥 + 잎 사이 금빛 꽃술점
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        c.save(); c.translate(cx + Math.cos(a) * 166 * S, cy + Math.sin(a) * 166 * S); c.rotate(a + Math.PI / 2);
        c.strokeStyle = P.petalLine; c.lineWidth = 5 * S;
        c.beginPath(); c.moveTo(0, -58 * S); c.quadraticCurveTo(44 * S, -14 * S, 0, 58 * S); c.quadraticCurveTo(-44 * S, -14 * S, 0, -58 * S); c.stroke();
        c.fillStyle = P.petalFill; c.fill();
        c.strokeStyle = P.vein; c.lineWidth = 2 * S;
        c.beginPath(); c.moveTo(0, -40 * S); c.lineTo(0, 40 * S); c.stroke();
        c.restore();
        const a2 = a + Math.PI / 8;
        c.fillStyle = P.petalLine;
        c.beginPath(); c.arc(cx + Math.cos(a2) * 154 * S, cy + Math.sin(a2) * 154 * S, 5 * S, 0, Math.PI * 2); c.fill();
      }
      // 가운데 소원 연꽃 (8잎)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        c.save(); c.translate(cx, cy); c.rotate(a);
        c.fillStyle = i % 2 ? P.flowerA : P.flowerB;
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(30 * S, -46 * S, 0, -94 * S); c.quadraticCurveTo(-30 * S, -46 * S, 0, 0); c.fill();
        c.restore();
      }
      c.strokeStyle = P.flowerRim; c.lineWidth = 3 * S;
      c.beginPath(); c.arc(cx, cy, 34 * S, 0, Math.PI * 2); c.stroke();
      c.fillStyle = P.dot; c.beginPath(); c.arc(cx, cy, 18 * S, 0, Math.PI * 2); c.fill();
      c.fillStyle = P.dotHi; c.beginPath(); c.arc(cx, cy, 7 * S, 0, Math.PI * 2); c.fill();
      // 테두리 글자
      c.fillStyle = P.text; c.font = `700 ${30 * S}px "TempleSerif", "Noto Serif KR", serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('광장 공동 발원', cx, cy + 228 * S - 8 * S);
    };
    const SZ = 1024;
    const texMandala = canvasTex(SZ, SZ, (c, w, h) => drawMandala(c, w, h, false));
    const texMandalaEm = canvasTex(SZ, SZ, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); drawMandala(c, w, h, true); });
    const discMat = new THREE.MeshStandardMaterial({
      map: texMandala, emissiveMap: texMandalaEm, emissive: 0x2a1e08, emissiveIntensity: 0.22,
      transparent: true, roughness: 0.84, metalness: 0.05
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R_DISC, 72), discMat);
    disc.name = 'vowMandala';
    disc.rotation.x = -Math.PI / 2;
    g.add(disc);

    // 금동(청동 금빛) 테두리 재질 — 낮에는 고급스러운 금동, 밤에는 은은히 금빛으로 빛난다
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 0.86, roughness: 0.30, emissive: 0x2e1e08, emissiveIntensity: 0.32 });
    // 화강암(흑운모) 띠 — 지중 무드등이 박히는 납작한 석재 띠 (마당 바닥보다 한 톤 어두운 고급 석재)
    const bandInnerRatio = R_BAND_IN / R_BAND_OUT;
    const texBand = canvasTex(1024, 1024, (c, w, h) => {
      const cx = w / 2, cy = h / 2, RO = 512, RI = RO * bandInnerRatio;
      c.clearRect(0, 0, w, h);
      c.save();
      c.beginPath(); c.arc(cx, cy, RO, 0, Math.PI * 2); c.arc(cx, cy, RI, 0, Math.PI * 2, true); c.closePath(); c.clip();
      c.fillStyle = '#807a6e'; c.fillRect(0, 0, w, h);
      let sd = 424242;
      const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
      for (let i = 0; i < 6000; i++) {
        const a = rnd() * Math.PI * 2, rr = (bandInnerRatio * 0.94 + rnd() * (1.02 - bandInnerRatio * 0.94)) * RO;
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, s = 0.6 + rnd() * 2.4;
        const q = rnd();
        c.fillStyle = q < 0.4 ? 'rgba(206,200,186,0.34)' : (q < 0.78 ? 'rgba(44,40,34,0.40)' : 'rgba(176,150,102,0.30)');
        c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill();
      }
      // 방사형 홈 24개 — 연꽃잎 띠처럼 보이도록 반투명 음각
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + Math.PI / 24;
        c.strokeStyle = 'rgba(28,24,18,0.55)'; c.lineWidth = 3.5;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * RI, cy + Math.sin(a) * RI); c.lineTo(cx + Math.cos(a) * RO, cy + Math.sin(a) * RO); c.stroke();
        c.strokeStyle = 'rgba(255,246,224,0.16)'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(cx + Math.cos(a + 0.012) * RI, cy + Math.sin(a + 0.012) * RI); c.lineTo(cx + Math.cos(a + 0.012) * RO, cy + Math.sin(a + 0.012) * RO); c.stroke();
      }
      // 안쪽·바깥쪽 둥근 음각 홈
      c.strokeStyle = 'rgba(24,20,14,0.5)'; c.lineWidth = 3;
      [RI + 8, RO - 8].forEach((r) => { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); });
      c.restore();
    });
    const bandMat = new THREE.MeshStandardMaterial({ map: texBand, roughness: 0.9, metalness: 0.08, emissive: 0x000000, emissiveIntensity: 0 });
    const band = new THREE.Mesh(new THREE.RingGeometry(R_BAND_IN, R_BAND_OUT, 96, 1), bandMat);
    band.name = 'vowLampBand';
    band.rotation.x = -Math.PI / 2; band.position.y = 0.004;
    band.receiveShadow = true;
    g.add(band);

    // 금동 테두리 링 3겹 — 원판 베젤 · 안쪽 가는 금선 · 바깥 테두리
    const mkVowRing = (r, tube, y) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 96), goldMat);
      m.rotation.x = Math.PI / 2; m.position.y = y; g.add(m);
      return m;
    };
    mkVowRing(R_BEZEL, 0.040, 0.006);              // 원판-띠 사이 금동 베젤
    mkVowRing(R_BAND_IN + 0.024, 0.014, 0.005);    // 띠 안쪽 가는 금선
    mkVowRing(R_BAND_OUT - 0.010, 0.030, 0.005);   // 바깥 금동 테두리

    // 12기 지중 무드등 — 바닥에 낮게 매립 (최고 높이 ~6cm · 충돌 박스 없음 · 걸림 없음)
    const texLens = canvasTex(256, 256, (c, w, h) => {
      const cx = w / 2, cy = h / 2;
      const gr = c.createRadialGradient(cx, cy, 4, cx, cy, 126);
      gr.addColorStop(0, '#fff4d2'); gr.addColorStop(0.42, '#ffdc96'); gr.addColorStop(0.8, '#c89a4a'); gr.addColorStop(1, '#6b5327');
      c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 126, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(90,62,22,0.55)'; c.lineWidth = 4;
      [44, 84, 118].forEach((r) => { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); c.lineTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118); c.stroke();
      }
      c.fillStyle = '#fff6da'; c.beginPath(); c.arc(cx, cy, 16, 0, Math.PI * 2); c.fill();
    });
    const lampHousingMat = new THREE.MeshStandardMaterial({ color: 0x2b2723, roughness: 0.44, metalness: 0.8, emissive: 0x1a120a, emissiveIntensity: 0.34 });
    const lampBrassMat = new THREE.MeshStandardMaterial({ color: 0xb98a45, roughness: 0.32, metalness: 0.84, emissive: 0x3a2608, emissiveIntensity: 0.42 });
    const lensMat = new THREE.MeshStandardMaterial({ map: texLens, roughness: 0.28, metalness: 0.24, emissive: 0x000000, emissiveIntensity: 0 });
    const lampPos = [];
    for (let i = 0; i < N_LAMP; i++) {
      const a = (i / N_LAMP) * Math.PI * 2 + Math.PI / 12;   // 15° 오프셋 — 남북 통행로 정중앙을 비켜 좌우 대칭
      lampPos.push([Math.cos(a) * R_LAMP, Math.sin(a) * R_LAMP]);
    }
    const housingI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.150, 0.165, 0.026, 20), lampHousingMat, N_LAMP);
    const bezelGeo = new THREE.TorusGeometry(0.150, 0.020, 8, 24); bezelGeo.rotateX(Math.PI / 2);
    const bezelI = new THREE.InstancedMesh(bezelGeo, lampBrassMat, N_LAMP);
    const lensGeo = new THREE.CircleGeometry(0.128, 24); lensGeo.rotateX(-Math.PI / 2);
    const lensI = new THREE.InstancedMesh(lensGeo, lensMat, N_LAMP);
    const _vm = new THREE.Matrix4(), _vp = new THREE.Vector3(), _vq = new THREE.Quaternion(), _vs = new THREE.Vector3(1, 1, 1);
    lampPos.forEach(([lx, lz], i) => {
      _vp.set(lx, 0.018, lz); _vm.compose(_vp, _vq, _vs); housingI.setMatrixAt(i, _vm);
      _vp.set(lx, 0.031, lz); _vm.compose(_vp, _vq, _vs); bezelI.setMatrixAt(i, _vm);
      _vp.set(lx, 0.034, lz); _vm.compose(_vp, _vq, _vs); lensI.setMatrixAt(i, _vm);
    });
    [housingI, bezelI, lensI].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; g.add(m); });

    // 야간 경관조명 구역에서 참조할 재질·위치 (v3.14.5 원판 무드등)
    g.userData.mood = { discMat, goldMat, bandMat, lensMat, lampPos, R_DISC, R_BEZEL, R_BAND_IN, R_BAND_OUT, R_LAMP, N_LAMP };

    const vHit = new THREE.Mesh(new THREE.CylinderGeometry(V.r, V.r, 0.3, 24), lanternHitMat);
    vHit.position.y = 0.15;
    vHit.userData = { kind: 'vow', id: 'vow' };
    g.add(vHit); hitMeshes.push(vHit);
  }

  /* ── D) 공동 이벤트 3D 효과 — 금빛 파동(합동 타종) · 소원등(함께 띄우기) · 발원 빛망울 ── */
  const bellWaves = [];
  {
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.0, 56), new THREE.MeshBasicMaterial({ color: 0xffd57a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.visible = false;
      ring.userData = { t: 99, delay: 0, dur: 2.0, sx: 1, sz: 1 };
      root.add(ring);
      bellWaves.push(ring);
    }
  }
  const skyLanterns = [];
  {
    for (let i = 0; i < 10; i++) {
      const grp = new THREE.Group();
      const matL = new THREE.MeshStandardMaterial({ color: 0xffcf8a, emissive: 0xff8c2a, emissiveIntensity: 1.0, roughness: 0.7, transparent: true, opacity: 0 });
      const matR = new THREE.MeshStandardMaterial({ color: 0x9a5a2e, roughness: 0.8, transparent: true, opacity: 0 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 12, 1, true), matL);
      body.position.y = 0.25; grp.add(body);
      const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 6, 18), matR); topRim.rotation.x = Math.PI / 2; topRim.position.y = 0.5; grp.add(topRim);
      const botRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 6, 18), matR); botRim.rotation.x = Math.PI / 2; botRim.position.y = 0.01; grp.add(botRim);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2c2, transparent: true, opacity: 0, toneMapped: false }));
      flame.position.y = 0.12; grp.add(flame);
      const sprMat = new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const spr = new THREE.Sprite(sprMat);
      spr.scale.set(2.2, 0.55, 1); spr.position.y = 0.95; grp.add(spr);
      grp.visible = false;
      grp.userData = { t: 99, dur: 9.5, x: 0, z: 0, y0: 0, sway: 0, mats: [matL, matR], flameMat: flame.material, sprMat, tex: null, active: false };
      root.add(grp);
      skyLanterns.push(grp);
    }
  }
  const vowBursts = [];
  {
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.14, 48), new THREE.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2; ring.visible = false;
      ring.userData = { t: 99, dur: 2.2 };
      root.add(ring);
      const sprMat = new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const spr = new THREE.Sprite(sprMat);
      spr.scale.set(3.4, 0.9, 1); spr.visible = false;
      spr.userData = { t: 99, dur: 6.5, tex: null };
      root.add(spr);
      vowBursts.push({ ring, spr });
    }
  }
  /* v3.11.0 — 광장 공동 발원 연출: 발원석 위로 피어올라 광장 하늘로 떠오르는 금빛 연꽃잎 18장 + 빛기둥 */
  const vowRise = { t: 99, dur: 3.8, seed: [], petals: null, petalMat: null, beam: null, beamMat: null };
  {
    vowRise.petalMat = new THREE.MeshBasicMaterial({ color: 0xffd67a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const pInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), vowRise.petalMat, 18);
    pInst.visible = false; pInst.frustumCulled = false; pInst.name = 'vowPetals';
    const z0 = new THREE.Matrix4().makeScale(0, 0, 0);
    vowRise.zeroM = z0;
    for (let i = 0; i < 18; i++) {
      pInst.setMatrixAt(i, z0);
      vowRise.seed.push({ a: (i / 18) * Math.PI * 2 + (i % 3) * 0.5, r: 0.55 + (i % 4) * 0.26, delay: (i % 5) * 0.16, spin: (i % 2 ? 1 : -1) * (0.7 + (i % 3) * 0.25), up: 0.7 + (i % 4) * 0.16, s: 0.9 + (i % 3) * 0.22 });
    }
    pInst.instanceMatrix.needsUpdate = true;
    root.add(pInst);
    vowRise.petals = pInst;
    vowRise.beamMat = new THREE.MeshBasicMaterial({ map: texBeam, color: 0xffd98a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 5.6, 20, 1, true), vowRise.beamMat);
    beam.position.set(VOW_SPOT.x, 0.4 + 2.8, VOW_SPOT.z); beam.visible = false; beam.name = 'vowBeam';
    root.add(beam);
    vowRise.beam = beam;
  }
  let skyNext = 0, vowNext = 0, waveNext = 0;

  /** 야외 공양단 — 향(incense) · 꽃(flower) · 차(tea) 올리기 3D 반영 */
  function setAltarOffering(kind, count) {
    const n = Math.max(0, Number(count) || 0);
    if (kind === 'incense') {
      altarAnim.incense = n;
      if (altarIncenseGrp) altarIncenseGrp.visible = n > 0;
      if (altarSmoke) altarSmoke.material.opacity = n > 0 ? 0.34 : 0;
    } else if (kind === 'flower') {
      altarAnim.flower = n;
      if (altarLotusGrp) altarLotusGrp.visible = n >= 1;
      if (altarChrysGrp) altarChrysGrp.visible = n >= 2;
    } else if (kind === 'tea') {
      altarAnim.tea = n;
      if (altarTeaGrp) altarTeaGrp.visible = n > 0;
    }
    return { ...altarAnim };
  }

  /** 금빛 파동 — 합동 타종(큰 울림) · 공동 공덕 축하 */
  function bellWave(x, z, opts = {}) {
    const y = opts.y != null ? opts.y : (hillQ(x, z) < 1 ? HILL.H + 0.08 : 0.1);
    const scale = opts.scale || 1;
    const count = opts.rings || 3;
    for (let k = 0; k < count; k++) {
      const ring = bellWaves[waveNext % bellWaves.length];
      waveNext += 1;
      ring.position.set(x, y + 0.02 + k * 0.05, z);
      ring.visible = true;
      ring.userData.t = -k * 0.22;
      ring.userData.delay = 0;
      ring.userData.dur = opts.dur || 2.1;
      ring.userData.sx = scale; ring.userData.sz = scale;
      ring.material.opacity = 0;
      ring.scale.setScalar(0.5);
    }
  }

  /** 소원등 — 연못 위로 각자의 소원등이 천천히 떠오른다 (닉네임 표시) */
  function wishLantern(nick, opts = {}) {
    const grp = skyLanterns[skyNext % skyLanterns.length];
    skyNext += 1;
    const ud = grp.userData;
    const px = opts.x != null ? opts.x : MAP.pond.x;
    const pz = opts.z != null ? opts.z : MAP.pond.z;
    // v3.9.0: 여러 소원등이 한자리에서 라벨이 겹치지 않도록 연못 위에 넓게 흩어 띄우고 높이도 조금씩 다르게
    const off = ((skyNext * 37) % 11) / 11 - 0.5;
    ud.x = px + off * 2.6;
    ud.z = pz + (((skyNext * 53) % 9) / 9 - 0.5) * 1.9;
    ud.y0 = 0.22 + ((skyNext * 29) % 6) * 0.45;
    ud.sway = 0.35 + ((skyNext * 17) % 7) / 10;
    ud.t = 0;
    ud.active = true;
    ud.dur = opts.dur || 9.5;
    grp.position.set(ud.x, ud.y0, ud.z);
    grp.visible = true;
    grp.scale.setScalar(opts.scale || 1);
    // 이름 라벨
    const nm = String(nick || '참배객').slice(0, 10);
    if (ud.tex) ud.tex.dispose();
    const cvs = document.createElement('canvas'); cvs.width = 512; cvs.height = 128;
    const c = cvs.getContext('2d');
    c.font = '800 54px "TempleSerif", "Noto Serif KR", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 12; c.strokeStyle = 'rgba(30,14,2,0.85)'; c.lineJoin = 'round';
    c.strokeText(`${nm}님의 소원등`, 256, 68);
    c.fillStyle = '#fff1c8';
    c.fillText(`${nm}님의 소원등`, 256, 68);
    const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace;
    ud.tex = tx; ud.sprMat.map = tx; ud.sprMat.needsUpdate = true;
    return { x: ud.x, z: ud.z };
  }

  /** 광장 공동 발원 — 연꽃 석판 위 금빛 고리 + 발원 문구가 떠오른다 */
  function vowBurst(nick, text) {
    const hit = vowBursts[vowNext % vowBursts.length];
    vowNext += 1;
    const { ring, spr } = hit;
    ring.position.set(VOW_SPOT.x, 0.05, VOW_SPOT.z);
    ring.visible = true; ring.userData.t = 0;
    ring.scale.setScalar(0.9); ring.material.opacity = 0.95;
    spr.visible = true;
    const ud = spr.userData;
    ud.t = 0; ud.dur = 6.5;
    const s = String(text || '소원이 이루어지기를').slice(0, 40);
    const nm = String(nick || '참배객').slice(0, 10);
    if (ud.tex) ud.tex.dispose();
    const cvs = document.createElement('canvas'); cvs.width = 768; cvs.height = 200;
    const c = cvs.getContext('2d');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '800 56px "TempleSerif", "Noto Serif KR", sans-serif';
    c.lineWidth = 12; c.strokeStyle = 'rgba(20,10,2,0.85)'; c.lineJoin = 'round';
    c.strokeText(`“${s}”`, 384, 70);
    c.fillStyle = '#fff3cf'; c.fillText(`“${s}”`, 384, 70);
    c.font = '700 40px "TempleSerif", "Noto Serif KR", sans-serif';
    c.lineWidth = 8; c.strokeText(`— ${nm}`, 384, 148);
    c.fillStyle = '#ffd98a'; c.fillText(`— ${nm}`, 384, 148);
    const tx = new THREE.CanvasTexture(cvs); tx.colorSpace = THREE.SRGBColorSpace;
    ud.tex = tx; spr.material.map = tx; spr.material.needsUpdate = true;
    spr.position.set(VOW_SPOT.x, 2.5, VOW_SPOT.z);
    // v3.11.0: 금빛 연꽃잎 · 빛기둥 연출도 함께 다시 시작
    vowRise.t = 0; vowRise.petals.visible = true; vowRise.beam.visible = true;
    return true;
  }

  /* ══════════ 석등 (다리 어귀 기둥 8기 + 입상 광장 4기 + 제2대웅전 앞 2기 + 산언덕 7기) — 인스턴스 7콜 ══════════ */
  const stoneLampMat = new THREE.MeshBasicMaterial({ color: 0xffdf9a, toneMapped: false });   // v3.12.0: 밤에 더 밝게 물드는 석등 불빛
  {
    const L = [];
    // 제1대웅전 다리 어귀 기둥 위 (4기)
    [[BRIDGE.x0 - 0.45, -1], [BRIDGE.x0 - 0.45, 1], [BRIDGE.x1 + 0.42, -1], [BRIDGE.x1 + 0.42, 1]].forEach(([px, sd]) => {
      const pz = BRIDGE.z + sd * (BRIDGE.outerHalf - 0.02);
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.5, 0.56), M.stonePlain);
      pil.position.set(px, 0.86, pz); pil.castShadow = true; bridge.add(pil);
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.72), M.stoneDark);
      pilCap.position.set(px, 1.66, pz); bridge.add(pilCap);
      L.push([px, 1.66, pz, 0.72]);
    });
    // 두 번째 다리 어귀 기둥 위 (4기) — 힐 쪽은 산비탈 높이를 따른다
    [[BRIDGE2.x0 - 0.45, -1], [BRIDGE2.x0 - 0.45, 1], [BRIDGE2.x1 + 0.42, -1], [BRIDGE2.x1 + 0.42, 1]].forEach(([px, sd]) => {
      const pz = BRIDGE2.z + sd * (BRIDGE2.outerHalf - 0.02);
      const gy = Math.max(0, hillHeightAt(px, pz) - 0.02);
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.5, 0.56), M.stonePlain);
      pil.position.set(px, gy + 0.86, pz); pil.castShadow = true; bridge2.add(pil);
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.72), M.stoneDark);
      pilCap.position.set(px, gy + 1.66, pz); bridge2.add(pilCap);
      L.push([px, gy + 1.66, pz, 0.72]);
    });
    // 입상 광장 석등 4기 + 제2대웅전 앞 2기
    [[31.8, 8.2, 1.0], [49.6, 10.8, 1.0], [47.3, 14.4, 1.0], [40.5, 14.3, 1.0], [32.2, 0.6, 1.05], [46.4, 0.6, 1.05]].forEach(([x, z, s]) => L.push([x, 0, z, s]));
    // 산언덕 꼭대기 석등 (돌난간 안쪽) — v3.14.6: 소원 돌탑 연출 카메라를 가리던 석등을 (86.2,-8.2) → (87.2,-12.6) 돌탑 북쪽으로 옮기고,
    //   해탈문 남쪽 석등(80.4,4.0)과 0.57m 겹쳐 있던 중복 석등(80.8,4.4)을 정리해 7기 (해탈문 앞 2 · 돌탑 북쪽 1 · 남쪽 난간가 2 · 동쪽 뒤 2)
    [[80.4, -1.0, 1.05], [80.4, 4.0, 1.05], [87.2, -12.6, 0.95], [94.4, 14.4, 0.95], [104.5, 12.6, 0.95], [113.0, -8.5, 0.95], [113.0, 3.5, 0.95]].forEach(([x, z, s]) => L.push([x, HILL.H, z, s]));
    // 12지신 광장 석등 4기 (v3.4.3 — 다리 어귀 양옆 · 광장 북서·북동)
    ZODIAC.lanterns.forEach(([x, z]) => L.push([x, ZODIAC.y, z, 1.05]));
    // v3.5.0 — 네 번째 다리(BRIDGE4) 어귀 기둥 위 4기 · 치유의 공원 석등 13기
    [[BRIDGE4.x0 + 0.55, -1], [BRIDGE4.x0 + 0.55, 1], [BRIDGE4.x1 - 0.45, -1], [BRIDGE4.x1 - 0.45, 1]].forEach(([px, sd]) => {
      const pz = BRIDGE4.z + sd * (BRIDGE4.outerHalf - 0.02);
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.5, 0.56), M.stonePlain);
      pil.position.set(px, 0.86, pz); pil.castShadow = true; root.add(pil);
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.72), M.stoneDark);
      pilCap.position.set(px, 1.66, pz); root.add(pilCap);
      L.push([px, 1.66, pz, 0.72]);
    });
    PARK_LANTERNS.forEach(([x, z, s]) => L.push([x, 0, z, s]));
    makeInst(new THREE.BoxGeometry(0.66, 0.22, 0.66), M.stonePlain, L.map(([x, y, z, s]) => ({ p: [x, y + 0.11 * s, z], s })), root);
    makeInst(new THREE.CylinderGeometry(0.14, 0.19, 0.86, 10), M.stonePlain, L.map(([x, y, z, s]) => ({ p: [x, y + 0.65 * s, z], s })), root);
    makeInst(new THREE.BoxGeometry(0.58, 0.12, 0.58), M.stonePlain, L.map(([x, y, z, s]) => ({ p: [x, y + 1.12 * s, z], s })), root);
    makeInst(new THREE.BoxGeometry(0.42, 0.42, 0.42), M.stonePlain, L.map(([x, y, z, s]) => ({ p: [x, y + 1.38 * s, z], s })), root);
    stoneLampMat.color.setHex(0xffdf9a);
    makeInst(new THREE.BoxGeometry(0.45, 0.25, 0.45), stoneLampMat, L.map(([x, y, z, s]) => ({ p: [x, y + 1.38 * s, z], s })), root);
    makeInst(new THREE.ConeGeometry(0.64, 0.36, 4), M.stoneDark, L.map(([x, y, z, s]) => ({ p: [x, y + 1.78 * s, z], r: [0, Math.PI / 4, 0], s })), root);
    makeInst(new THREE.SphereGeometry(0.09, 10, 8), M.stoneDark, L.map(([x, y, z, s]) => ({ p: [x, y + 2.0 * s, z], s })), root);
  }

  /* ══════════ 황금 불상 조형 (삼존불 · 부처님 입상) ══════════ */
  // 머리 부품 — blobs(금빛)·goldL(밝은 금)·hairCaps(나발 캡)·curls(나발 알)·dark(눈썹·눈)·mouth
  function headParts(cx, cy, cz, r, out, opts = {}) {
    // 얼굴 (밝은 금빛)
    out.goldL.push({ p: [cx, cy, cz], s: [r * 0.94, r * 1.07, r * 0.9] });
    // 긴 귀
    out.blobs.push({ p: [cx - r * 0.93, cy - r * 0.1, cz + 0.02], s: [r * 0.17, r * 0.56, r * 0.14] });
    out.blobs.push({ p: [cx + r * 0.93, cy - r * 0.1, cz + 0.02], s: [r * 0.17, r * 0.56, r * 0.14] });
    // 코 · 아랫입술 · 백호(이마의 금빛 점)
    out.blobs.push({ p: [cx, cy - r * 0.14, cz + r * 0.85], s: [r * 0.09, r * 0.17, r * 0.1] });
    out.blobs.push({ p: [cx, cy - r * 0.44, cz + r * 0.75], s: [r * 0.16, r * 0.07, r * 0.08] });
    out.goldL.push({ p: [cx, cy + r * 0.29, cz + r * 0.86], s: r * 0.075 });
    // 나발 캡 — 이마선이 드러나게 뒤로 젖혀 얹는다
    const TILT = -0.25;
    out.hairCaps.push({ p: [cx, cy + r * 0.06, cz - r * 0.05], s: [r * 1.0, r * 1.0, r * 1.02], r: [TILT, 0, 0] });
    if (opts.crown) {
      out.goldL.push({ p: [cx, cy + r * 0.98, cz - 0.02], s: [r * 0.72, r * 0.5, r * 0.72] });
      out.goldL.push({ p: [cx, cy + r * 1.38, cz - 0.02], s: [r * 0.36, r * 0.32, r * 0.36] });
      out.limbs.push([cx, cy + r * 1.06, cz - 0.02, cx, cy + r * 1.82, cz - 0.02, r * 0.1]);
    } else {
      out.hairCaps.push({ p: [cx, cy + r * 1.02, cz - r * 0.02], s: [r * 0.42, r * 0.34, r * 0.42] });
    }
    // 나발 알 — 캡 표면을 따라 촘촘히
    const ringDefs = [[0.42, 6], [0.74, 10], [1.02, 14]];
    for (const [phi, n] of ringDefs) {
      for (let i = 0; i < n; i++) {
        const th = (i / n) * Math.PI * 2 + phi * 1.7;
        const fx = Math.sin(th), fz = Math.cos(th);
        if (fz > 0.22 && phi > 0.7) continue;       // 얼굴 앞쪽은 비운다
        const rad = Math.sin(phi) * r * 1.0, yy = Math.cos(phi) * r * 1.0;
        const ly = yy * Math.cos(TILT) - (fz * rad) * Math.sin(TILT);
        const lz = yy * Math.sin(TILT) + (fz * rad) * Math.cos(TILT);
        out.curls.push({ p: [cx + fx * rad, cy + r * 0.06 + ly, cz - r * 0.05 + lz], s: r * 0.15 });
      }
    }
    // 온화한 표정 (반쯤 감은 눈 · 눈썹 · 입)
    const zf = cz + r * 0.84;
    out.dark.push({ p: [cx - r * 0.34, cy - r * 0.01, zf], s: [r * 0.19, r * 0.045, r * 0.06], r: [0, 0, 0.08] });
    out.dark.push({ p: [cx + r * 0.34, cy - r * 0.01, zf], s: [r * 0.19, r * 0.045, r * 0.06], r: [0, 0, -0.08] });
    out.dark.push({ p: [cx - r * 0.34, cy + r * 0.15, zf - r * 0.02], s: [r * 0.23, r * 0.035, r * 0.05], r: [0, 0, 0.16] });
    out.dark.push({ p: [cx + r * 0.34, cy + r * 0.15, zf - r * 0.02], s: [r * 0.23, r * 0.035, r * 0.05], r: [0, 0, -0.16] });
    out.mouth.push({ p: [cx, cy - r * 0.36, zf - r * 0.02], s: [r * 0.18, r * 0.05, r * 0.05] });
  }

  function finishStatue(g, out, halo) {
    makeInst(UNIT_SPH, GZ.gold, out.blobs, g);
    if (out.goldL.length) makeInst(UNIT_SPH, GZ.goldL, out.goldL, g);
    makeLimbs(out.limbs, GZ.gold, g);
    if (out.hairCaps.length) makeInst(HAIR_CAP, GZ.hair, out.hairCaps, g);
    if (out.curls.length) makeInst(UNIT_SPH, GZ.hair, out.curls, g);
    if (out.dark.length) makeInst(UNIT_SPH, GZ.face, out.dark, g);
    if (out.mouth.length) makeInst(UNIT_SPH, GZ.mouth, out.mouth, g);
    if (halo) {
      const { x, y, z, r } = halo;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), GZ.haloDisc);
      disc.position.set(x, y, z); g.add(disc);
      makeInst(UNIT_TORUS, GOLD_L, [
        { p: [x, y, z + 0.02], s: r },
        { p: [x, y, z + 0.03], s: r * 0.6 }
      ], g);
      const rays = [];
      const nRays = halo.rays || 24;
      for (let i = 0; i < nRays; i++) {
        const a = (i / nRays) * Math.PI * 2;
        const rr = r + 0.16;
        rays.push({ p: [x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + 0.01], s: [0.06, i % 2 ? 0.3 : 0.5, 0.06], r: [0, 0, a - Math.PI / 2] });
      }
      makeInst(UNIT_CONE, GZ.ray, rays, g);
      const gl = new THREE.Sprite(haloGlowMat);
      gl.scale.set(r * 3.1, r * 3.1, 1);
      gl.position.set(x, y + 0.08, z - 0.25);
      g.add(gl);
    }
  }

  // 좌불상 (가운데 부처님: 시무외인 / 양옆 보살: 합장 + 보관)
  function makeSeatedStatue(kind) {
    const g = new THREE.Group();
    const out = { blobs: [], goldL: [], limbs: [], hairCaps: [], curls: [], dark: [], mouth: [] };
    const isB = kind === 'buddha';
    // 앉은 다리 — 연화좌 위로 흘러내린 옷자락 (Lathe)
    const robeProf = [[1.92, 0.04], [2.1, 0.26], [2.0, 0.58], [1.66, 0.96], [1.34, 1.4], [1.14, 1.86]].map(([r, y]) => new THREE.Vector2(r, y));
    const robeS = new THREE.Mesh(new THREE.LatheGeometry(robeProf, 26), GZ.gold);
    robeS.scale.z = 0.76; robeS.castShadow = true; g.add(robeS);
    // 몸통 — 어깨로 넓어지는 법의 (Lathe)
    const torsoProf = [[1.14, 1.78], [1.08, 2.3], [1.15, 2.74], [1.26, 3.04], [1.02, 3.32], [0.6, 3.5], [0.42, 3.6]].map(([r, y]) => new THREE.Vector2(r, y));
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProf, 24), GZ.gold);
    torso.scale.z = 0.7; torso.castShadow = true; g.add(torso);
    // 무릎 · 발 · 어깨 · 목
    out.blobs.push({ p: [-1.4, 0.42, 0.3], s: [0.62, 0.44, 0.8] });
    out.blobs.push({ p: [1.4, 0.42, 0.3], s: [0.62, 0.44, 0.8] });
    out.blobs.push({ p: [0.3, 0.3, 0.96], s: [0.5, 0.26, 0.4] });
    out.blobs.push({ p: [-0.14, 0.28, 0.9], s: [0.44, 0.24, 0.38] });
    out.blobs.push({ p: [-0.98, 3.06, 0.0], s: [0.36, 0.34, 0.44] });
    out.blobs.push({ p: [0.98, 3.06, 0.0], s: [0.36, 0.34, 0.44] });
    out.limbs.push([0, 3.44, 0, 0, 3.76, 0.02, 0.34]);
    if (isB) {
      // 시무외인 — 오른손을 어깨 높이로 들어 손바닥을 밖으로, 왼손은 무릎 위에
      out.limbs.push([1.04, 3.02, 0.04, 1.36, 2.12, 0.46, 0.26]);
      out.limbs.push([1.36, 2.12, 0.46, 0.88, 2.98, 0.98, 0.22]);
      out.goldL.push({ p: [0.86, 3.14, 1.04], s: [0.27, 0.4, 0.11], r: [0, 0.12, -0.1] });
      out.limbs.push([-1.04, 3.02, 0.04, -1.32, 2.02, 0.44, 0.26]);
      out.limbs.push([-1.32, 2.02, 0.44, -0.44, 1.16, 0.8, 0.22]);
      out.blobs.push({ p: [-0.26, 1.06, 0.84], s: [0.36, 0.1, 0.3] });
      tubeFrom([[0.42, 3.12, 0.5], [0.16, 2.55, 0.7], [-0.12, 1.95, 0.72]], 0.09, GZ.goldD, g, 16, 6);
      tubeFrom([[-0.66, 3.14, 0.32], [-0.82, 2.42, 0.54], [-0.88, 1.7, 0.56]], 0.11, GZ.goldD, g, 14, 6);
    } else {
      // 보살 — 두 손을 가슴 앞에 모아 합장
      out.limbs.push([0.98, 3.0, 0.04, 0.86, 2.02, 0.46, 0.25]);
      out.limbs.push([0.86, 2.02, 0.46, 0.12, 2.72, 0.86, 0.21]);
      out.limbs.push([-0.98, 3.0, 0.04, -0.86, 2.02, 0.46, 0.25]);
      out.limbs.push([-0.86, 2.02, 0.46, -0.12, 2.72, 0.86, 0.21]);
      out.goldL.push({ p: [0, 2.82, 0.9], s: [0.24, 0.34, 0.16] });
      // 어깨에서 흘러내린 천의 띠
      tubeFrom([[0.9, 3.1, 0.08], [1.5, 2.4, 0.28], [1.66, 1.3, 0.42], [1.5, 0.62, 0.6]], 0.12, GZ.goldD, g, 18, 6);
      tubeFrom([[-0.9, 3.1, 0.08], [-1.5, 2.4, 0.28], [-1.66, 1.3, 0.42], [-1.5, 0.62, 0.6]], 0.12, GZ.goldD, g, 18, 6);
    }
    headParts(0, 4.08, 0.02, 0.62, out, { crown: !isB });
    finishStatue(g, out, { x: 0, y: isB ? 3.62 : 3.3, z: -0.7, r: isB ? 2.35 : 1.9, rays: isB ? 26 : 20 });
    return g;
  }

  // 우뚝 선 부처님 입상 (연화대좌 위 · 가슴 앞 수인 · 햇살 광배 · 하늘에서 내려오는 빛기둥 · v3.3.1)
  function makeStandingBuddha() {
    const g = new THREE.Group();
    const out = { blobs: [], goldL: [], limbs: [], hairCaps: [], curls: [], dark: [], mouth: [] };

    // 몸 — 어깨에서 발끝까지 흐르는 가사 (Lathe)
    const prof = [[1.52, 0.02], [1.66, 0.26], [1.56, 0.64], [1.42, 1.3], [1.3, 2.2], [1.22, 3.1], [1.16, 3.9], [1.1, 4.5], [1.14, 4.95], [1.26, 5.42], [1.38, 5.84], [1.3, 6.16], [0.94, 6.42], [0.54, 6.58], [0.42, 6.68]]
      .map(([r, y]) => new THREE.Vector2(r, y));
    const robe = new THREE.Mesh(new THREE.LatheGeometry(prof, 36), GZ.gold);
    robe.scale.z = 0.66; robe.castShadow = true; g.add(robe);

    // 발 · 어깨 · 흘러내린 소매
    out.blobs.push({ p: [-0.42, 0.12, 0.84], s: [0.38, 0.17, 0.46] });
    out.blobs.push({ p: [0.42, 0.12, 0.84], s: [0.38, 0.17, 0.46] });
    out.blobs.push({ p: [-1.06, 5.72, 0.0], s: [0.52, 0.42, 0.5] });
    out.blobs.push({ p: [1.06, 5.72, 0.0], s: [0.52, 0.42, 0.5] });
    out.blobs.push({ p: [-1.22, 3.86, 0.16], s: [0.34, 1.58, 0.44], r: [0, 0, 0.05] });
    out.blobs.push({ p: [1.22, 3.86, 0.16], s: [0.34, 1.58, 0.44], r: [0, 0, -0.05] });
    // 가슴 앞 수인 — 두 팔을 부드럽게 모아 손끝을 마주하고 연꽃 봉오리처럼 둥근 수인을 맺는다
    out.limbs.push([-1.06, 5.6, 0.04, -1.32, 4.62, 0.4, 0.28]);
    out.limbs.push([-1.32, 4.62, 0.4, -0.26, 5.06, 0.96, 0.23]);
    out.limbs.push([1.06, 5.6, 0.04, 1.32, 4.62, 0.4, 0.28]);
    out.limbs.push([1.32, 4.62, 0.4, 0.26, 5.06, 0.96, 0.23]);
    out.goldL.push({ p: [-0.2, 5.08, 1.04], s: [0.25, 0.34, 0.15], r: [0.12, -0.28, 0.35] });
    out.goldL.push({ p: [0.2, 5.08, 1.04], s: [0.25, 0.34, 0.15], r: [0.12, 0.28, -0.35] });
    out.goldL.push({ p: [0, 5.2, 1.14], s: [0.115, 0.17, 0.115] });             // 손끝에 모인 보주
    out.goldL.push({ p: [0, 4.86, 1.06], s: [0.13, 0.1, 0.12] });
    out.limbs.push([-0.02, 5.42, 1.02, -0.06, 5.34, 1.14, 0.05]);
    out.limbs.push([0.04, 5.42, 1.02, 0.08, 5.34, 1.14, 0.05]);

    // 목 · 머리 (나발 · 백호 · 긴 귓불 · 온화한 미소)
    out.limbs.push([0, 6.44, 0.0, 0, 6.9, 0.04, 0.38]);
    headParts(0, 7.32, 0.06, 0.72, out);

    // 가사 주름 — 어깨에서 발끝까지 흐르는 금빛 능선
    tubeFrom([[0.0, 5.52, 0.72], [0.08, 4.4, 0.82], [-0.04, 2.9, 0.86], [0.02, 1.0, 0.98]], 0.085, GZ.goldD, g, 22, 6);
    tubeFrom([[0.5, 5.58, 0.58], [0.36, 4.2, 0.74], [0.28, 2.4, 0.82], [0.32, 0.6, 0.92]], 0.075, GZ.goldD, g, 22, 6);
    tubeFrom([[-0.5, 5.58, 0.58], [-0.36, 4.2, 0.74], [-0.28, 2.4, 0.82], [-0.32, 0.6, 0.92]], 0.075, GZ.goldD, g, 22, 6);
    tubeFrom([[0.86, 5.72, 0.32], [0.78, 4.3, 0.5], [0.66, 2.6, 0.6], [0.62, 0.7, 0.72]], 0.068, GZ.goldD, g, 22, 6);
    tubeFrom([[-0.86, 5.72, 0.32], [-0.78, 4.3, 0.5], [-0.66, 2.6, 0.6], [-0.62, 0.7, 0.72]], 0.068, GZ.goldD, g, 22, 6);
    // 왼쪽 어깨에서 오른쪽 허리로 비스듬히 흐른 가사 자락
    tubeFrom([[-0.92, 6.02, 0.34], [-0.5, 5.42, 0.68], [0.22, 4.74, 0.76], [0.94, 4.1, 0.56]], 0.085, GZ.goldD, g, 22, 6);

    // 얼굴·나발·수인 손·발·어깨 등 모은 부품을 한 번에 인스턴스로 굽는다
    makeInst(UNIT_SPH, GZ.gold, out.blobs, g);
    if (out.goldL.length) makeInst(UNIT_SPH, GZ.goldL, out.goldL, g);
    makeLimbs(out.limbs, GZ.gold, g);
    if (out.hairCaps.length) makeInst(HAIR_CAP, GZ.hair, out.hairCaps, g);
    if (out.curls.length) makeInst(UNIT_SPH, GZ.hair, out.curls, g);
    if (out.dark.length) makeInst(UNIT_SPH, GZ.face, out.dark, g);
    if (out.mouth.length) makeInst(UNIT_SPH, GZ.mouth, out.mouth, g);

    // ── 햇살 모양 황금 광배 (머리 뒤 · 머리 둘레로 뻗어나가는 빛살 · v3.3.1) ──
    const haloGrp2 = new THREE.Group();
    haloGrp2.position.set(0, 7.32, -0.78);
    g.add(haloGrp2);
    const discOuter = new THREE.Mesh(new THREE.CircleGeometry(2.42, 56), GZ.haloDisc);
    haloGrp2.add(discOuter);
    const discInner = new THREE.Mesh(new THREE.CircleGeometry(1.32, 44), new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.34, toneMapped: false, depthWrite: false }));
    discInner.position.z = 0.02; haloGrp2.add(discInner);
    [[2.42, 0.075], [1.78, 0.045], [1.32, 0.06]].forEach(([r, tb]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tb, 8, 64), GOLD_L);
      ring.position.z = 0.03; haloGrp2.add(ring);
    });
    const raysA = [], raysB = [], beads = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      raysA.push({ p: [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.02], s: [0.07, i % 2 ? 0.42 : 0.62, 0.05], r: [0, 0, a - Math.PI / 2] });
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + Math.PI / 24;
      const len = i % 2 ? 0.72 : 1.02;
      raysB.push({ p: [Math.cos(a) * (2.48 + len * 0.5), Math.sin(a) * (2.48 + len * 0.5), 0.0], s: [0.1, len, 0.06], r: [0, 0, a - Math.PI / 2] });
    }
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + Math.PI / 36;
      beads.push({ p: [Math.cos(a) * 2.42, Math.sin(a) * 2.42, 0.05], s: 0.055 });
    }
    makeInst(UNIT_CONE, GZ.ray, raysA, haloGrp2);
    makeInst(UNIT_CONE, GZ.ray, raysB, haloGrp2);
    makeInst(UNIT_SPH, GOLD_L, beads, haloGrp2);
    const gl = new THREE.Sprite(haloGlowMat);
    gl.scale.set(7.2, 7.2, 1);
    gl.position.set(0, 0.05, -0.35);
    haloGrp2.add(gl);

    // (v3.5.0) 하늘로 뻗던 수직 빛줄기(빛기둥)는 대표님 요청으로 삭제 — 햇살 광배·후광·조명은 그대로
    return g;
  }


  // 연꽃잎 지오메트리 — 밑(0)에서 끝(1)으로 뻗으며 가운데가 볼록한 잎 모양 (dir=-1 이면 아래로 처진 복련)
  function makeLotusPetalGeo(dir = 1) {
    const CU = 10, CV = 12, pos = [], idx = [];
    const wf = (v) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 0.78))), 0.55);
    const df = (v) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, v * 1.02))), 0.55);
    for (let side = 0; side < 2; side++) {
      for (let iv = 0; iv <= CV; iv++) {
        const v = iv / CV, w = Math.max(0.0001, wf(v)), d = df(v) * (side === 0 ? 1 : -0.5);
        for (let iu = 0; iu <= CU; iu++) { const u = (iu / CU) * 2 - 1; pos.push(u * 0.5 * w, dir * v, d * (1 - u * u)); }
      }
    }
    const N = (CV + 1) * (CU + 1);
    for (let side = 0; side < 2; side++) {
      const off = side * N;
      for (let iv = 0; iv < CV; iv++) for (let iu = 0; iu < CU; iu++) {
        const a = off + iv * (CU + 1) + iu, b = a + 1, c = a + (CU + 1), d2 = c + 1;
        if ((side === 0) === (dir > 0)) idx.push(a, b, d2, a, d2, c); else idx.push(a, d2, b, a, c, d2);
      }
    }
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gg.setIndex(idx); gg.computeVertexNormals();
    return gg;
  }

  /* ══════════ v3.5.1 — 치유의 공원 청동 대불 (참고 사진 조형) ══════════
     고풍스러운 청동·녹청(patina) 바탕에 금빛 두광(둥근 원광)과 배광의 금빛 아치,
     연꽃 부조가 좌우로 놓인 타원형 거신광(만다라), 오른손 시무외인 · 왼손 받친 수인,
     두 겹 청동 연화대좌 위에 나란히 선 입상. 뒷면도 청동 배광판으로 마감한다.
     로컬 좌표: 발바닥 y=0 · 정면 +z · 발끝~육계 약 8.45 · 배광 꼭대기 약 9.45. (사용처에서 1.85배) */
  function healBronzeMaterials() {
    const mkPatina = (base, dark, lit) => canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = base; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const r = 6 + Math.random() * 34;
        c.fillStyle = Math.random() > 0.5 ? dark : lit;
        c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, r, r * (0.4 + Math.random() * 0.6), Math.random() * 3.14, 0, Math.PI * 2); c.fill();
      }
      for (let i = 0; i < 60; i++) {
        c.strokeStyle = dark; c.lineWidth = 1 + Math.random() * 2;
        c.beginPath(); let x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y);
        for (let k = 0; k < 5; k++) { x += (Math.random() - 0.5) * 50; y += (Math.random() - 0.5) * 50; c.lineTo(x, y); }
        c.stroke();
      }
    }, 2, 2);
    const texPatina = mkPatina('#799b94', 'rgba(54,82,76,0.13)', 'rgba(174,202,193,0.10)');
    const texPatinaLight = mkPatina('#a0bdb5', 'rgba(68,98,91,0.11)', 'rgba(208,228,220,0.10)');
    const texPatinaBump = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        const v = 105 + Math.floor(Math.random() * 46);
        c.fillStyle = `rgba(${v},${v},${v},0.25)`;
        c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 14, 0, Math.PI * 2); c.fill();
      }
    }, 2, 2);
    texPatinaBump.colorSpace = THREE.NoColorSpace;
    return {
      texPatina, texPatinaLight, texPatinaBump,
      smallSph: new THREE.SphereGeometry(1, 10, 8),      // 나발·연꽃 부조·진주알용 저해상 구체(성능)
      patina: new THREE.MeshStandardMaterial({ map: texPatina, bumpMap: texPatinaBump, bumpScale: 0.55, roughness: 0.62, metalness: 0.30, envMapIntensity: 0.6 }),
      patina2: new THREE.MeshStandardMaterial({ map: texPatina, bumpMap: texPatinaBump, bumpScale: 0.55, roughness: 0.62, metalness: 0.30, envMapIntensity: 0.6, side: THREE.DoubleSide }),
      light: new THREE.MeshStandardMaterial({ map: texPatinaLight, bumpMap: texPatinaBump, bumpScale: 0.35, roughness: 0.55, metalness: 0.30, envMapIntensity: 0.7 }),
      deep: new THREE.MeshStandardMaterial({ color: 0x4f716a, roughness: 0.66, metalness: 0.28, envMapIntensity: 0.5 }),
      skin: new THREE.MeshStandardMaterial({ color: 0x99b7ae, roughness: 0.50, metalness: 0.26, envMapIntensity: 0.6 }),
      hair: new THREE.MeshStandardMaterial({ color: 0x5d8078, roughness: 0.56, metalness: 0.34, envMapIntensity: 0.55 }),
      line: new THREE.MeshStandardMaterial({ color: 0x3a5750, roughness: 0.6, metalness: 0.25 }),
      lip: new THREE.MeshStandardMaterial({ color: 0x779489, roughness: 0.5, metalness: 0.25 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xd6b25e, roughness: 0.34, metalness: 0.72, emissive: 0x6a4c14, emissiveIntensity: 0.34, envMapIntensity: 0.9 }),
      goldL: new THREE.MeshStandardMaterial({ color: 0xeed48c, roughness: 0.30, metalness: 0.66, emissive: 0x7c5c1e, emissiveIntensity: 0.40, envMapIntensity: 0.95 }),
      goldD: new THREE.MeshStandardMaterial({ color: 0xb08f45, roughness: 0.42, metalness: 0.68, emissive: 0x3f2d0a, emissiveIntensity: 0.26, envMapIntensity: 0.8 })
    };
  }

  /* ══════════ v3.5.2 — 치유의 공원 청동 대불: 실사 사진 패널 + 3D 청동 배광판 ══════════
     좌표계: 로컬 1단위 = 원본 사진 1px × 0.011 · y=0 은 연화대좌 밑면 · 정면 +z(동쪽 참배석·천왕문)
     사진 패널 앞면(실사 PNG 그대로) + 사진 외곽선을 그대로 따라 내려온 두께 0.45 청동 배광판
     (뒷면 동심 거신광 홈 · 8엽 연꽃 문양) — 옆·뒤로 돌아가도 종이처럼 얇아 보이지 않는다 */

  function makeHealBuddha(PM) {
    const g = new THREE.Group();
    const PH = HEAL_PHOTO, BX = HEAL_PLATE_BOX;
    const PLATE_FRONT = -0.10, PLATE_BACK = -0.55;               // 실사 패널(0) 바로 뒤 배광판 앞·뒤 · 두께 0.45 ≈ 0.83m

    /* ── 1) 정면 — 대표님이 보내주신 사진에서 배경을 지운 실사 패널 ── */
    const photoMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.64, metalness: 0.04, envMapIntensity: 0.35,
      emissive: 0xffffff, emissiveIntensity: 0.28,
      transparent: true, alphaTest: 0.15, side: THREE.FrontSide
    });
    const healAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
    const healLoader = new THREE.TextureLoader();
    healLoader.load(healAsset('assets/heal-buddha-photo.png?v=3.5.3'), (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
      photoMat.map = tex; photoMat.emissiveMap = tex; photoMat.needsUpdate = true;
    }, undefined, () => {});
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(PH.w, PH.h), photoMat);
    photo.name = 'healBuddhaPhoto'; photo.position.set(PH.cx, PH.cy, 0);
    g.add(photo);

    /* ── 2) 뒷면 — 청동 배광판: 동심 거신광 홈 + 8엽 연꽃 문양 ── */
    const bw = 512, bh = Math.round(bw * (BX.y1 - BX.y0) / (BX.x1 - BX.x0));
    const px2u = (x) => (x - BX.x0) / (BX.x1 - BX.x0) * bw;
    const px2v = (y) => (1 - (y - BX.y0) / (BX.y1 - BX.y0)) * bh;
    const texBack = canvasTex(bw, bh, (c) => {
      const bg = c.createLinearGradient(0, 0, 0, bh);
      bg.addColorStop(0, '#7fa096'); bg.addColorStop(0.5, '#5f8379'); bg.addColorStop(1, '#43625a');
      c.fillStyle = bg; c.fillRect(0, 0, bw, bh);
      for (let i = 0; i < 340; i++) {
        const r = 5 + Math.random() * 26;
        c.fillStyle = Math.random() > 0.5 ? `rgba(182,210,198,${0.03 + Math.random() * 0.05})` : `rgba(32,56,50,${0.03 + Math.random() * 0.06})`;
        c.beginPath(); c.ellipse(Math.random() * bw, Math.random() * bh, r, r * 0.5, Math.random() * 3.14, 0, Math.PI * 2); c.fill();
      }
      // 동심 거신광 홈 — 판 외곽선을 중심을 향해 조금씩 줄여 가며 6겹 (어두운 홈 + 밝은 테)
      const mcx = (BX.x0 + BX.x1) / 2, mcy = (BX.y0 + BX.y1) / 2;
      for (let k = 1; k <= 6; k++) {
        const f = 1 - k * 0.135;
        c.beginPath();
        HEAL_PLATE_PTS.forEach(([x, y], i) => {
          const xx = px2u(mcx + (x - mcx) * f), yy = px2v(mcy + (y - mcy) * f);
          if (i === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy);
        });
        c.closePath();
        c.lineWidth = k % 2 ? 4.2 : 3.4;
        c.strokeStyle = k % 2 ? 'rgba(38,62,56,0.5)' : 'rgba(166,196,184,0.36)';
        c.stroke();
        const f2 = f - 0.012;
        c.beginPath();
        HEAL_PLATE_PTS.forEach(([x, y], i) => {
          const xx = px2u(mcx + (x - mcx) * f2), yy = px2v(mcy + (y - mcy) * f2);
          if (i === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy);
        });
        c.closePath(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(176,206,194,0.28)'; c.stroke();
      }
      // 8엽 연꽃 문양 (두광 자리 — 거신광 중심 위쪽)
      const lx = px2u(-0.05), ly = px2v(5.78);
      c.save(); c.translate(lx, ly);
      c.strokeStyle = 'rgba(38,62,56,0.5)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 126, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = 'rgba(166,196,184,0.36)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 119, 0, Math.PI * 2); c.stroke();
      for (let k = 0; k < 8; k++) {
        c.rotate(Math.PI / 4);
        c.fillStyle = 'rgba(170,200,188,0.10)';
        c.beginPath(); c.ellipse(0, -62, 22, 56, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(36,60,54,0.55)'; c.lineWidth = 4.5; c.beginPath(); c.ellipse(0, -62, 22, 56, 0, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(170,200,188,0.42)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -62, 16, 48, 0, 0, Math.PI * 2); c.stroke();
      }
      c.fillStyle = 'rgba(176,206,194,0.5)'; c.beginPath(); c.arc(0, 0, 20, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(36,60,54,0.5)'; c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
      c.restore();
      // 가장자리 어둡게
      const vg = c.createRadialGradient(bw * 0.5, bh * 0.48, bh * 0.28, bw * 0.5, bh * 0.5, bh * 0.56);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(14,30,26,0.34)');
      c.fillStyle = vg; c.fillRect(0, 0, bw, bh);
    });
    texBack.repeat.set(1 / (BX.x1 - BX.x0), 1 / (BX.y1 - BX.y0));
    texBack.offset.set(-BX.x0 / (BX.x1 - BX.x0), -BX.y0 / (BX.y1 - BX.y0));
    texBack.needsUpdate = true;

    // 배광판 윤곽 — 사진 외곽선(타원형 거신광 + 연화대좌)을 그대로 따라 5px 넓힌 청동판
    const plateShape = new THREE.Shape(HEAL_PLATE_PTS.map(([x, y]) => new THREE.Vector2(x, y)));
    const capGeo = new THREE.ShapeGeometry(plateShape);
    { // 캡 UV = 판 좌표 그대로(로컬 x,y) → 텍스처 repeat/offset 으로 정규화 매핑
      const p = capGeo.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); }
      capGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    const plateFrontMat = new THREE.MeshStandardMaterial({ color: 0x46675f, roughness: 0.62, metalness: 0.32, envMapIntensity: 0.55 });
    const plateFront = new THREE.Mesh(capGeo, plateFrontMat); plateFront.position.z = PLATE_FRONT; g.add(plateFront);
    const backMat = new THREE.MeshStandardMaterial({
      map: texBack, roughness: 0.66, metalness: 0.30, envMapIntensity: 0.5,
      emissive: 0x1a2c26, emissiveIntensity: 0.30, side: THREE.BackSide
    });
    const plateBack = new THREE.Mesh(capGeo, backMat); plateBack.name = 'healBuddhaBack';
    plateBack.position.z = PLATE_BACK; plateBack.castShadow = true; g.add(plateBack);

    /* ── 3) 배광판 옆면 두께 — 청동 녹청 벽면 ── */
    {
      const n = HEAL_PLATE_PTS.length, pos = [], nor = [], uv = [], idx = [];
      let per = 0;
      for (let i = 0; i < n; i++) {
        const [ax, ay] = HEAL_PLATE_PTS[i], [bx2, by2] = HEAL_PLATE_PTS[(i + 1) % n];
        const dx = bx2 - ax, dy = by2 - ay, L = Math.hypot(dx, dy) || 1e-6;
        const ox = dy / L, oy = -dx / L;                     // CCW 외곽선의 바깥쪽 법선
        const u0 = per / 1.6, u1 = (per + L) / 1.6; per += L;
        const base = pos.length / 3;
        [[ax, ay, PLATE_FRONT, u0, 1], [bx2, by2, PLATE_FRONT, u1, 1], [bx2, by2, PLATE_BACK, u1, 0], [ax, ay, PLATE_BACK, u0, 0]]
          .forEach(([x, y, z, u, v]) => { pos.push(x, y, z); nor.push(ox, oy, 0); uv.push(u, v); });
        idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      }
      const sideGeo = new THREE.BufferGeometry();
      sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      sideGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      sideGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      sideGeo.setIndex(idx); sideGeo.computeBoundingSphere();
      const sideMat = PM.patina.clone(); sideMat.side = THREE.DoubleSide;
      const side = new THREE.Mesh(sideGeo, sideMat); side.name = 'healBuddhaSide';
      side.castShadow = true; side.receiveShadow = true; g.add(side);
    }

    return g;
  }

  /* ══════════ 제2대웅전 — v3.8.2 와불상(열반상) · 후불탱화 개편 ══════════ */
  const H2 = HALL2;
  const hall2 = new THREE.Group();
  root.add(hall2);
  hall2.add(lanternRoot2);          // 제2대웅전 천장 연등 (v3.3.3)
  hall2.add(candleRoot2);           // 제2대웅전 수능 촛불 (v3.3.3)
  const reclineInfo = { main: null, relief: false, width: 0, height: 0, thickness: 0, halo: null, dais: null, taenghwa: null };
  const hall2Light = new THREE.PointLight(0xffc673, 44, 32, 1.5);   // v3.8.2 — 제2대웅전 은은한 금빛 법당 조명
  hall2Light.position.set(HALL2.cx, 8.9, -7.2);
  root.add(hall2Light);
  {
    const cx = H2.cx, cz = H2.cz;
    // 기단 · 마루 · 계단
    const plat2Mat = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95 });
    plat2Mat.map.wrapS = plat2Mat.map.wrapT = THREE.RepeatWrapping; plat2Mat.map.repeat.set(8, 6); plat2Mat.map.needsUpdate = true;
    const plat2 = new THREE.Mesh(new THREE.BoxGeometry(21, 0.86, 15.4), plat2Mat);
    plat2.position.set(cx, 0.43, cz); plat2.receiveShadow = true; plat2.castShadow = true; hall2.add(plat2);
    const floor2 = new THREE.Mesh(new THREE.BoxGeometry(H2.w, 0.07, H2.d), M.woodFloor);
    floor2.position.set(cx, 0.868, cz); floor2.receiveShadow = true; hall2.add(floor2);
    const stepMat2 = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xd8d2c2 });
    stepMat2.map.wrapS = stepMat2.map.wrapT = THREE.RepeatWrapping; stepMat2.map.repeat.set(3, 0.4); stepMat2.map.needsUpdate = true;
    // 계단 3단 (정면) — v3.4.2: 기단 앞면(z −0.8) 밖으로 폭 6.4m × 깊이 1.35m 돌출 (HALL3과 같은 양식)
    const stepW2 = H2.steps.half * 2, stepD2 = H2.steps.tread, front2 = H2.platFrontZ;
    makeInst(UNIT_BOX, stepMat2, [
      { p: [cx, 0.675 / 2, front2 + stepD2 * 0.5], s: [stepW2, 0.675, stepD2] },
      { p: [cx, 0.45 / 2, front2 + stepD2 * 1.5], s: [stepW2, 0.45, stepD2] },
      { p: [cx, 0.225 / 2, front2 + stepD2 * 2.5], s: [stepW2, 0.225, stepD2] },
      // 단 끝선 돌눈금 띠 (시각적 단 구분)
      { p: [cx, 0.675 - 0.02, front2 + stepD2 - 0.05], s: [stepW2, 0.045, 0.09] },
      { p: [cx, 0.45 - 0.02, front2 + stepD2 * 2 - 0.05], s: [stepW2, 0.045, 0.09] },
      { p: [cx, 0.225 - 0.02, front2 + stepD2 * 3 - 0.05], s: [stepW2, 0.045, 0.09] }
    ], hall2);

    // 기둥 12개 (인스턴스 4콜)
    const colPos = [[30.0, -2.25], [34.3, -2.25], [43.7, -2.25], [48.0, -2.25],
      [30.0, -5.35], [48.0, -5.35], [30.0, -8.5], [48.0, -8.5], [30.0, -11.65], [48.0, -11.65], [30.0, -14.8], [48.0, -14.8]];
    const topY2 = 9.7, shaftH2 = topY2 - 1.2;
    makeInst(new THREE.CylinderGeometry(0.5, 0.58, 0.3, 12), M.stonePlain, colPos.map(([x, z]) => ({ p: [x, 1.05, z], s: 1 })), hall2);
    makeInst(new THREE.CylinderGeometry(0.34, 0.41, 1, 14), M.woodRed, colPos.map(([x, z]) => ({ p: [x, 1.2 + shaftH2 / 2, z], s: [1, shaftH2, 1] })), hall2);
    makeInst(new THREE.CylinderGeometry(0.42, 0.44, 0.32, 14), new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 }), colPos.map(([x, z]) => ({ p: [x, topY2 - 0.2, z], s: 1 })), hall2);
    makeInst(new THREE.TorusGeometry(0.43, 0.045, 6, 16), M.gold, colPos.map(([x, z]) => ({ p: [x, topY2 - 0.6, z], r: [Math.PI / 2, 0, 0], s: 1 })), hall2);

    // 들보 (단청)
    const beamMat2 = M.dancheong.clone();
    beamMat2.map = texDancheong.clone(); beamMat2.map.wrapS = beamMat2.map.wrapT = THREE.RepeatWrapping; beamMat2.map.repeat.set(11, 1); beamMat2.map.needsUpdate = true;
    const addBeam2 = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), beamMat2); b.position.set(x, y, z); b.castShadow = true; hall2.add(b); return b; };
    addBeam2(19.6, 0.62, 0.5, cx, 9.95, -2.25);
    addBeam2(19.6, 0.62, 0.5, cx, 9.95, -14.8);
    addBeam2(0.46, 0.58, 12.6, 30.0, 9.95, cz);
    addBeam2(0.46, 0.58, 12.6, 48.0, 9.95, cz);
    addBeam2(19.0, 0.4, 0.42, cx, 9.46, -2.25);

    // 천장 · 천장 단청 들보
    const ceiling2 = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.12, 12.8), ceilMat);
    ceiling2.position.set(cx, H2.ceilY, cz); hall2.add(ceiling2);
    const cBeams2 = [];
    for (let z = -3.6; z >= -14.0; z -= 1.45) cBeams2.push({ p: [cx, H2.ceilY - 0.16, z], s: [18.2, 0.26, 0.26] });
    makeInst(UNIT_BOX, ceilBeamMat, cBeams2, hall2);

    // 뒤벽 · 좌우 측벽(격자 창호)
    const backWall2 = new THREE.Mesh(new THREE.BoxGeometry(19.4, H2.ceilY - 0.9, 0.3), M.plaster);
    backWall2.position.set(cx, (H2.ceilY + 0.9) / 2, H2.backZ); backWall2.receiveShadow = true; hall2.add(backWall2);
    const backPanel2 = new THREE.Mesh(new THREE.BoxGeometry(19.4, 1.05, 0.34), M.woodDark);
    backPanel2.position.set(cx, 1.425, H2.backZ + 0.02); hall2.add(backPanel2);

    const lat2Mat = latticeMat.clone();
    lat2Mat.map = texLattice.clone(); lat2Mat.map.wrapS = lat2Mat.map.wrapT = THREE.RepeatWrapping;
    lat2Mat.map.repeat.set(12.0 / 2.25, 6.95 / 2.25); lat2Mat.map.needsUpdate = true;
    const bandMat2 = M.dancheong.clone();
    bandMat2.map = texDancheong.clone(); bandMat2.map.wrapS = bandMat2.map.wrapT = THREE.RepeatWrapping; bandMat2.map.repeat.set(13, 1); bandMat2.map.needsUpdate = true;
    const winB2 = 1.95, winT2 = 8.9, WX2 = 9.35;
    [-1, 1].forEach((sx) => {
      const wx = cx + sx * WX2;
      const wpan = new THREE.Mesh(new THREE.BoxGeometry(0.34, winB2 - 0.9, 12.8), M.woodDark); wpan.position.set(wx, 0.9 + (winB2 - 0.9) / 2, cz); hall2.add(wpan);
      const wup = new THREE.Mesh(new THREE.BoxGeometry(0.32, H2.ceilY - winT2, 12.8), M.plaster); wup.position.set(wx, (H2.ceilY + winT2) / 2, cz); hall2.add(wup);
      const lat = new THREE.Mesh(new THREE.PlaneGeometry(12.0, winT2 - winB2), lat2Mat);
      lat.position.set(cx + sx * (WX2 - 0.05), (winB2 + winT2) / 2, cz); lat.rotation.y = sx * Math.PI / 2; hall2.add(lat);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 12.8), bandMat2); band.position.set(cx + sx * (WX2 - 0.16), winT2 + 0.34, cz); hall2.add(band);
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 12.8), M.woodDark); rail2.position.set(cx + sx * (WX2 - 0.16), winT2, cz); hall2.add(rail2);
    });
    const frames2 = [];
    [-1, 1].forEach((sx) => {
      const fx = cx + sx * (WX2 - 0.03);
      const yc = (winB2 + winT2) / 2, wh = winT2 - winB2;
      [[winB2, 0.22], [yc, 0.16], [winT2, 0.26]].forEach(([y, h]) => frames2.push({ p: [fx, y, cz], s: [0.38, h, 12.2] }));
      [-14.4, -11.5, -8.5, -5.5, -2.5].forEach((z) => frames2.push({ p: [fx, yc, z], s: [0.38, wh, 0.16] }));
    });
    makeInst(UNIT_BOX, M.woodRedDark, frames2, hall2);

    // 기와지붕 (팔작지붕 곡면)
    const RHX = 9.0, RHW = 3.0, RHD = 6.6;
    const roofHalf2 = (sign) => {
      const su = 26, sv = 7, pos = [], uvs = [], idx = [];
      for (let iv = 0; iv <= sv; iv++) {
        const v = iv / sv;
        for (let iu = 0; iu <= su; iu++) {
          const u = (iu / su) * 2 - 1, ax = Math.abs(u);
          const x = cx + u * (RHX + RHW * Math.pow(v, 0.9));
          const z = cz + sign * (v * RHD + ax * ax * 0.8 * v * v);
          let y = H2.apexY - (H2.apexY - H2.eaveY) * Math.pow(v, 0.82);
          y += 1.05 * Math.pow(ax, 2.4) * Math.pow(v, 2);
          pos.push(x, y, z); uvs.push((u * 0.5 + 0.5) * 4.6, v * 5.8);
        }
      }
      for (let iv = 0; iv < sv; iv++) for (let iu = 0; iu < su; iu++) {
        const a = iv * (su + 1) + iu, b = a + 1, c = a + (su + 1), d = c + 1;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const eaveTrim2 = (sign) => {
      const su = 24, pos = [], idx = [];
      for (let iu = 0; iu <= su; iu++) {
        const u = (iu / su) * 2 - 1, ax = Math.abs(u);
        const x = cx + u * (RHX + RHW);
        const z = cz + sign * (RHD + ax * ax * 0.8);
        const y = H2.eaveY + 1.05 * Math.pow(ax, 2.4);
        pos.push(x, y + 0.02, z, x, y - 0.28, z);
      }
      for (let iu = 0; iu < su; iu++) {
        const a = iu * 2, b = a + 1, c = a + 2, d = a + 3;
        if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const roof2F = new THREE.Mesh(roofHalf2(1), M.roof); roof2F.receiveShadow = true;
    const roof2B = new THREE.Mesh(roofHalf2(-1), M.roof); roof2B.receiveShadow = true;
    hall2.add(roof2F, roof2B);
    hall2.add(new THREE.Mesh(eaveTrim2(1), M.eaveTrim), new THREE.Mesh(eaveTrim2(-1), M.eaveTrim));
    const ridge2 = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.66, 0.76), M.roofRidge); ridge2.position.set(cx, H2.apexY - 0.1, cz); hall2.add(ridge2);
    const ridge2Top = new THREE.Mesh(new THREE.BoxGeometry(17.9, 0.18, 0.38), new THREE.MeshStandardMaterial({ color: 0x4c565c, roughness: 0.8 })); ridge2Top.position.set(cx, H2.apexY + 0.24, cz); hall2.add(ridge2Top);
    const ornCone2 = [], ornBox2 = [];
    [-1, 1].forEach((sx) => {
      ornCone2.push({ p: [cx + sx * 8.4, H2.apexY + 0.44, cz], s: [0.62, 1.08, 0.62], r: [0, 0, -sx * 0.3] });
      ornBox2.push({ p: [cx + sx * 8.3, H2.apexY + 0.12, cz], s: [0.6, 0.52, 0.78] });
    });
    makeInst(new THREE.ConeGeometry(1, 1, 6), M.roofRidge, ornCone2, hall2);
    makeInst(UNIT_BOX, M.roofRidge, ornBox2, hall2);
    const fin2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), M.gold); fin2.position.set(cx, H2.apexY + 0.52, cz); hall2.add(fin2);
    const fin2s = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.2, 0.42, 10), M.goldDark); fin2s.position.set(cx, H2.apexY + 0.3, cz); hall2.add(fin2s);

    // 처마 서까래 (인스턴스 2콜)
    const nR = 32;
    const rafItems = [], tipItems = [];
    for (let i = 0; i < nR; i++) {
      const x = cx - 8.9 + i * (17.8 / (nR - 1));
      const cyR = H2.eaveY + 0.16, czR = cz + RHD + 0.3;
      rafItems.push({ p: [x, cyR, czR], r: [1.99, 0, 0], s: 1 });
      tipItems.push({ p: [x, cyR - 0.534, czR + 1.207], r: [1.99, 0, 0], s: 1 });
    }
    makeInst(new THREE.CylinderGeometry(0.07, 0.07, 2.5, 6), new THREE.MeshStandardMaterial({ color: 0x2a6b58, roughness: 0.8 }), rafItems, hall2);
    makeInst(new THREE.CylinderGeometry(0.082, 0.082, 0.15, 8), new THREE.MeshStandardMaterial({ color: 0xf1e7cf, roughness: 0.8 }), tipItems, hall2);
    // 처마 밑 천장판 (단청)
    const soffit2Mat = M.dancheong.clone();
    soffit2Mat.side = THREE.DoubleSide;
    soffit2Mat.map = texDancheong.clone(); soffit2Mat.map.wrapS = soffit2Mat.map.wrapT = THREE.RepeatWrapping; soffit2Mat.map.repeat.set(18, 1); soffit2Mat.map.needsUpdate = true;
    soffit2Mat.emissive = new THREE.Color(0x0d3327); soffit2Mat.emissiveIntensity = 0.55; soffit2Mat.color = new THREE.Color(0x9a9a9a);
    const soffit2 = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.1, 2.1), soffit2Mat);
    soffit2.position.set(cx, H2.eaveY + 0.12, cz + RHD + 0.35); hall2.add(soffit2);

    // 현판 「제2대웅전」
    {
      const pm2 = new THREE.MeshStandardMaterial({ map: texPlaque('제2대웅전'), roughness: 0.45, metalness: 0.4, emissive: 0x2a1a04, emissiveIntensity: 0.4 });
      const plq = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.36, 0.16), pm2); plq.position.set(cx, 8.98, -2.02); plq.castShadow = true; hall2.add(plq);
      const plqF = new THREE.Mesh(new THREE.BoxGeometry(4.56, 1.6, 0.1), M.woodRedDark); plqF.position.set(cx, 8.98, -2.13); hall2.add(plqF);
      [-1, 1].forEach((sx) => { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), M.woodDark); rope.position.set(cx + sx * 1.6, 9.66, -2.06); hall2.add(rope); });
    }

    // 불단 (수미단) + 연화대좌 3기
    const altar2 = new THREE.Group(); hall2.add(altar2);
    put(altar2, new THREE.BoxGeometry(12.5, 1.1, 3.4), M.woodDark, cx, 1.45, -13.6);
    put(altar2, new THREE.BoxGeometry(12.1, 0.8, 0.06), M.dancheong, cx, 1.45, -11.86);
    put(altar2, new THREE.BoxGeometry(12.65, 0.12, 3.5), M.gold, cx, 2.02, -13.6);
    // v3.8.1: 아래 단을 앞으로 0.1m 늘리고(현관 끝 z −11.21) 위 단을 불단 앞면에 바짝 붙여(z −12.15)
    //         촛불 앞 명패가 놓일 턱을 넓혔다
    put(altar2, new THREE.BoxGeometry(10.2, 0.34, 0.8), M.woodRedDark, cx, 1.07, -11.61);
    put(altar2, new THREE.BoxGeometry(9.2, 0.3, 0.6), M.woodRedDark, cx, 1.32, -12.15);
    // 3D 청동 연화 좌대 (v3.8.2) — 와불상이 모셔지는 2단 청동 대좌 · 연꽃잎 띠 · 금빛 테
    {
      const DW = 12.75, DZ = -13.32;          // 폭 · 중심 z
      const recBronze = new THREE.MeshStandardMaterial({ color: 0x77714a, metalness: 0.56, roughness: 0.5, emissive: 0x1d1909, emissiveIntensity: 0.26, envMapIntensity: 0.65 });
      const recBronzeDark = new THREE.MeshStandardMaterial({ color: 0x4e4b36, metalness: 0.5, roughness: 0.6, emissive: 0x130f06, emissiveIntensity: 0.22, envMapIntensity: 0.5 });
      put(altar2, new THREE.BoxGeometry(DW, 0.16, 2.24), recBronzeDark, cx, 2.16, DZ);         // 아래 단 (2.08~2.24 · z −14.44~−12.20)
      put(altar2, new THREE.BoxGeometry(DW - 0.3, 0.20, 2.0), recBronze, cx, 2.34, DZ);       // 위 단 (2.24~2.44 · z −14.32~−12.32)
      makeInst(UNIT_BOX, M.gold, [
        { p: [cx, 2.443, DZ + 0.995], s: [DW - 0.28, 0.035, 0.05] },
        { p: [cx, 2.236, DZ + 1.005], s: [DW - 0.2, 0.04, 0.055] },
        { p: [cx, 2.09, DZ + 1.125], s: [DW + 0.04, 0.035, 0.055] }
      ], altar2);
      // 연꽃잎 띠 — 위 단 앞면(15장)과 양옆면(5장씩)
      const dPetals = [];
      const nP = 15, span = DW - 0.9;
      for (let i = 0; i < nP; i++) {
        const x = cx - span / 2 + (i / (nP - 1)) * span;
        dPetals.push({ p: [x, 2.335, DZ + 1.0 + 0.025], r: [0.1, 0, 0], s: [0.6, 0.33, 0.16] });
      }
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          dPetals.push({ p: [cx + sx * (DW / 2 - 0.145), 2.335, DZ - 0.72 + i * 0.36], r: [0.1, sx * Math.PI / 2, 0], s: [0.5, 0.29, 0.14] });
        }
      }
      makeInst(new THREE.SphereGeometry(0.5, 10, 8), lotusPetal, dPetals, altar2);
      reclineInfo.dais = { top: 2.44, width: DW, z0: DZ - 1.12, z1: DZ + 1.12 };
    }

    // 후불탱화 (v3.8.2) — 금빛 연화 만다라 · 보리수 · 법륜 · 단청 장엄 (16.4×9.22m)
    {
      const TGW = 16.4, TGH = TGW * 756 / 1344;   // 16.4 × 9.225m
      const tgY = 1.0 + TGH / 2;                  // y 1.0 ~ 10.225
      const tgBackMat = new THREE.MeshStandardMaterial({ color: 0x2f1e0d, roughness: 0.86, emissive: 0x1b1006, emissiveIntensity: 0.5 });
      const tgBacking = new THREE.Mesh(new THREE.PlaneGeometry(TGW + 0.08, TGH + 0.08), tgBackMat);
      tgBacking.position.set(cx, tgY, H2.backZ + 0.17); hall2.add(tgBacking);
      const tgMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.04, emissive: 0xffffff, emissiveIntensity: 0.40 });
      const tgMesh = new THREE.Mesh(new THREE.PlaneGeometry(TGW, TGH), tgMat);
      tgMesh.name = 'hall2Taenghwa'; tgMesh.position.set(cx, tgY, H2.backZ + 0.215); hall2.add(tgMesh);
      const tgAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
      const tgLoader = new THREE.TextureLoader();
      tgLoader.load(tgAsset('assets/hall2-taenghwa.webp?v=3.18.3'), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
        tgMat.map = tex; tgMat.emissiveMap = tex; tgMat.needsUpdate = true;
        reclineInfo.taenghwaTex = tex;
      }, undefined, () => {});
      const tgFrameMat = new THREE.MeshStandardMaterial({ color: 0xa8772a, metalness: 0.62, roughness: 0.42, emissive: 0x3a2408, emissiveIntensity: 0.42 });
      makeInst(UNIT_BOX, tgFrameMat, [
        { p: [cx, tgY + TGH / 2 + 0.09, H2.backZ + 0.235], s: [TGW + 0.36, 0.2, 0.12] },
        { p: [cx, tgY - TGH / 2 - 0.09, H2.backZ + 0.235], s: [TGW + 0.36, 0.2, 0.12] },
        { p: [cx - TGW / 2 - 0.09, tgY, H2.backZ + 0.235], s: [0.2, TGH + 0.36, 0.12] },
        { p: [cx + TGW / 2 + 0.09, tgY, H2.backZ + 0.235], s: [0.2, TGH + 0.36, 0.12] }
      ], hall2);
      reclineInfo.taenghwa = { x: cx, y: tgY, w: TGW, h: +TGH.toFixed(3), z: H2.backZ + 0.215 };
    }

    /* ══════════ v3.8.2 — 제2대웅전 와불상(열반상) + 3D 청동 볼륨 · 금빛 두광 ══════════
       대표님이 보내주신 청동 와불 사진(흰 배경 → 투명)을 불단 위에 웅장하게 모신다.
       · 앞면: 실사 사진(알파 매트 · 노멀맵)을 높이맵으로 살짝 부푼 입체 릴리프로
       · 뒷면: 실루엣을 따라 도톰하게 부푼 청동 볼륨(녹청 · 만다라 문양) — 옆·뒤에서도 종이처럼 얇지 않다
       · 3D 금빛 두광(머리 뒤 원광 · 광선 · 연꽃 · 금테 2겹)
       로컬 좌표: y=0 은 좌대 위(사진 밑변) · 정면 +z · 폭 12.2m × 높이 ≈ 4.75m */
    {
      const REC = {
        w: 12.2, h: 12.2 * 738 / 1894,        // 12.2 × 4.754m (사진 1894×738 비율)
        depthFront: 0.50, depthBack: 0.72,
        headU: 0.14, headV: 0.845, haloR: 1.46,
        x: cx, y: 2.44, z: -13.15
      };
      reclineInfo.width = REC.w; reclineInfo.height = +REC.h.toFixed(3); reclineInfo.thickness = +(REC.depthFront + REC.depthBack).toFixed(2);
      const recAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
      const recLoader = new THREE.TextureLoader();

      // 앞면 재질 — 실사 청동 와불(투명 알파 매트 · 노멀맵 · 은은한 자체 발광으로 어두운 법당에서도 또렷)
      const recPhotoMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.52, metalness: 0.30, envMapIntensity: 0.6,
        emissive: 0xffffff, emissiveIntensity: 0.36,
        alphaTest: 0.46, alphaToCoverage: false, side: THREE.FrontSide
      });
      recLoader.load(recAsset('assets/recline-v382.webp?v=3.18.3'), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
        recPhotoMat.map = tex; recPhotoMat.emissiveMap = tex; recPhotoMat.needsUpdate = true;
      }, undefined, () => {});
      recLoader.load(recAsset('assets/recline-v382-normal.webp?v=3.18.3'), (tex) => {
        tex.anisotropy = maxAniso;
        recPhotoMat.normalMap = tex; recPhotoMat.normalScale.set(1.0, 1.0); recPhotoMat.needsUpdate = true;
      }, undefined, () => {});

      // 뒷면(청동 볼륨) 텍스처 — 녹청 바탕에 거신광 홈 · 연화 만다라 · 구름 문양을 새긴다
      const texRecBack = canvasTex(2048, 800, (g, w, h) => {
        const bg = g.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#a08c58'); bg.addColorStop(0.42, '#c2ac6c'); bg.addColorStop(1, '#7c6b44');
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        g.save(); g.scale(w / 1024, h / 400);      // 1024×400 기준 좌표로 그린다
        for (let i = 0; i < 720; i++) {
          const r = 8 + Math.random() * 44;
          g.fillStyle = Math.random() > 0.5 ? 'rgba(58,92,76,0.13)' : 'rgba(226,208,150,0.08)';
          g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 400, r, r * (0.4 + Math.random() * 0.5), Math.random() * 3.14, 0, Math.PI * 2); g.fill();
        }
        // 거신광 동심 홈 (바깥 → 안쪽 5겹)
        for (let k = 0; k < 5; k++) {
          const inset = 16 + k * 22;
          g.strokeStyle = 'rgba(40,32,16,0.55)'; g.lineWidth = 5;
          g.beginPath(); g.roundRect(inset, inset, 1024 - inset * 2, 400 - inset * 2, 30 + k * 8); g.stroke();
          g.strokeStyle = 'rgba(248,226,158,0.42)'; g.lineWidth = 2;
          g.beginPath(); g.roundRect(inset + 5, inset + 5, 1024 - inset * 2 - 10, 400 - inset * 2 - 10, 26 + k * 8); g.stroke();
        }
        // 연화 만다라 (가운데) — 2겹 연꽃잎 + 중심 진주알
        const mx = 512, my = 200;
        for (let ring = 0; ring < 2; ring++) {
          const n = ring ? 16 : 12, rr = ring ? 118 : 78;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + ring * 0.2;
            g.save(); g.translate(mx + Math.cos(a) * rr, my + Math.sin(a) * rr * 0.92); g.rotate(a + Math.PI / 2);
            g.fillStyle = ring ? 'rgba(232,206,132,0.22)' : 'rgba(240,214,140,0.30)';
            g.strokeStyle = 'rgba(40,32,16,0.6)'; g.lineWidth = 3.5;
            g.beginPath(); g.ellipse(0, 0, 15, 34, 0, 0, Math.PI * 2); g.fill(); g.stroke();
            g.strokeStyle = 'rgba(250,230,168,0.55)'; g.lineWidth = 1.8;
            g.beginPath(); g.ellipse(0, 0, 9, 26, 0, 0, Math.PI * 2); g.stroke();
            g.restore();
          }
        }
        g.fillStyle = 'rgba(250,230,168,0.68)'; g.beginPath(); g.arc(mx, my, 22, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(40,32,16,0.6)'; g.beginPath(); g.arc(mx, my, 10, 0, Math.PI * 2); g.fill();
        // 위·아래 가장자리 금빛 구름 띠
        g.strokeStyle = 'rgba(248,226,158,0.48)'; g.lineWidth = 3;
        for (let i = 0; i < 16; i++) {
          const x0 = 40 + i * (1024 - 80) / 15;
          g.beginPath(); g.arc(x0, 24, 12, 0.15 * Math.PI, 1.1 * Math.PI); g.stroke();
          g.beginPath(); g.arc(x0, 400 - 24, 12, -0.85 * Math.PI, 0.1 * Math.PI); g.stroke();
        }
        g.restore();
        const vg = g.createRadialGradient(w * 0.5, h * 0.5, h * 0.3, w * 0.5, h * 0.5, w * 0.62);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,16,8,0.42)');
        g.fillStyle = vg; g.fillRect(0, 0, w, h);
      });
      const recBackMat = new THREE.MeshStandardMaterial({
        map: texRecBack, emissiveMap: texRecBack, emissive: 0xffffff, emissiveIntensity: 0.72,
        roughness: 0.60, metalness: 0.40, envMapIntensity: 0.6, side: THREE.DoubleSide
      });
      reclineInfo.photoMat = recPhotoMat; reclineInfo.backMat = recBackMat;   // v3.14.2 야간 경관조명 등록용

      // 높이맵(R=앞면 깊이 · G=뒷면 두께 · B=돔 · A=마스크) → 닫힌 입체 메쉬 2장
      const buildReclineRelief = (hm) => {
        const gw = hm.width, gh = hm.height, px = hm.data, n = gw * gh;
        const posF = new Float32Array(n * 3), posB = new Float32Array(n * 3), uvs = new Float32Array(n * 2);
        const al = new Float32Array(n);
        for (let j = 0; j < gh; j++) {
          const v = 1 - j / (gh - 1);
          for (let i = 0; i < gw; i++) {
            const k = j * gw + i, o = k * 4, u = i / (gw - 1);
            const x = (u - 0.5) * REC.w, y = v * REC.h;
            posF[k * 3] = x; posF[k * 3 + 1] = y; posF[k * 3 + 2] = (px[o] / 255) * REC.depthFront;
            posB[k * 3] = x; posB[k * 3 + 1] = y; posB[k * 3 + 2] = -(px[o + 1] / 255) * REC.depthBack - 0.02;
            uvs[k * 2] = u; uvs[k * 2 + 1] = v;
            al[k] = px[o + 3] / 255;
          }
        }
        const idxF = [], idxB = [];
        for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
          const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
          const mxA = Math.max(al[a], al[b], al[c], al[d]);
          if (mxA < 0.08) continue;
          idxF.push(a, c, b, b, c, d);   // 앞면(+z)
          // 뒷면(청동 볼륨)은 한 칸 안쪽으로 살짝 줄여 만든다 — 앞면 실루엣 밖으로 삐져나와 어두운 테가 보이지 않게
          if ((al[a] + al[b] + al[c] + al[d]) * 0.25 > 0.32) idxB.push(a, b, c, b, d, c);   // 뒷면(−z)
        }
        const mk = (pos, idx) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
          g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
          return g;
        };
        return { front: mk(posF, idxF), back: mk(posB, idxB) };
      };

      const recGroup = new THREE.Group();
      recGroup.name = 'hall2ReclineBuddha';
      recGroup.position.set(REC.x, REC.y, REC.z);
      hall2.add(recGroup);
      reclineInfo.main = recGroup;
      reclineInfo.box = { x: [REC.x - REC.w / 2, REC.x + REC.w / 2], y: [REC.y, REC.y + REC.h], z: [REC.z - REC.depthBack, REC.z + REC.depthFront] };

      // (1) 사진 패널 — 높이맵이 오기 전(또는 실패 시)에는 평면 실사로 먼저 보여 준다
      const flatPhoto = new THREE.Mesh(new THREE.PlaneGeometry(REC.w, REC.h), recPhotoMat);
      flatPhoto.name = 'reclineFlatPhoto'; flatPhoto.position.set(0, REC.h / 2, 0.001);
      recGroup.add(flatPhoto);

      // (2) 높이맵 → 앞(부푼 사진)·뒤(청동 볼륨) 입체 메쉬
      const recHmImg = new Image();
      recHmImg.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = recHmImg.naturalWidth || recHmImg.width; cv.height = recHmImg.naturalHeight || recHmImg.height;
          const g2 = cv.getContext('2d', { willReadFrequently: true });
          g2.drawImage(recHmImg, 0, 0);
          const geo = buildReclineRelief(g2.getImageData(0, 0, cv.width, cv.height));
          recGroup.remove(flatPhoto);
          const back = new THREE.Mesh(geo.back, recBackMat); back.name = 'reclineBack';
          const front = new THREE.Mesh(geo.front, recPhotoMat); front.name = 'reclineFront';
          recGroup.add(back, front);
          reclineInfo.relief = true; reclineInfo.geo = geo;
          reclineInfo.front = front; reclineInfo.back = back;
        } catch (e) { /* 실패 시 평면 사진 유지 */ }
      };
      recHmImg.onerror = () => {};
      recHmImg.src = recAsset('assets/recline-v382-height.png?v=3.18.3');

      // (3) 3D 금빛 두광 — 머리 뒤 원광(광선·연꽃잎·동심 테) 캔버스 + 입체 금테 2겹
      const texRecHalo = canvasTex(512, 512, (g, w, h) => {
        const c0 = w / 2, R = w / 2;
        g.clearRect(0, 0, w, h);
        const rg = g.createRadialGradient(c0, c0, 8, c0, c0, R);
        rg.addColorStop(0, 'rgba(255,246,204,0.95)');
        rg.addColorStop(0.34, 'rgba(255,214,112,0.66)');
        rg.addColorStop(0.72, 'rgba(228,156,56,0.36)');
        rg.addColorStop(1, 'rgba(158,88,22,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(c0, c0, R, 0, Math.PI * 2); g.fill();
        // 금빛 광선 32줄
        for (let i = 0; i < 32; i++) {
          const a = (i / 32) * Math.PI * 2;
          g.save(); g.translate(c0, c0); g.rotate(a);
          const gr = g.createLinearGradient(0, -R * 0.4, 0, -R * 0.98);
          gr.addColorStop(0, 'rgba(255,236,170,0.55)'); gr.addColorStop(1, 'rgba(255,214,120,0)');
          g.fillStyle = gr;
          g.beginPath(); g.moveTo(-R * 0.028, -R * 0.42); g.lineTo(R * 0.028, -R * 0.42); g.lineTo(R * 0.07, -R * 0.98); g.lineTo(-R * 0.07, -R * 0.98); g.closePath(); g.fill();
          g.restore();
        }
        // 연꽃잎 16장 (가운데 테 둘레)
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          g.save(); g.translate(c0 + Math.cos(a) * R * 0.62, c0 + Math.sin(a) * R * 0.62); g.rotate(a + Math.PI / 2);
          g.fillStyle = 'rgba(255,226,150,0.34)'; g.strokeStyle = 'rgba(255,244,206,0.72)'; g.lineWidth = 3;
          g.beginPath(); g.ellipse(0, 0, R * 0.085, R * 0.16, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          g.restore();
        }
        // 동심 테 3겹
        [0.42, 0.78, 0.96].forEach((f, k) => {
          g.strokeStyle = k === 1 ? 'rgba(255,238,178,0.85)' : 'rgba(255,214,120,0.55)';
          g.lineWidth = k === 1 ? 6 : 3;
          g.beginPath(); g.arc(c0, c0, R * f, 0, Math.PI * 2); g.stroke();
        });
      });
      const hx = (REC.headU - 0.5) * REC.w, hy = REC.headV * REC.h;
      const recHalo = new THREE.Mesh(
        new THREE.CircleGeometry(REC.haloR, 64),
        new THREE.MeshBasicMaterial({ map: texRecHalo, transparent: true, opacity: 0.96, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
      );
      recHalo.name = 'reclineHalo'; recHalo.position.set(hx, hy, -0.26);
      recGroup.add(recHalo);
      const recHaloRing = new THREE.Mesh(new THREE.TorusGeometry(REC.haloR, 0.05, 8, 60), GOLD_L);
      recHaloRing.position.set(hx, hy, -0.22); recGroup.add(recHaloRing);
      const recHaloRing2 = new THREE.Mesh(new THREE.TorusGeometry(REC.haloR * 0.86, 0.026, 8, 52), M.gold);
      recHaloRing2.position.set(hx, hy, -0.21); recGroup.add(recHaloRing2);
      reclineInfo.halo = { x: REC.x + hx, y: REC.y + hy, z: REC.z - 0.26, r: REC.haloR };
    }

    // 제2대웅전 방석 40석 (제1대웅전과 같은 목록에 넣어 도반·시선·멀티플레이가 함께 쓴다)
    {
      const G = CUSHION_GRID2;
      const n = G.colX.length * 2 * G.rows;
      const tops2 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.085, 0.8), new THREE.MeshStandardMaterial({ color: 0x45523f, roughness: 0.95 }), n);
      const bases2 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.07, 0.9), new THREE.MeshStandardMaterial({ color: 0x2b352a, roughness: 0.95 }), n);
      const trims2 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.012, 0.035), new THREE.MeshStandardMaterial({ color: 0xb99a4e, roughness: 0.7, metalness: 0.3 }), n);
      const cols2 = [];
      for (const sx of [-1, 1]) for (const cxx of G.colX) cols2.push(sx * cxx);
      cols2.sort((a, b) => a - b);
      let i = 0;
      for (let r = 0; r < G.rows; r++) {
        const z = G.rowStartZ - r * G.rowGap;
        for (const ox of cols2) {
          const x = G.cx + ox;
          cushionSlots.push({ id: `cushion2-${String(i + 1).padStart(2, '0')}`, index: 100 + i, x, z, y: G.y, row: r, occupied: null });
          _q.identity(); _s3.set(1, 1, 1);
          _p3.set(x, G.y + 0.036, z); _m4.compose(_p3, _q, _s3); bases2.setMatrixAt(i, _m4);
          _p3.set(x, G.y + 0.1, z); _m4.compose(_p3, _q, _s3); tops2.setMatrixAt(i, _m4);
          _p3.set(x, G.y + 0.15, z + 0.37); _m4.compose(_p3, _q, _s3); trims2.setMatrixAt(i, _m4);
          i++;
        }
      }
      tops2.receiveShadow = true; bases2.receiveShadow = true;
      hall2.add(bases2, tops2, trims2);
    }
  }

  /* ══════════ 제3대웅전 — 산언덕 최고봉의 2층 중층 전각 (v3.11.0 전면 리뉴얼) ══════════
     제1·제2대웅전(단층 사각 법당)과 확연히 다른 위계의 중층 전각:
       · 2단 화강암 기단(상층 23×20m · 하층 25.8×22.8m) + 돌난간 + 폭 9.2m 웅장한 3단 돌계단(소맷돌)
       · 1층(20×15m · 천장 12.2m) 붉은 기둥 12기 · 청록 단청 들보 · 격자 창호 · 팔작 하층 지붕(스커트)
       · 2층(13.6×8.8m) 붉은 기둥·격자 창호·단청 · 팔작 상층 지붕(용마루·치두·금빛 상륜)
       · 후불탱화(18.6×9.3m) · 3D 팔각 연화 좌대 · 약사여래 입체 릴리프(청동 뒷면 볼륨 · 금빛 광휘)
     로컬 좌표: +z = 서쪽(정면 · 참배객) · +x = 세계 +z(남쪽) — ry = −π/2 */
  const hall3 = new THREE.Group();
  hall3.position.set(HALL3.cx, HILL.H, HALL3.cz);
  hall3.rotation.y = HALL3.ry;
  root.add(hall3);
  const triad3Info = { main: null, relief: false };
  {
    const H3 = HALL3;
    const FL = 0.9;
    const CEIL1 = 12.2;                 // 1층 천장
    const W2X = 6.8, D2Z = 4.4;         // 2층 몸체 반폭 (13.6 × 8.8m)
    const CEIL2 = 20.6;                 // 2층 벽 상단
    // 1층 팔작 하층 지붕(2층 벽 둘레를 감싸는 사모/팔작 스커트 지붕)
    const EX1 = 12.9, EZ1 = 8.8, HY1 = 17.0, EAVE1 = 13.7, LIFT1 = 1.3;
    // 2층 팔작 상층 지붕
    const RHX2 = 6.4, RHW2 = 2.8, RHD2 = 4.9, EAVE2 = 21.0, APEX2 = 26.8, LIFT2 = 1.2;

    /* ── 1) 2단 화강암 기단 · 마루 · 웅장한 계단 · 소맷돌 · 돌난간 ── */
    const plat3LowMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xd9d0ba });
    plat3LowMat.map.wrapS = plat3LowMat.map.wrapT = THREE.RepeatWrapping; plat3LowMat.map.repeat.set(12, 10); plat3LowMat.map.needsUpdate = true;
    const plat3Mat = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xe7dfcc });
    plat3Mat.map.wrapS = plat3Mat.map.wrapT = THREE.RepeatWrapping; plat3Mat.map.repeat.set(10, 9); plat3Mat.map.needsUpdate = true;
    const plat3Low = new THREE.Mesh(new THREE.BoxGeometry(H3.platLowX * 2, 1.5, H3.platLowZ * 2), plat3LowMat);
    plat3Low.position.set(0, 0.45 - 0.75, 0); plat3Low.receiveShadow = true; plat3Low.castShadow = true; hall3.add(plat3Low);
    const plat3 = new THREE.Mesh(new THREE.BoxGeometry(H3.platHalfX * 2, 1.5, H3.platHalfZ * 2), plat3Mat);
    plat3.position.set(0, 0.9 - 0.75, 0); plat3.receiveShadow = true; plat3.castShadow = true; hall3.add(plat3);
    const floor3 = new THREE.Mesh(new THREE.BoxGeometry(H3.w, 0.07, H3.d), M.woodFloor);
    floor3.position.set(0, 0.868, 0); floor3.receiveShadow = true; hall3.add(floor3);

    // 3단 돌계단 (폭 9.2m · tread 0.5m · rise 0.225m)
    const stepMat3 = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xe0d9c6 });
    stepMat3.map.wrapS = stepMat3.map.wrapT = THREE.RepeatWrapping; stepMat3.map.repeat.set(4, 0.4); stepMat3.map.needsUpdate = true;
    const stepW3 = H3.steps.half * 2, stepD3 = H3.steps.tread;
    makeInst(UNIT_BOX, stepMat3, [
      { p: [0, 0.675 / 2, H3.platHalfZ + stepD3 * 0.5], s: [stepW3, 0.675, stepD3] },
      { p: [0, 0.45 / 2, H3.platHalfZ + stepD3 * 1.5], s: [stepW3, 0.45, stepD3] },
      { p: [0, 0.225 / 2, H3.platHalfZ + stepD3 * 2.5], s: [stepW3, 0.225, stepD3] },
      { p: [0, 0.675 - 0.02, H3.platHalfZ + stepD3 - 0.05], s: [stepW3, 0.045, 0.09] },
      { p: [0, 0.45 - 0.02, H3.platHalfZ + stepD3 * 2 - 0.05], s: [stepW3, 0.045, 0.09] },
      { p: [0, 0.225 - 0.02, H3.platHalfZ + stepD3 * 3 - 0.05], s: [stepW3, 0.045, 0.09] }
    ], hall3);
    // 계단 소맷돌(돌난간벽) · 끝 기둥
    {
      const cheekItems = [], cheekCaps = [];
      [-1, 1].forEach((sx) => {
        const cx3 = sx * (H3.steps.half + 0.26);
        [[0.28, H3.platHalfZ + stepD3 * 0.5], [0.50, H3.platHalfZ + stepD3 * 1.5], [0.72, H3.platHalfZ + stepD3 * 2.5]].forEach(([h, z]) => {
          cheekItems.push({ p: [cx3, h / 2, z], s: [0.44, h, stepD3 + 0.02] });
        });
        cheekCaps.push({ p: [cx3, 0.92, H3.platHalfZ + stepD3 * 3 + 0.22], s: [0.56, 0.92, 0.56] });
        cheekCaps.push({ p: [cx3, 1.28, H3.platHalfZ + 0.1], s: [0.54, 1.28, 0.54] });
      });
      makeInst(UNIT_BOX, M.stonePlain, cheekItems, hall3);
      makeInst(UNIT_BOX, M.stoneDark, cheekCaps, hall3);
    }
    // 기단 돌난간 (상층 기단 가장자리 둘레 — 앞 계단 입구만 비운다)
    {
      const posts = [], caps = [], topRails = [], midRails = [];
      const RX = H3.platHalfX - 0.24, RZ = H3.platHalfZ - 0.24, GAP = H3.steps.half + 0.42;
      const railLine = (x1, z1, x2, z2) => {
        const L = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(-(z2 - z1), x2 - x1);
        const n = Math.max(1, Math.round(L / 1.55));
        for (let i = 0; i <= n; i++) {
          const t = i / n, px = x1 + (x2 - x1) * t, pz = z1 + (z2 - z1) * t;
          posts.push({ p: [px, 0.9 + 0.53, pz], s: [0.2, 1.06, 0.2] });
          caps.push({ p: [px, 0.9 + 1.12, pz], s: [0.28, 0.1, 0.28] });
        }
        topRails.push({ p: [(x1 + x2) / 2, 0.9 + 0.98, (z1 + z2) / 2], r: [0, ang, 0], s: [L + 0.04, 0.12, 0.15] });
        midRails.push({ p: [(x1 + x2) / 2, 0.9 + 0.52, (z1 + z2) / 2], r: [0, ang, 0], s: [L + 0.02, 0.09, 0.11] });
      };
      railLine(-RX, RZ, -GAP, RZ);      // 앞 남쪽
      railLine(GAP, RZ, RX, RZ);        // 앞 북쪽
      railLine(-RX, -RZ, RX, -RZ);      // 뒤
      railLine(-RX, -RZ, -RX, RZ);      // 왼쪽
      railLine(RX, -RZ, RX, RZ);        // 오른쪽
      makeInst(UNIT_BOX, M.stonePlain, posts, hall3);
      makeInst(UNIT_BOX, M.stoneDark, caps, hall3);
      makeInst(UNIT_BOX, M.stonePlain, topRails, hall3);
      makeInst(UNIT_BOX, M.stoneDark, midRails, hall3);
    }

    /* ── 2) 1층 — 붉은 기둥 12기 · 단청 들보 · 천장 · 벽 · 창호 ── */
    const colPos3 = H3.columns;
    const topY3 = 10.1, shaftH3 = topY3 - 1.2;
    makeInst(new THREE.CylinderGeometry(0.52, 0.64, 0.34, 14), M.stonePlain, colPos3.map(([x, z]) => ({ p: [x, 1.07, z], s: 1 })), hall3);
    makeInst(new THREE.CylinderGeometry(0.36, 0.45, 1, 14), M.woodRed, colPos3.map(([x, z]) => ({ p: [x, 1.2 + shaftH3 / 2, z], s: [1, shaftH3, 1] })), hall3);
    makeInst(new THREE.CylinderGeometry(0.47, 0.5, 0.36, 14), new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 }), colPos3.map(([x, z]) => ({ p: [x, topY3 - 0.18, z], s: 1 })), hall3);
    makeInst(new THREE.TorusGeometry(0.47, 0.05, 6, 16), M.gold, colPos3.map(([x, z]) => ({ p: [x, topY3 - 0.72, z], r: [Math.PI / 2, 0, 0], s: 1 })), hall3);

    // 단청 들보 + 기둥머리 공포
    const beamMat3 = M.dancheong.clone();
    beamMat3.map = texDancheong.clone(); beamMat3.map.wrapS = beamMat3.map.wrapT = THREE.RepeatWrapping; beamMat3.map.repeat.set(11, 1); beamMat3.map.needsUpdate = true;
    const addBeam3 = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), beamMat3); b.position.set(x, y, z); b.castShadow = true; hall3.add(b); return b; };
    addBeam3(20.6, 0.7, 0.6, 0, 10.65, 7.0);
    addBeam3(20.6, 0.7, 0.6, 0, 10.65, -7.0);
    addBeam3(0.55, 0.66, 14.6, -9.7, 10.65, 0);
    addBeam3(0.55, 0.66, 14.6, 9.7, 10.65, 0);
    addBeam3(20.0, 0.42, 0.46, 0, 10.12, 7.0);
    const bracketItems = [];
    colPos3.forEach(([x, z]) => {
      bracketItems.push({ p: [x, 10.42, z], s: [1.05, 0.26, 0.86] });
      bracketItems.push({ p: [x, 10.6, z], s: [1.55, 0.22, 1.1] });
    });
    makeInst(UNIT_BOX, beamMat3, bracketItems, hall3);

    // 천장 · 천장 단청 들보
    const ceiling3 = new THREE.Mesh(new THREE.BoxGeometry(19.7, 0.12, 14.7), ceilMat);
    ceiling3.position.set(0, CEIL1, 0); hall3.add(ceiling3);
    const cBeams3 = [];
    for (let z = 6.3; z >= -6.8; z -= 1.5) cBeams3.push({ p: [0, CEIL1 - 0.16, z], s: [19.3, 0.28, 0.28] });
    cBeams3.push({ p: [-4.0, CEIL1 - 0.3, 0], s: [0.3, 0.36, 14.4] });
    cBeams3.push({ p: [4.0, CEIL1 - 0.3, 0], s: [0.3, 0.36, 14.4] });
    makeInst(UNIT_BOX, ceilBeamMat, cBeams3, hall3);

    // 뒤벽 · 좌우 측벽(격자 창호)
    const backWall3 = new THREE.Mesh(new THREE.BoxGeometry(20.3, CEIL1 - 0.9, 0.3), M.plaster);
    backWall3.position.set(0, (CEIL1 + 0.9) / 2, H3.hBack); backWall3.receiveShadow = true; hall3.add(backWall3);
    const backPanel3 = new THREE.Mesh(new THREE.BoxGeometry(20.3, 1.05, 0.34), M.woodDark);
    backPanel3.position.set(0, 1.425, H3.hBack + 0.02); hall3.add(backPanel3);
    const lat3Mat = latticeMat.clone();
    lat3Mat.map = texLattice.clone(); lat3Mat.map.wrapS = lat3Mat.map.wrapT = THREE.RepeatWrapping;
    const winB3 = 2.1, winT3 = 10.1, WX3 = 9.85;
    lat3Mat.map.repeat.set(14.2 / 2.25, (winT3 - winB3) / 2.25); lat3Mat.map.needsUpdate = true;
    const bandMat3 = M.dancheong.clone();
    bandMat3.map = texDancheong.clone(); bandMat3.map.wrapS = bandMat3.map.wrapT = THREE.RepeatWrapping; bandMat3.map.repeat.set(15, 1); bandMat3.map.needsUpdate = true;
    [-1, 1].forEach((sx) => {
      const wx = sx * WX3;
      const wpan = new THREE.Mesh(new THREE.BoxGeometry(0.34, winB3 - 0.9, 14.6), M.woodDark); wpan.position.set(wx, 0.9 + (winB3 - 0.9) / 2, 0); hall3.add(wpan);
      const wup = new THREE.Mesh(new THREE.BoxGeometry(0.32, CEIL1 - winT3, 14.6), M.plaster); wup.position.set(wx, (CEIL1 + winT3) / 2, 0); hall3.add(wup);
      const lat = new THREE.Mesh(new THREE.PlaneGeometry(14.2, winT3 - winB3), lat3Mat);
      lat.position.set(sx * (WX3 - 0.05), (winB3 + winT3) / 2, 0); lat.rotation.y = sx * Math.PI / 2; hall3.add(lat);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 14.6), bandMat3); band.position.set(sx * (WX3 - 0.16), winT3 + 0.34, 0); hall3.add(band);
      const rail3 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 14.6), M.woodDark); rail3.position.set(sx * (WX3 - 0.16), winT3, 0); hall3.add(rail3);
    });
    const frames3 = [];
    [-1, 1].forEach((sx) => {
      const fx = sx * (WX3 - 0.03);
      const yc = (winB3 + winT3) / 2, wh = winT3 - winB3;
      [[winB3, 0.26], [yc, 0.18], [winT3, 0.3]].forEach(([y, h]) => frames3.push({ p: [fx, y, 0], s: [0.4, h, 14.6] }));
      [-6.3, -4.5, -2.7, -0.9, 0.9, 2.7, 4.5, 6.3].forEach((z) => frames3.push({ p: [fx, yc, z], s: [0.4, wh, 0.18] }));
    });
    makeInst(UNIT_BOX, M.woodRedDark, frames3, hall3);
    // 앞면 상부 세살창 띠 (들보 위 ~ 천장)
    {
      const transMat = latticeMat.clone();
      transMat.map = texLattice.clone(); transMat.map.wrapS = transMat.map.wrapT = THREE.RepeatWrapping; transMat.map.repeat.set(19.0 / 2.25, 0.95 / 2.25); transMat.map.needsUpdate = true;
      const tf = new THREE.Mesh(new THREE.PlaneGeometry(19.0, 0.95), transMat);
      tf.position.set(0, 11.55, 7.34); hall3.add(tf);
      put(hall3, new THREE.BoxGeometry(20.0, 0.14, 0.24), M.woodRedDark, 0, 11.04, 7.36);
      put(hall3, new THREE.BoxGeometry(20.0, 0.16, 0.24), M.woodRedDark, 0, 12.08, 7.36);
    }
    // 1층 천장과 1층 지붕 사이 틈막이 띠 — 안에서 올려다볼 때 하늘·지붕 틈이 보이지 않게 막는다
    makeInst(UNIT_BOX, M.plaster, [
      { p: [0, 13.5, 7.42], s: [20.3, 3.0, 0.26] },
      { p: [0, 13.5, -7.42], s: [20.3, 3.0, 0.26] },
      { p: [9.86, 13.75, 0], s: [0.26, 3.1, 14.9] },
      { p: [-9.86, 13.75, 0], s: [0.26, 3.1, 14.9] }
    ], hall3);

    /* ── 3) 1층 팔작 하층 지붕(스커트) · 처마 서까래 · 단청 처마판 ── */
    {
      const su = 44, sv = 8;
      const skirtGeo = (side) => {
        const pos = [], uvs = [], idx = [];
        for (let iv = 0; iv <= sv; iv++) {
          const v = iv / sv;
          for (let iu = 0; iu <= su; iu++) {
            const u = (iu / su) * 2 - 1, ax = Math.abs(u);
            let x, z;
            if (side === 0) { x = u * (W2X + (EX1 - W2X) * v); z = D2Z + (EZ1 - D2Z) * v; }
            else if (side === 1) { x = u * (W2X + (EX1 - W2X) * v); z = -(D2Z + (EZ1 - D2Z) * v); }
            else if (side === 2) { z = u * (D2Z + (EZ1 - D2Z) * v); x = W2X + (EX1 - W2X) * v; }
            else { z = u * (D2Z + (EZ1 - D2Z) * v); x = -(W2X + (EX1 - W2X) * v); }
            const y = HY1 - (HY1 - EAVE1) * Math.pow(v, 0.86) + LIFT1 * Math.pow(ax, 2.4) * Math.pow(v, 2);
            pos.push(x, y, z); uvs.push((u * 0.5 + 0.5) * 6.6, v * 3.2);
          }
        }
        for (let iv = 0; iv < sv; iv++) for (let iu = 0; iu < su; iu++) {
          const a = iv * (su + 1) + iu, b = a + 1, c = a + (su + 1), d = c + 1;
          if (side === 1 || side === 3) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
      };
      const skirtTrimGeo = (side) => {
        const pos = [], idx = [];
        for (let iu = 0; iu <= su; iu++) {
          const u = (iu / su) * 2 - 1, ax = Math.abs(u);
          let x, z;
          if (side === 0) { x = u * EX1; z = EZ1; }
          else if (side === 1) { x = u * EX1; z = -EZ1; }
          else if (side === 2) { z = u * EZ1; x = EX1; }
          else { z = u * EZ1; x = -EX1; }
          const y = EAVE1 + LIFT1 * Math.pow(ax, 2.4);
          pos.push(x, y + 0.02, z, x, y - 0.3, z);
        }
        for (let iu = 0; iu < su; iu++) {
          const a = iu * 2, b = a + 1, c = a + 2, d = a + 3;
          if (side === 1 || side === 3) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
      };
      for (let side = 0; side < 4; side++) {
        const m = new THREE.Mesh(skirtGeo(side), M.roof); m.receiveShadow = true; m.castShadow = true; hall3.add(m);
        hall3.add(new THREE.Mesh(skirtTrimGeo(side), M.eaveTrim));
      }
      // 2층 벽 밑 지붕 이음 띠 (용마루는 없고 2층 벽을 타고 올라가는 중층 지붕)
      makeInst(UNIT_BOX, M.roofRidge, [
        { p: [0, HY1, D2Z + 0.14], s: [W2X * 2 + 0.5, 0.26, 0.32] },
        { p: [0, HY1, -(D2Z + 0.14)], s: [W2X * 2 + 0.5, 0.26, 0.32] },
        { p: [W2X + 0.14, HY1, 0], s: [0.32, 0.26, D2Z * 2 + 0.5] },
        { p: [-(W2X + 0.14), HY1, 0], s: [0.32, 0.26, D2Z * 2 + 0.5] }
      ], hall3);
      // 단청 처마판(soffit)
      const soffit3Mat = M.dancheong.clone();
      soffit3Mat.side = THREE.DoubleSide;
      soffit3Mat.map = texDancheong.clone(); soffit3Mat.map.wrapS = soffit3Mat.map.wrapT = THREE.RepeatWrapping; soffit3Mat.map.repeat.set(24, 1); soffit3Mat.map.needsUpdate = true;
      soffit3Mat.emissive = new THREE.Color(0x0d3327); soffit3Mat.emissiveIntensity = 0.55; soffit3Mat.color = new THREE.Color(0x9a9a9a);
      const soffitF3 = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.1, 1.7), soffit3Mat); soffitF3.position.set(0, EAVE1 + 0.2, 7.85); hall3.add(soffitF3);
      const soffitB3 = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.1, 1.7), soffit3Mat); soffitB3.position.set(0, EAVE1 + 0.2, -7.85); hall3.add(soffitB3);
      const soffitR3 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 17.2), soffit3Mat); soffitR3.position.set(EX1 - 0.85, EAVE1 + 0.2, 0); hall3.add(soffitR3);
      const soffitL3 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 17.2), soffit3Mat); soffitL3.position.set(-(EX1 - 0.85), EAVE1 + 0.2, 0); hall3.add(soffitL3);
      // 처마 서까래 (앞·뒤) · 끝 부연
      const nR = 44;
      const rafItems = [], tipItems = [];
      for (let i = 0; i < nR; i++) {
        const x = -EX1 + 0.25 + i * ((EX1 * 2 - 0.5) / (nR - 1));
        const up = LIFT1 * Math.pow(Math.abs(x) / EX1, 2.4);
        [1, -1].forEach((sd) => {
          const cyR = EAVE1 + 0.26 + up * 0.55, czR = sd * (EZ1 + 0.3);
          rafItems.push({ p: [x, cyR, czR], r: [sd * 1.99, 0, 0], s: 1 });
          tipItems.push({ p: [x, cyR - 0.534, czR + sd * 1.207], r: [sd * 1.99, 0, 0], s: 1 });
        });
      }
      makeInst(new THREE.CylinderGeometry(0.075, 0.075, 2.5, 6), new THREE.MeshStandardMaterial({ color: 0x2a6b58, roughness: 0.8 }), rafItems, hall3);
      makeInst(new THREE.CylinderGeometry(0.088, 0.088, 0.15, 8), new THREE.MeshStandardMaterial({ color: 0xf1e7cf, roughness: 0.8 }), tipItems, hall3);
      // 모서리 추녀장식
      const cornerOrn1 = [];
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => cornerOrn1.push({ p: [sx * EX1, EAVE1 + LIFT1 + 0.12, sz * EZ1], s: [0.4, 0.62, 0.4], r: [sz * 0.5, 0, -sx * 0.5] }));
      makeInst(new THREE.ConeGeometry(1, 1, 5), M.roofRidge, cornerOrn1, hall3);
    }

    /* ── 4) 2층 — 붉은 기둥 · 격자 창호 · 단청 · 팔작 상층 지붕 · 금빛 상륜 ── */
    {
      // 2층 벽체 (앞·뒤·좌우)
      const wallB = new THREE.Mesh(new THREE.BoxGeometry(W2X * 2, CEIL2 - 14.6, 0.26), M.plaster);
      wallB.position.set(0, (CEIL2 + 14.6) / 2, -D2Z); hall3.add(wallB);
      [-1, 1].forEach((sx) => {
        const wallS = new THREE.Mesh(new THREE.BoxGeometry(0.26, CEIL2 - 14.6, D2Z * 2), M.plaster);
        wallS.position.set(sx * (W2X - 0.12), (CEIL2 + 14.6) / 2, 0); hall3.add(wallS);
      });
      const wallF = new THREE.Mesh(new THREE.BoxGeometry(W2X * 2, CEIL2 - 14.6, 0.26), M.plaster);
      wallF.position.set(0, (CEIL2 + 14.6) / 2, D2Z); hall3.add(wallF);
      // 2층 격자 창호 (앞·뒤·좌우) + 붉은 창살 틀
      const lat2FMat = latticeMat.clone();
      lat2FMat.map = texLattice.clone(); lat2FMat.map.wrapS = lat2FMat.map.wrapT = THREE.RepeatWrapping; lat2FMat.map.repeat.set(12.2 / 2.25, 3.0 / 2.25); lat2FMat.map.needsUpdate = true;
      const lat2SMat = latticeMat.clone();
      lat2SMat.map = texLattice.clone(); lat2SMat.map.wrapS = lat2SMat.map.wrapT = THREE.RepeatWrapping; lat2SMat.map.repeat.set(7.6 / 2.25, 3.0 / 2.25); lat2SMat.map.needsUpdate = true;
      const latF2 = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 3.0), lat2FMat); latF2.position.set(0, 18.0, D2Z + 0.16); hall3.add(latF2);
      const latB2 = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 3.0), lat2FMat); latB2.position.set(0, 18.0, -(D2Z + 0.16)); latB2.rotation.y = Math.PI; hall3.add(latB2);
      [-1, 1].forEach((sx) => {
        const lp = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.0), lat2SMat);
        lp.position.set(sx * (W2X + 0.02), 18.0, 0); lp.rotation.y = sx * Math.PI / 2; hall3.add(lp);
      });
      const fr2 = [];
      [1, -1].forEach((sd) => {
        [16.5, 18.0, 19.5].forEach((y, k) => fr2.push({ p: [0, y, sd * (D2Z + 0.19)], s: [12.9, k === 1 ? 0.16 : 0.24, 0.16] }));
        [-6.05, -3.6, -1.2, 1.2, 3.6, 6.05].forEach((x) => fr2.push({ p: [x, 18.0, sd * (D2Z + 0.19)], s: [0.18, 3.1, 0.16] }));
        [16.5, 18.0, 19.5].forEach((y, k) => fr2.push({ p: [sd * (W2X + 0.05), y, 0], s: [0.16, k === 1 ? 0.16 : 0.24, 8.2] }));
        [-3.1, 0, 3.1].forEach((z) => fr2.push({ p: [sd * (W2X + 0.05), 18.0, z], s: [0.16, 3.1, 0.18] }));
      });
      makeInst(UNIT_BOX, M.woodRedDark, fr2, hall3);
      // 2층 하단 목판 띠 · 단청 띠 · 상단 회벽 띠
      const band2Mat = M.dancheong.clone();
      band2Mat.map = texDancheong.clone(); band2Mat.map.wrapS = band2Mat.map.wrapT = THREE.RepeatWrapping; band2Mat.map.repeat.set(9, 1); band2Mat.map.needsUpdate = true;
      makeInst(UNIT_BOX, M.woodDark, [
        { p: [0, 15.42, D2Z + 0.02], s: [W2X * 2 + 0.3, 0.7, 0.3] }, { p: [0, 15.42, -(D2Z + 0.02)], s: [W2X * 2 + 0.3, 0.7, 0.3] },
        { p: [W2X + 0.04, 15.42, 0], s: [0.3, 0.7, D2Z * 2 + 0.3] }, { p: [-(W2X + 0.04), 15.42, 0], s: [0.3, 0.7, D2Z * 2 + 0.3] }
      ], hall3);
      makeInst(UNIT_BOX, band2Mat, [
        { p: [0, 15.95, D2Z + 0.2], s: [W2X * 2 + 0.1, 0.38, 0.16] }, { p: [0, 15.95, -(D2Z + 0.2)], s: [W2X * 2 + 0.1, 0.38, 0.16] },
        { p: [W2X + 0.12, 15.95, 0], s: [0.16, 0.38, D2Z * 2 + 0.1] }, { p: [-(W2X + 0.12), 15.95, 0], s: [0.16, 0.38, D2Z * 2 + 0.1] }
      ], hall3);
      makeInst(UNIT_BOX, M.plaster, [
        { p: [0, 20.08, D2Z + 0.3], s: [W2X * 2 + 0.1, 0.9, 0.12] }, { p: [0, 20.08, -(D2Z + 0.3)], s: [W2X * 2 + 0.1, 0.9, 0.12] }
      ], hall3);
      // 2층 붉은 기둥 12기 + 금빛 고리
      const col2F = [[-W2X, D2Z], [W2X, D2Z], [-2.3, D2Z], [2.3, D2Z], [-W2X, -D2Z], [W2X, -D2Z], [-2.3, -D2Z], [2.3, -D2Z], [-W2X, 0], [W2X, 0]];
      makeInst(new THREE.CylinderGeometry(0.26, 0.32, 5.2, 12), M.woodRed, col2F.map(([x, z]) => ({ p: [x, 17.8, z], s: 1 })), hall3);
      makeInst(new THREE.CylinderGeometry(0.34, 0.36, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 }), col2F.map(([x, z]) => ({ p: [x, 20.25, z], s: 1 })), hall3);
      makeInst(new THREE.TorusGeometry(0.33, 0.045, 6, 14), M.gold, col2F.map(([x, z]) => ({ p: [x, 19.8, z], r: [Math.PI / 2, 0, 0], s: 1 })), hall3);
      // 2층 단청 들보
      const beam2Mat = M.dancheong.clone();
      beam2Mat.map = texDancheong.clone(); beam2Mat.map.wrapS = beam2Mat.map.wrapT = THREE.RepeatWrapping; beam2Mat.map.repeat.set(8, 1); beam2Mat.map.needsUpdate = true;
      makeInst(UNIT_BOX, beam2Mat, [
        { p: [0, 20.42, D2Z], s: [W2X * 2 + 0.7, 0.52, 0.48] }, { p: [0, 20.42, -D2Z], s: [W2X * 2 + 0.7, 0.52, 0.48] },
        { p: [W2X, 20.42, 0], s: [0.48, 0.5, D2Z * 2 + 0.6] }, { p: [-W2X, 20.42, 0], s: [0.48, 0.5, D2Z * 2 + 0.6] }
      ], hall3);

      // 팔작 상층 지붕 (곡면)
      const roofHalf2 = (sign) => {
        const s2u = 38, s2v = 8, pos = [], uvs = [], idx = [];
        for (let iv = 0; iv <= s2v; iv++) {
          const v = iv / s2v;
          for (let iu = 0; iu <= s2u; iu++) {
            const u = (iu / s2u) * 2 - 1, ax = Math.abs(u);
            const x = u * (RHX2 + RHW2 * Math.pow(v, 0.9));
            const z = sign * (v * RHD2 + ax * ax * 0.85 * v * v);
            let y = APEX2 - (APEX2 - EAVE2) * Math.pow(v, 0.82);
            y += LIFT2 * Math.pow(ax, 2.4) * Math.pow(v, 2);
            pos.push(x, y, z); uvs.push((u * 0.5 + 0.5) * 5.6, v * 6.4);
          }
        }
        for (let iv = 0; iv < s2v; iv++) for (let iu = 0; iu < s2u; iu++) {
          const a = iv * (s2u + 1) + iu, b = a + 1, c = a + (s2u + 1), d = c + 1;
          if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
      };
      const eaveTrim2 = (sign) => {
        const s2u = 36, pos = [], idx = [];
        for (let iu = 0; iu <= s2u; iu++) {
          const u = (iu / s2u) * 2 - 1, ax = Math.abs(u);
          const x = u * (RHX2 + RHW2);
          const z = sign * (RHD2 + ax * ax * 0.85);
          const y = EAVE2 + LIFT2 * Math.pow(ax, 2.4);
          pos.push(x, y + 0.02, z, x, y - 0.3, z);
        }
        for (let iu = 0; iu < s2u; iu++) {
          const a = iu * 2, b = a + 1, c = a + 2, d = a + 3;
          if (sign > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
      };
      const roof3F = new THREE.Mesh(roofHalf2(1), M.roof); roof3F.receiveShadow = true; roof3F.castShadow = true;
      const roof3B = new THREE.Mesh(roofHalf2(-1), M.roof); roof3B.receiveShadow = true; roof3B.castShadow = true;
      hall3.add(roof3F, roof3B);
      hall3.add(new THREE.Mesh(eaveTrim2(1), M.eaveTrim), new THREE.Mesh(eaveTrim2(-1), M.eaveTrim));
      // 용마루 · 금빛 용마루 띠 · 치두 · 금빛 상륜
      const ridge3 = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.7, 0.84), M.roofRidge); ridge3.position.set(0, APEX2 - 0.1, 0); hall3.add(ridge3);
      const ridge3Top = new THREE.Mesh(new THREE.BoxGeometry(13.9, 0.18, 0.44), new THREE.MeshStandardMaterial({ color: 0x4c565c, roughness: 0.8 })); ridge3Top.position.set(0, APEX2 + 0.26, 0); hall3.add(ridge3Top);
      makeInst(UNIT_BOX, M.gold, [
        { p: [0, APEX2 + 0.37, 0.2], s: [13.2, 0.06, 0.07] },
        { p: [0, APEX2 + 0.37, -0.2], s: [13.2, 0.06, 0.07] }
      ], hall3);
      const ornCone3 = [], ornBox3 = [], ornGold = [];
      [-1, 1].forEach((sx) => {
        ornCone3.push({ p: [sx * 6.72, APEX2 + 0.5, 0], s: [0.72, 1.25, 0.72], r: [0, 0, -sx * 0.32] });
        ornBox3.push({ p: [sx * 6.6, APEX2 + 0.14, 0], s: [0.7, 0.56, 0.9] });
        ornGold.push({ p: [sx * 6.1, APEX2 + 0.42, 0.22], s: [0.16, 0.16, 0.16] });
        ornGold.push({ p: [sx * 6.1, APEX2 + 0.42, -0.22], s: [0.16, 0.16, 0.16] });
      });
      makeInst(new THREE.ConeGeometry(1, 1, 6), M.roofRidge, ornCone3, hall3);
      makeInst(UNIT_BOX, M.roofRidge, ornBox3, hall3);
      makeInst(UNIT_SPH, M.gold, ornGold, hall3);
      // 금빛 상륜 (노반 · 복발 · 보륜 3겹 · 보주 · 찰주)
      const finStem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.3, 1.05, 12), M.goldDark); finStem.position.set(0, APEX2 + 0.82, 0); hall3.add(finStem);
      [0.34, 0.58, 0.82].forEach((dy, i) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42 - i * 0.06, 0.055, 8, 20), M.gold); ring.rotation.x = Math.PI / 2; ring.position.set(0, APEX2 + 0.7 + dy, 0); hall3.add(ring);
      });
      const finBall = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), GOLD_L); finBall.position.set(0, APEX2 + 1.62, 0); hall3.add(finBall);
      const finTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 8), M.gold); finTip.position.set(0, APEX2 + 2.2, 0); hall3.add(finTip);
      const finTop = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), GOLD_L); finTop.position.set(0, APEX2 + 2.58, 0); hall3.add(finTop);
      // 처마 서까래 (앞·뒤) + 끝 부연 + 단청 처마판
      const nR2 = 36;
      const rafItems2 = [], tipItems2 = [];
      for (let i = 0; i < nR2; i++) {
        const x = -(RHX2 + RHW2) + 0.3 + i * (((RHX2 + RHW2) * 2 - 0.6) / (nR2 - 1));
        const up = LIFT2 * Math.pow(Math.min(1, Math.abs(x) / (RHX2 + RHW2)), 2.4);
        [1, -1].forEach((sd) => {
          const cyR = EAVE2 + 0.2 + up * 0.55, czR = sd * (RHD2 + 0.3);
          rafItems2.push({ p: [x, cyR, czR], r: [sd * 1.99, 0, 0], s: 1 });
          tipItems2.push({ p: [x, cyR - 0.534, czR + sd * 1.207], r: [sd * 1.99, 0, 0], s: 1 });
        });
      }
      makeInst(new THREE.CylinderGeometry(0.062, 0.062, 1.9, 6), new THREE.MeshStandardMaterial({ color: 0x2a6b58, roughness: 0.8 }), rafItems2, hall3);
      makeInst(new THREE.CylinderGeometry(0.074, 0.074, 0.13, 8), new THREE.MeshStandardMaterial({ color: 0xf1e7cf, roughness: 0.8 }), tipItems2, hall3);
      const soffit2Mat = M.dancheong.clone();
      soffit2Mat.side = THREE.DoubleSide;
      soffit2Mat.map = texDancheong.clone(); soffit2Mat.map.wrapS = soffit2Mat.map.wrapT = THREE.RepeatWrapping; soffit2Mat.map.repeat.set(16, 1); soffit2Mat.map.needsUpdate = true;
      soffit2Mat.emissive = new THREE.Color(0x0d3327); soffit2Mat.emissiveIntensity = 0.55; soffit2Mat.color = new THREE.Color(0x9a9a9a);
      const soffit2 = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.1, 1.6), soffit2Mat); soffit2.position.set(0, EAVE2 + 0.18, RHD2 + 0.2); hall3.add(soffit2);
      const soffit2B = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.1, 1.6), soffit2Mat); soffit2B.position.set(0, EAVE2 + 0.18, -(RHD2 + 0.2)); hall3.add(soffit2B);
    }

    /* ── 5) 현판 「제3대웅전」 (drawBoardText 자동 맞춤 · 금빛 현판) ── */
    {
      const texPlq3 = canvasTex(768, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#ffe9a8'); gr.addColorStop(0.5, '#f2c462'); gr.addColorStop(1, '#c89232');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.lineWidth = 16; g.strokeStyle = '#7a4a12'; g.strokeRect(8, 8, w - 16, h - 16);
        g.lineWidth = 4; g.strokeStyle = 'rgba(110,70,20,0.55)'; g.strokeRect(28, 28, w - 56, h - 56);
        drawBoardText(g, w, h, [{ lines: ['제3대웅전'], size: 150, weight: 800, color: '#2c1604' }], { padX: 56, padY: 40 });
      });
      const pm3 = new THREE.MeshStandardMaterial({ map: texPlq3, roughness: 0.42, metalness: 0.42, emissive: 0x2a1a04, emissiveIntensity: 0.42 });
      const plq = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.94, 0.16), pm3); plq.position.set(0, 9.15, H3.hFront - 0.25); plq.castShadow = true; hall3.add(plq);
      const plqF = new THREE.Mesh(new THREE.BoxGeometry(6.14, 2.24, 0.1), M.woodRedDark); plqF.position.set(0, 9.15, H3.hFront - 0.33); hall3.add(plqF);
      [-1, 1].forEach((sx) => { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), M.woodDark); rope.position.set(sx * 2.1, 10.3, H3.hFront - 0.26); hall3.add(rope); });
      // 2층 현판 (작은 금빛 현판)
      const pm3b = new THREE.MeshStandardMaterial({ map: texPlq3, roughness: 0.42, metalness: 0.42, emissive: 0x2a1a04, emissiveIntensity: 0.4 });
      const plq2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.27, 0.14), pm3b); plq2.position.set(0, 19.25, D2Z + 0.28); hall3.add(plq2);
      const plq2F = new THREE.Mesh(new THREE.BoxGeometry(4.06, 1.5, 0.09), M.woodRedDark); plq2F.position.set(0, 19.25, D2Z + 0.21); hall3.add(plq2F);
      [-1, 1].forEach((sx) => { const rope2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), M.woodDark); rope2.position.set(sx * 1.4, 20.1, D2Z + 0.28); hall3.add(rope2); });
    }

    /* ── 6) 후불탱화 (v3.11.0) — 약사여래·연화 만다라·보리수·법륜·단청 장엄 (18.6×9.3m) ── */
    const hall3TaenghwaInfo = { x: 0, y: 0, w: 0, h: 0, z: 0 };
    {
      const TGW = 18.6, TGH = TGW * 704 / 1408;   // 18.6 × 9.3m
      const tgY = 1.05 + TGH / 2;                 // y 1.05 ~ 10.35
      const tgBackMat = new THREE.MeshStandardMaterial({ color: 0x2f1e0d, roughness: 0.86, emissive: 0x1b1006, emissiveIntensity: 0.5 });
      const tgBacking = new THREE.Mesh(new THREE.PlaneGeometry(TGW + 0.08, TGH + 0.08), tgBackMat);
      tgBacking.position.set(0, tgY, H3.hBack + 0.16); hall3.add(tgBacking);
      const tgMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.04, emissive: 0xffffff, emissiveIntensity: 0.42 });
      const tgMesh = new THREE.Mesh(new THREE.PlaneGeometry(TGW, TGH), tgMat);
      tgMesh.name = 'hall3Taenghwa'; tgMesh.position.set(0, tgY, H3.hBack + 0.205); hall3.add(tgMesh);
      const tgAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
      const tgLoader = new THREE.TextureLoader();
      tgLoader.load(tgAsset('assets/hall3-taenghwa.webp?v=3.18.3'), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
        // v3.14.3: 야간 경관조명 등록 때 unshareGroupMats(hall3) 가 재질을 복제하므로
        // 텍스처는 비동기 로드 후 실제 메시에 붙어 있는 재질(복제본 포함)에 넣는다 (v3.14.2 에서 하얀 벽으로 날아가던 원인)
        const applyTgTex = (m) => { if (!m) return; m.map = tex; m.emissiveMap = tex; m.needsUpdate = true; };
        applyTgTex(tgMat);
        if (tgMesh.material !== tgMat) applyTgTex(tgMesh.material);
        hall3TaenghwaInfo.tex = tex;
      }, undefined, () => {});
      const tgFrameMat = new THREE.MeshStandardMaterial({ color: 0xb8852c, metalness: 0.64, roughness: 0.4, emissive: 0x3a2408, emissiveIntensity: 0.44 });
      makeInst(UNIT_BOX, tgFrameMat, [
        { p: [0, tgY + TGH / 2 + 0.1, H3.hBack + 0.225], s: [TGW + 0.42, 0.24, 0.14] },
        { p: [0, tgY - TGH / 2 - 0.1, H3.hBack + 0.225], s: [TGW + 0.42, 0.24, 0.14] },
        { p: [-TGW / 2 - 0.1, tgY, H3.hBack + 0.225], s: [0.24, TGH + 0.42, 0.14] },
        { p: [TGW / 2 + 0.1, tgY, H3.hBack + 0.225], s: [0.24, TGH + 0.42, 0.14] }
      ], hall3);
      hall3TaenghwaInfo.x = 0; hall3TaenghwaInfo.y = tgY; hall3TaenghwaInfo.w = TGW; hall3TaenghwaInfo.h = +TGH.toFixed(3); hall3TaenghwaInfo.z = H3.hBack + 0.205;
    }

    /* ── 7) 불단(수미단) + 3D 팔각 연화 좌대 + 약사여래 입체 릴리프 (v3.11.0) ── */
    const medInfo = { main: null, relief: false, width: 0, height: 0, thickness: 0, dais: null, halo: null, taenghwa: hall3TaenghwaInfo };
    {
      const altar3 = new THREE.Group(); hall3.add(altar3);
      // 수미단 — 폭 14.8m · 깊이 4.3m (뒤벽 −7.5 ~ 앞 −3.2) · 상판 y 2.08
      put(altar3, new THREE.BoxGeometry(14.8, 1.1, 4.3), M.woodDark, 0, 1.45, -5.35);
      put(altar3, new THREE.BoxGeometry(14.3, 0.82, 0.06), M.dancheong, 0, 1.45, -3.17);
      put(altar3, new THREE.BoxGeometry(14.95, 0.12, 4.35), M.gold, 0, 2.02, -5.33);
      // 촛불 2단 — 수미단 앞으로 돌출 (아래 단 앞선 −2.32 · 위 단 앞선 −2.92) — 촛불·명패가 수미단 앞 패널에 가리지 않는다
      put(altar3, new THREE.BoxGeometry(12.6, 0.34, 0.60), M.woodRedDark, 0, 1.07, -2.62);
      put(altar3, new THREE.BoxGeometry(11.4, 0.30, 0.60), M.woodRedDark, 0, 1.32, -3.22);
      // 앞단 금빛 테 · 연화 무늬 띠
      makeInst(UNIT_BOX, M.gold, [
        { p: [0, 1.242, -2.32], s: [12.64, 0.035, 0.05] },
        { p: [0, 1.472, -2.92], s: [11.44, 0.035, 0.05] },
        { p: [0, 2.08, -3.14], s: [14.96, 0.04, 0.06] }
      ], altar3);
      const stepPetals = [];
      for (let i = 0; i < 15; i++) {
        const x = -5.4 + i * (10.8 / 14);
        stepPetals.push({ p: [x, 1.2, -2.315], r: [0.25, 0, 0], s: [0.62, 0.3, 0.16] });
      }
      makeInst(new THREE.SphereGeometry(0.5, 10, 8), lotusPetal, stepPetals, altar3);

      // 3D 팔각 연화 좌대 (2단 화강암 팔각대 + 금빛 테 + 3겹 연꽃잎) — 수미단 상판(−7.5~−3.2m) 안에 맞게 조정
      const octaMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.9, color: 0xd8cfb8 });
      octaMat.map.wrapS = octaMat.map.wrapT = THREE.RepeatWrapping; octaMat.map.repeat.set(3, 1); octaMat.map.needsUpdate = true;
      const octaDark = new THREE.MeshStandardMaterial({ map: texRock, color: 0xbfb39a, roughness: 0.92 });
      const DZ3 = -5.35;
      const lowOct = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 0.42, 8), octaMat);
      lowOct.rotation.y = Math.PI / 8; lowOct.position.set(0, 2.08 + 0.21, DZ3); lowOct.castShadow = true; lowOct.receiveShadow = true; altar3.add(lowOct);
      const upOct = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.95, 0.46, 8), octaDark);
      upOct.rotation.y = Math.PI / 8; upOct.position.set(0, 2.5 + 0.23, DZ3); upOct.castShadow = true; upOct.receiveShadow = true; altar3.add(upOct);
      const trim3 = [];
      [[2.12, 2.12, 2.05], [1.93, 2.50, 1.85], [1.83, 2.96, 1.85]].forEach(([R, y, Rf], ti) => {
        const apo = Rf * Math.cos(Math.PI / 8), side = 2 * Rf * Math.sin(Math.PI / 8);
        for (let k = 0; k < 8; k++) {
          const th = k * Math.PI / 4;
          trim3.push({ p: [Math.sin(th) * apo, y, DZ3 + Math.cos(th) * apo], r: [0, th, 0], s: [side * (ti === 0 ? 1.005 : 0.98), 0.055, ti === 2 ? 0.09 : 0.07] });
        }
      });
      makeInst(UNIT_BOX, M.gold, trim3, altar3);
      // 3겹 연꽃잎 띠 (아래 → 위) — 팔각대 둘레에 맞춘 작은 연꽃잎
      const daisPetals = [];
      const ringP = (n, rr, y, rot, s) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          daisPetals.push({ p: [Math.cos(a) * rr, y, DZ3 + Math.sin(a) * rr], r: [rot, -a + Math.PI / 2, 0], s });
        }
      };
      ringP(26, 1.98, 2.38, -0.32, [0.52, 0.28, 0.18]);
      ringP(20, 1.80, 2.70, -0.38, [0.44, 0.24, 0.16]);
      ringP(16, 1.62, 2.96, -0.42, [0.38, 0.2, 0.14]);
      makeInst(new THREE.SphereGeometry(0.5, 10, 8), lotusPetal, daisPetals, altar3);
      medInfo.dais = { top: 2.96, width: 3.8, z0: DZ3 - 2.15, z1: DZ3 + 2.15, octagon: true };

      // 약사여래 좌상 — 대표님 사진(불꽃 광배 · 약호 · 연화대좌 · 팔각 석조 대좌) 입체 릴리프
      const MED = {
        w: 5.95, h: 5.95 * 1967 / 1382,      // 5.95 × 8.47m
        depthFront: 0.62, depthBack: 1.15,
        headU: 0.50, headV: 0.70, haloR: 2.35,
        x: 0, y: 2.96, z: DZ3 + 0.35
      };
      medInfo.width = MED.w; medInfo.height = +MED.h.toFixed(3); medInfo.thickness = +(MED.depthFront + MED.depthBack).toFixed(2);
      const medAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
      const medLoader = new THREE.TextureLoader();
      /* v3.17.0 — 밤+안개에서 불상 외곽선이 하얀 점선처럼 보이던 문제:
         사진 가장자리의 반투명 흰 테두리 픽셀(alpha 0.35~0.5)이 야간 발광(emissiveMap)에 밝게 떠오르고,
         MSAA alpha-to-coverage 가 가장자리를 점(dither) 무늬로 잘라냈다.
         → alphaTest 를 올려 흰 테두리를 잘라내고 alphaToCoverage(점무늬)를 끈다. */
      const medPhotoMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.5, metalness: 0.32, envMapIntensity: 0.65,
        emissive: 0xffffff, emissiveIntensity: 0.34,
        alphaTest: 0.46, alphaToCoverage: false, side: THREE.FrontSide
      });
      medLoader.load(medAsset('assets/medicine-v3110.webp?v=3.18.3'), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
        // v3.14.3: unshareGroupMats(hall3) 로 복제된 평면 사진 재질(medicineFlatPhoto)에도 함께 적용
        const applyMedTex = (m) => { if (!m) return; m.map = tex; m.emissiveMap = tex; m.needsUpdate = true; };
        applyMedTex(medPhotoMat);
        const fp = hall3.getObjectByName('medicineFlatPhoto');
        if (fp && fp.material && fp.material !== medPhotoMat) applyMedTex(fp.material);
      }, undefined, () => {});
      medLoader.load(medAsset('assets/medicine-v3110-normal.webp?v=3.18.3'), (tex) => {
        tex.anisotropy = maxAniso;
        const applyMedN = (m) => { if (!m) return; m.normalMap = tex; m.normalScale.set(1.0, 1.0); m.needsUpdate = true; };
        applyMedN(medPhotoMat);
        const fp = hall3.getObjectByName('medicineFlatPhoto');
        if (fp && fp.material && fp.material !== medPhotoMat) applyMedN(fp.material);
      }, undefined, () => {});
      // 청동 뒷면 볼륨 텍스처 — 녹청 바탕에 보염(불꽃 광배) 아치 · 연화 만다라 · 구름 문양
      const texMedBack = canvasTex(1024, 1440, (g, w, h) => {
        const bg = g.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#9c8a58'); bg.addColorStop(0.4, '#bfa86a'); bg.addColorStop(1, '#74643e');
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 560; i++) {
          const r = 10 + Math.random() * 60;
          g.fillStyle = Math.random() > 0.5 ? 'rgba(58,92,76,0.14)' : 'rgba(228,210,150,0.08)';
          g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, r, r * (0.4 + Math.random() * 0.5), Math.random() * 3.14, 0, Math.PI * 2); g.fill();
        }
        // 보염(불꽃 광배) 아치 5겹 — 위로 뾰족한 둥근 아치
        for (let k = 0; k < 5; k++) {
          const inset = 40 + k * 34;
          const xL = 512 - (440 - inset), xR = 512 + (440 - inset), topY = 70 + inset * 1.35, botY = 1410 - inset * 0.5;
          g.strokeStyle = 'rgba(44,34,16,0.52)'; g.lineWidth = 10;
          g.beginPath(); g.moveTo(xL, botY); g.quadraticCurveTo(xL - 30, 640, 512, topY); g.quadraticCurveTo(xR + 30, 640, xR, botY); g.stroke();
          g.strokeStyle = 'rgba(248,226,158,0.42)'; g.lineWidth = 4;
          g.beginPath(); g.moveTo(xL + 8, botY - 8); g.quadraticCurveTo(xL - 20, 640, 512, topY + 16); g.quadraticCurveTo(xR + 20, 640, xR - 8, botY - 8); g.stroke();
        }
        // 연화 만다라 (가운데) — 2겹 연꽃잎 + 중심 보주
        const mx = 512, my = 700;
        for (let ring = 0; ring < 2; ring++) {
          const n = ring ? 18 : 12, rr = ring ? 190 : 120;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + ring * 0.2;
            g.save(); g.translate(mx + Math.cos(a) * rr, my + Math.sin(a) * rr * 0.95); g.rotate(a + Math.PI / 2);
            g.fillStyle = ring ? 'rgba(232,206,132,0.24)' : 'rgba(240,214,140,0.32)';
            g.strokeStyle = 'rgba(40,32,16,0.6)'; g.lineWidth = 5;
            g.beginPath(); g.ellipse(0, 0, 24, 54, 0, 0, Math.PI * 2); g.fill(); g.stroke();
            g.strokeStyle = 'rgba(250,230,168,0.55)'; g.lineWidth = 2.6;
            g.beginPath(); g.ellipse(0, 0, 14, 42, 0, 0, Math.PI * 2); g.stroke();
            g.restore();
          }
        }
        g.fillStyle = 'rgba(250,230,168,0.7)'; g.beginPath(); g.arc(mx, my, 34, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(40,32,16,0.6)'; g.beginPath(); g.arc(mx, my, 15, 0, Math.PI * 2); g.fill();
        // 위·아래 금빛 구름 띠
        g.strokeStyle = 'rgba(248,226,158,0.48)'; g.lineWidth = 5;
        for (let i = 0; i < 16; i++) {
          const x0 = 50 + i * (w - 100) / 15;
          g.beginPath(); g.arc(x0, 36, 18, 0.15 * Math.PI, 1.1 * Math.PI); g.stroke();
          g.beginPath(); g.arc(x0, h - 36, 18, -0.85 * Math.PI, 0.1 * Math.PI); g.stroke();
        }
        const vg = g.createRadialGradient(w * 0.5, h * 0.48, h * 0.28, w * 0.5, h * 0.48, w * 0.66);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,16,8,0.44)');
        g.fillStyle = vg; g.fillRect(0, 0, w, h);
      });
      const medBackMat = new THREE.MeshStandardMaterial({
        map: texMedBack, emissiveMap: texMedBack, emissive: 0xffffff, emissiveIntensity: 0.72,
        roughness: 0.58, metalness: 0.42, envMapIntensity: 0.6, side: THREE.DoubleSide
      });
      medInfo.photoMat = medPhotoMat; medInfo.backMat = medBackMat;   // v3.14.2 야간 경관조명 등록용
      const buildMedRelief = (hm) => {
        const gw = hm.width, gh = hm.height, px = hm.data, n = gw * gh;
        const posF = new Float32Array(n * 3), posB = new Float32Array(n * 3), uvs = new Float32Array(n * 2);
        const al = new Float32Array(n);
        for (let j = 0; j < gh; j++) {
          const v = 1 - j / (gh - 1);
          for (let i = 0; i < gw; i++) {
            const k = j * gw + i, o = k * 4, u = i / (gw - 1);
            const x = (u - 0.5) * MED.w, y = v * MED.h;
            posF[k * 3] = x; posF[k * 3 + 1] = y; posF[k * 3 + 2] = (px[o] / 255) * MED.depthFront;
            posB[k * 3] = x; posB[k * 3 + 1] = y; posB[k * 3 + 2] = -(px[o + 1] / 255) * MED.depthBack - 0.02;
            uvs[k * 2] = u; uvs[k * 2 + 1] = v;
            al[k] = px[o + 3] / 255;
          }
        }
        const idxF = [], idxB = [];
        for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
          const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
          const mxA = Math.max(al[a], al[b], al[c], al[d]);
          if (mxA < 0.08) continue;
          idxF.push(a, c, b, b, c, d);
          if ((al[a] + al[b] + al[c] + al[d]) * 0.25 > 0.32) idxB.push(a, b, c, b, d, c);
        }
        const mk = (pos, idx) => {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
          geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
          return geo;
        };
        return { front: mk(posF, idxF), back: mk(posB, idxB) };
      };
      const medGroup = new THREE.Group();
      medGroup.name = 'hall3MedicineBuddha';
      medGroup.position.set(MED.x, MED.y, MED.z);
      hall3.add(medGroup);
      triad3Info.main = medGroup; medInfo.main = medGroup;
      medInfo.box = { x: [MED.x - MED.w / 2, MED.x + MED.w / 2], y: [MED.y, MED.y + MED.h], z: [MED.z - MED.depthBack, MED.z + MED.depthFront] };
      const flatPhoto = new THREE.Mesh(new THREE.PlaneGeometry(MED.w, MED.h), medPhotoMat);
      flatPhoto.name = 'medicineFlatPhoto'; flatPhoto.position.set(0, MED.h / 2, 0.001);
      medGroup.add(flatPhoto);
      const medHmImg = new Image();
      medHmImg.onload = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = medHmImg.naturalWidth || medHmImg.width; cv.height = medHmImg.naturalHeight || medHmImg.height;
          const g2 = cv.getContext('2d', { willReadFrequently: true });
          g2.drawImage(medHmImg, 0, 0);
          const geo = buildMedRelief(g2.getImageData(0, 0, cv.width, cv.height));
          medGroup.remove(flatPhoto);
          const back = new THREE.Mesh(geo.back, medBackMat); back.name = 'medicineBack'; back.castShadow = true;
          const front = new THREE.Mesh(geo.front, medPhotoMat); front.name = 'medicineFront';
          medGroup.add(back, front);
          medInfo.relief = true; medInfo.geo = geo; medInfo.front = front; medInfo.back = back;
          triad3Info.relief = true;
        } catch (e) { /* 실패 시 평면 사진 유지 */ }
      };
      medHmImg.onerror = () => {};
      medHmImg.src = medAsset('assets/medicine-v3110-height.png?v=3.18.3');
      // 금빛 광휘 (사진 광배 뒤 은은한 후광)
      const medHaloMat = haloGlowMat.clone(); medHaloMat.opacity = 0.42; medHaloMat.color = new THREE.Color(0xffd98a);
      const hx = (MED.headU - 0.5) * MED.w, hy = MED.headV * MED.h;
      const medHalo = new THREE.Sprite(medHaloMat);
      medHalo.name = 'medicineHalo'; medHalo.position.set(hx, hy, -0.5); medHalo.scale.set(9.6, 9.6, 1);
      medGroup.add(medHalo);
      medInfo.halo = { x: MED.x + hx, y: MED.y + hy, z: MED.z - 0.5, r: MED.haloR };
    }

    // 제3대웅전 방석 40석 (5행 × 좌우 4열) — cushionSlots에 넣어 큰절·도반과 함께 쓴다
    {
      const G = CUSHION_GRID3;
      const lxs = [];
      for (const sx of [-1, 1]) for (const cx of G.colX) lxs.push(sx * cx);
      lxs.sort((a, b) => a - b);
      const n = lxs.length * G.rows;
      const tops3 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.085, 0.8), new THREE.MeshStandardMaterial({ color: 0x4a4640, roughness: 0.95 }), n);
      const bases3 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.07, 0.9), new THREE.MeshStandardMaterial({ color: 0x2e2d28, roughness: 0.95 }), n);
      const trims3 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.012, 0.035), new THREE.MeshStandardMaterial({ color: 0xb99a4e, roughness: 0.7, metalness: 0.3 }), n);
      let i = 0;
      for (let r = 0; r < G.rows; r++) {
        const lz = G.rowStartLz - r * G.rowGap;
        for (const lx of lxs) {
          const w = hall3World(lx, lz);
          cushionSlots.push({ id: `cushion3-${String(i + 1).padStart(2, '0')}`, index: 300 + i, x: w.x, z: w.z, y: G.y, row: r, occupied: null, hall: 3 });
          _q.identity(); _s3.set(1, 1, 1);
          _p3.set(lx, FL + 0.036, lz); _m4.compose(_p3, _q, _s3); bases3.setMatrixAt(i, _m4);
          _p3.set(lx, FL + 0.1, lz); _m4.compose(_p3, _q, _s3); tops3.setMatrixAt(i, _m4);
          _p3.set(lx, FL + 0.15, lz + 0.37); _m4.compose(_p3, _q, _s3); trims3.setMatrixAt(i, _m4);
          i++;
        }
      }
      tops3.receiveShadow = true; bases3.receiveShadow = true;
      hall3.add(bases3, tops3, trims3);
    }
    triad3Info.med = medInfo;
    triad3Info.main = medInfo.main;
    triad3Info.relief = !!medInfo.relief || !!medInfo.main;
    hall3.userData.medInfo = medInfo;
  }
  // 제3대웅전 법당 불빛 (은은한 금빛 — 2층 중층 전각에 맞춰 높이·밝기 조율)
  const hall3Light = new THREE.PointLight(0xffc673, 78, 46, 1.35);
  hall3Light.position.set(98.3, HILL.H + 10.4, -2.5);
  root.add(hall3Light);
  const hall3AltarLight = new THREE.PointLight(0xffd58a, 34, 20, 1.5);
  hall3AltarLight.position.set(103.6, HILL.H + 8.3, -2.5);
  root.add(hall3AltarLight);
  /* ══════════ 산언덕 큰 범종각 — 기단·4기둥·단청 지붕·종대·당목·대형 청동 범종 (v3.4.0) ══════════ */
  const bellPav3 = new THREE.Group();
  bellPav3.position.set(BELL3.x, HILL.H, BELL3.z);
  root.add(bellPav3);
  const bigBellState = { pivot: null, striker: null, tolls: 0, lastAt: 0 };
  {
    const BT = BELL3.baseTop;
    // 기단 (두 단 석조)
    const baseMat3 = new THREE.MeshStandardMaterial({ map: texRock, color: 0xd2c9b5, roughness: 0.95 });
    const base3 = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.6, 5.4), baseMat3);
    base3.position.set(0, BT - 0.8, 0); base3.receiveShadow = true; base3.castShadow = true; bellPav3.add(base3);
    const slab3 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.07, 4.8), M.stoneDark);
    slab3.position.set(0, BT - 0.01, 0); bellPav3.add(slab3);
    // 서쪽 디딤돌 계단
    const stepB = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 1.8), M.stonePlain);
    stepB.position.set(-2.95, 0.1, 0); stepB.receiveShadow = true; bellPav3.add(stepB);

    // 4기둥 + 기둥 머리 단청
    const P = 1.85;
    [[-P, -P], [P, -P], [-P, P], [P, P]].forEach(([px, pz]) => {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.3, 12), M.stonePlain);
      drum.position.set(px, BT + 0.15, pz); bellPav3.add(drum);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 5.3, 14), M.woodRed);
      shaft.position.set(px, BT + 0.3 + 2.65, pz); shaft.castShadow = true; bellPav3.add(shaft);
      const capG = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.28, 14), new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 }));
      capG.position.set(px, BT + 0.3 + 5.3 - 0.14, pz); bellPav3.add(capG);
      const ringG = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.05, 6, 16), M.gold);
      ringG.rotation.x = Math.PI / 2; ringG.position.set(px, BT + 0.3 + 4.5, pz); bellPav3.add(ringG);
    });

    // 들보 (단청) · 종대(종을 매다는 들보)
    const beamMatB = M.dancheong.clone();
    beamMatB.map = texDancheong.clone(); beamMatB.map.wrapS = beamMatB.map.wrapT = THREE.RepeatWrapping; beamMatB.map.repeat.set(4, 1); beamMatB.map.needsUpdate = true;
    const beamB = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), beamMatB); b.position.set(x, y, z); b.castShadow = true; bellPav3.add(b); return b; };
    beamB(4.5, 0.42, 0.36, 0, 5.88, -P); beamB(4.5, 0.42, 0.36, 0, 5.88, P);
    beamB(0.36, 0.42, 4.5, -P, 5.88, 0); beamB(0.36, 0.42, 4.5, P, 5.88, 0);
    beamB(4.3, 0.3, 0.3, 0, 5.48, -P); beamB(4.3, 0.3, 0.3, 0, 5.48, P);
    // 종대 — 가운데 가로 들보 + 금빛 고리 장식
    beamB(3.9, 0.34, 0.32, 0, 5.72, 0);
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.22, 10), M.goldDark); hook.position.set(0, 5.5, 0); bellPav3.add(hook);

    // 단청 처마판 · 기와지붕(2단 사모지붕) · 상륜
    const soffitB = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.14, 6.3), beamMatB.clone());
    soffitB.material.map = texDancheong.clone(); soffitB.material.map.wrapS = soffitB.material.map.wrapT = THREE.RepeatWrapping; soffitB.material.map.repeat.set(8, 2); soffitB.material.map.needsUpdate = true;
    soffitB.position.set(0, 6.36, 0); bellPav3.add(soffitB);
    const eave3 = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.12, 7.0), M.roofRidge); eave3.position.set(0, 6.47, 0); bellPav3.add(eave3);
    const roofLo = new THREE.Mesh(new THREE.ConeGeometry(4.95, 1.35, 4), M.roof); roofLo.rotation.y = Math.PI / 4; roofLo.position.y = 6.52 + 0.675; roofLo.castShadow = true; bellPav3.add(roofLo);
    const roofHi = new THREE.Mesh(new THREE.ConeGeometry(3.15, 1.75, 4), M.roof); roofHi.rotation.y = Math.PI / 4; roofHi.position.y = 7.62 + 0.875; roofHi.castShadow = true; bellPav3.add(roofHi);
    const eaveTrimB = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 6.4), M.eaveTrim); eaveTrimB.position.set(0, 6.38, 0); bellPav3.add(eaveTrimB);
    // 네 모서리 추녀 장식
    const cornerOrn = [];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => cornerOrn.push({ p: [sx * 3.05, 6.62, sz * 3.05], s: [0.34, 0.5, 0.34], r: [sx * 0.5, 0, -sz * 0.5] }));
    makeInst(new THREE.ConeGeometry(1, 1, 5), M.roofRidge, cornerOrn, bellPav3);
    const finB = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.2, 0.5, 10), M.goldDark); finB.position.y = 9.45; bellPav3.add(finB);
    const finB2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), M.gold); finB2.position.y = 9.78; bellPav3.add(finB2);
    // 처마 서까래 (네 면)
    const rafB = [];
    for (let i = 0; i < 9; i++) {
      const o = -2.8 + i * 0.7;
      rafB.push({ p: [o, 6.3, 2.7], r: [1.15, 0, 0], s: 1 }, { p: [o, 6.3, -2.7], r: [-1.15, 0, 0], s: 1 });
      rafB.push({ p: [2.7, 6.3, o], r: [0, 0, -1.15], s: 1 }, { p: [-2.7, 6.3, o], r: [0, 0, 1.15], s: 1 });
    }
    makeInst(new THREE.CylinderGeometry(0.06, 0.06, 1.25, 6), new THREE.MeshStandardMaterial({ color: 0x2a6b58, roughness: 0.8 }), rafB, bellPav3);

    // 현판 「범종각」 (서쪽 = 다리에서 오는 쪽)
    {
      const pmB = new THREE.MeshStandardMaterial({ map: texPlaque('범종각'), roughness: 0.45, metalness: 0.4, emissive: 0x2a1a04, emissiveIntensity: 0.4 });
      const plqB = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.58, 0.1), pmB); plqB.position.set(-2.08, 5.58, 0); plqB.rotation.y = -Math.PI / 2; bellPav3.add(plqB);
    }

    // ── 대형 청동 범종 (피벗 = 종대 아래) — v3.4.2: 캐릭터 눈높이로 내려 당목과 함께 진짜 종을 치는 느낌 ──
    const pivot = new THREE.Group();
    pivot.position.set(0, BELL3.pivotY, 0);
    bellPav3.add(pivot);
    bigBellState.pivot = pivot;
    const bellDrop = BELL3.drop;
    const bellBaseY = -2.92 - bellDrop;            // 종구(밑동) 높이 (피벗 기준)
    const hangerLen = 0.36 + bellDrop;             // 종대 → 종 꼭지까지 늘어난 현수 사슬 길이
    const chainB = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, hangerLen, 8), M.woodDark);
    chainB.position.y = -hangerLen / 2 + 0.01; pivot.add(chainB);
    // 쇠사슬 고리 장식 — 늘어난 현수 사슬을 따라 엇갈려 달아 공중에 뜨지 않게 한다
    for (let i = 0; i < 6; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 6, 12), M.goldDark);
      link.rotation.y = i % 2 ? Math.PI / 2 : 0;
      link.position.y = -0.16 - (hangerLen - 0.34) * (i / 5);
      pivot.add(link);
    }
    const yong = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 8, 20, Math.PI), M.bronze); yong.position.y = bellBaseY + 2.56; pivot.add(yong);
    const eumtong = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 8), M.bronze); eumtong.position.set(0, bellBaseY + 2.78, 0.26); eumtong.rotation.x = 0.35; pivot.add(eumtong);
    // 종신 (라테 곡선 · 큰 종)
    const profB = [
      [0.03, 0.0], [0.92, 0.0], [0.99, 0.14], [0.96, 0.42], [0.92, 0.95],
      [0.86, 1.5], [0.77, 1.95], [0.6, 2.22], [0.38, 2.36], [0.2, 2.42], [0.03, 2.45]
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const bellBody = new THREE.Mesh(new THREE.LatheGeometry(profB, 28), M.bronze);
    bellBody.position.y = bellBaseY; bellBody.castShadow = true; pivot.add(bellBody);
    // 금빛 띠 (종구·종복)
    [[0.945, 0.14], [0.935, 0.44], [0.66, 2.08]].forEach(([rr, yy]) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.035, 8, 36), M.goldDark);
      band.rotation.x = Math.PI / 2; band.position.y = bellBaseY + yy; pivot.add(band);
    });
    // 종복 돌기 문양 (인스턴스 1콜) — 24기
    const bosses = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      bosses.push({ p: [Math.cos(a) * 0.855, bellBaseY + 1.22, Math.sin(a) * 0.855], s: 0.085 });
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      bosses.push({ p: [Math.cos(a) * 0.80, bellBaseY + 1.72, Math.sin(a) * 0.80], s: 0.08 });
    }
    makeInst(UNIT_SPH, M.goldDark, bosses, pivot);
    // 당좌 (서쪽 · 당목이 닿는 둥근 문양 자리) — v3.4.2: 내려온 종의 캐릭터 눈높이에 맞춰 종구 위 0.62m 로 낮춤
    const dangjwaY = bellBaseY + BELL3.dangjwaH;
    const dangjwa = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshStandardMaterial({ color: 0xc9a04a, metalness: 0.75, roughness: 0.35, emissive: 0x3a2606, emissiveIntensity: 0.3, side: THREE.DoubleSide }));
    dangjwa.position.set(-0.94, dangjwaY, 0); dangjwa.rotation.y = -Math.PI / 2; pivot.add(dangjwa);
    const dangjwaRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 6, 26), M.goldDark); dangjwaRing.position.set(-0.94, dangjwaY, 0); dangjwaRing.rotation.y = Math.PI / 2; pivot.add(dangjwaRing);
    // 터치 판정 (큰 종) — 충돌 반경도 내려온 종 위치에 맞춘다
    const hitB = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), lanternHitMat);
    hitB.position.y = bellBaseY + 1.225; hitB.userData = { kind: 'bell3', id: 'bell3' };
    pivot.add(hitB); hitMeshes.push(hitB);

    // ── 당목 (종을 치는 통나무) — v3.12.0: 실제 사찰 범종각처럼 당목의 긴 축을 범종 중심(당좌)을 향해 수직으로 놓는다
    //   · 종대 끝에서 서쪽으로 뻗은 당목 걸이 나무에 두 줄로 매달고, 로컬 +x(동쪽 = 범종) 쪽 끝면이 당좌를 정면으로 친다
    //   · 휴식 자세에서 끝면이 당좌 바로 앞(−1.32)에 머물고, 타종 때 시계 방향 회전으로 +0.30m 전진해 당좌(−0.94)에 닿는다 ──
    const ropeLen = BELL3.strikerRope;
    const hangerBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.34), M.woodDark);
    hangerBar.position.set(-2.32, 5.80, 0); bellPav3.add(hangerBar);
    const hangerStub = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.26), M.woodDark);
    hangerStub.position.set(-1.95, 5.86, 0); bellPav3.add(hangerStub);
    const striker = new THREE.Group();
    striker.position.set(-2.25, BELL3.strikerY, 0);
    bellPav3.add(striker);
    bigBellState.striker = striker;
    const ropeMat3 = new THREE.MeshStandardMaterial({ color: 0x6b5535, roughness: 0.9 });
    [-0.42, 0.28].forEach((rx) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, ropeLen, 6), ropeMat3);
      rope.position.set(rx, -ropeLen / 2, 0); striker.add(rope);
    });
    const logMat3 = new THREE.MeshStandardMaterial({ color: 0x7b4a24, roughness: 0.75 });
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.0, 14), logMat3);
    log.rotation.z = Math.PI / 2;                  // 원통 축(y) → x축: 긴 축이 종(당좌)을 향한다
    log.position.set(-0.07, -ropeLen, 0); log.castShadow = true; striker.add(log);
    // 앞쪽 끝면(당좌를 치는 면) 장식 테와 양쪽 금빛 띠
    const logCap = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 14), M.goldDark);
    logCap.rotation.z = Math.PI / 2; logCap.position.set(0.965, -ropeLen, 0); striker.add(logCap);
    [-0.79, 0.65].forEach((rx) => {
      const bandL = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.03, 6, 16), M.goldDark);
      bandL.rotation.y = Math.PI / 2; bandL.position.set(rx, -ropeLen, 0); striker.add(bandL);
    });
  }

  /* ══════════ 이벤트 스팟 ① 행운의 소원 연못 (제2대웅전 섬 · 동전 던지기) ══════════ */
  const coinFx = { t: 99, fromX: 0, fromZ: 0, tx: COIN_POND.x, tz: COIN_POND.z, coin: null, rings: [] };
  {
    const CP = COIN_POND;
    const pond3Mat = new THREE.MeshStandardMaterial({ color: 0x3c9ec6, roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.9, emissive: 0x0e3b4e, emissiveIntensity: 0.55 });
    const cw = new THREE.Mesh(new THREE.CircleGeometry(1, 40), pond3Mat);
    cw.rotation.x = -Math.PI / 2; cw.scale.set(CP.rx, CP.rz, 1);
    cw.position.set(CP.x, 0.055, CP.z); root.add(cw);
    // 돌 테두리
    {
      const n = 24;
      const inst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.3, 0), M.stonePlain, n);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = 0.95 + ((i * 7) % 5) * 0.03;
        dummy.position.set(CP.x + Math.cos(a) * CP.rx * 1.06 * rr, 0.09, CP.z + Math.sin(a) * CP.rz * 1.08 * rr);
        dummy.rotation.set(i, i * 1.7, i * 0.4);
        const s = 0.75 + ((i * 3) % 4) * 0.14;
        dummy.scale.set(s * 1.25, s * 0.62, s);
        dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
      }
      inst.castShadow = true; inst.receiveShadow = true; root.add(inst);
    }
    // 연못 바닥에 잠긴 금빛 동전 몇 닢
    {
      const coins = [];
      for (let i = 0; i < 10; i++) {
        const a = i * 2.3, rr = (i % 4) * 0.22;
        coins.push({ p: [CP.x + Math.cos(a) * rr, 0.07, CP.z + Math.sin(a) * rr * 0.8], s: [0.13, 0.02, 0.13] });
      }
      makeInst(new THREE.CylinderGeometry(1, 1, 1, 12), M.gold, coins, root);
    }
    // 거북 석상 (연못 동쪽 가장자리)
    {
      const g = new THREE.Group(); g.position.set(53.5, 0, 4.7); g.rotation.y = -2.4; root.add(g);
      const stoneT = new THREE.MeshStandardMaterial({ color: 0xaaa290, roughness: 0.95, flatShading: true });
      const rockB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), M.stonePlain); rockB.position.set(0, 0.2, 0); rockB.scale.set(1.2, 0.6, 1.0); g.add(rockB);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), stoneT); body.position.set(0, 0.5, 0); body.scale.set(1.2, 0.55, 0.95); g.add(body);
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), new THREE.MeshStandardMaterial({ color: 0x8f8877, roughness: 0.95, flatShading: true })); shell.position.set(0, 0.58, 0); shell.scale.set(1.15, 0.7, 0.95); g.add(shell);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), stoneT); head.position.set(0, 0.6, 0.46); head.scale.set(0.95, 0.9, 1.25); g.add(head);
      [[-0.3, 0.2], [0.3, 0.2], [-0.3, -0.2], [0.3, -0.2]].forEach(([lx, lz]) => { const leg = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), stoneT); leg.position.set(lx, 0.44, lz); leg.scale.set(1, 0.7, 1.3); g.add(leg); });
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 6), stoneT); tail.position.set(0, 0.46, -0.46); tail.rotation.x = -Math.PI / 2.2; g.add(tail);
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    }
    // 복주머니 석상 (연못 남쪽 가장자리)
    {
      const g = new THREE.Group(); g.position.set(53.0, 0, 6.9); root.add(g);
      const bagMat = new THREE.MeshStandardMaterial({ color: 0xb23a30, roughness: 0.8, emissive: 0x2a0806, emissiveIntensity: 0.2 });
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), bagMat); bag.position.y = 0.46; bag.scale.set(1, 1.08, 1); g.add(bag);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.16, 12), bagMat); neck.position.y = 0.94; g.add(neck);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 8, 16), M.gold); band.rotation.x = Math.PI / 2; band.position.y = 0.98; g.add(band);
      const ruffle = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.22, 8), bagMat); ruffle.position.y = 1.14; g.add(ruffle);
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.16, 16), M.stonePlain); slab.position.y = 0.08; g.add(slab);
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    }
    // 날아가는 동전 + 풍덩 물결 고리 3개
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xf4cf5e, metalness: 0.9, roughness: 0.25, emissive: 0x4a3008, emissiveIntensity: 0.4 }));
    coin.visible = false; root.add(coin); coinFx.coin = coin;
    const ringGeo = new THREE.RingGeometry(0.86, 1.0, 32);
    for (let i = 0; i < 3; i++) {
      const rg = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xd9f4ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      rg.rotation.x = -Math.PI / 2; rg.position.set(CP.x, 0.085, CP.z); rg.visible = false; root.add(rg); coinFx.rings.push(rg);
    }
    // 터치 판정 (연못 수면)
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(CP.rx * 1.05, CP.rx * 1.05, 1.4, 16), lanternHitMat);
    hit.position.set(CP.x, 0.6, CP.z); hit.scale.set(1, 1, CP.rz / CP.rx);
    hit.userData = { kind: 'coinpond', id: 'coinpond' }; root.add(hit); hitMeshes.push(hit);
  }
  function throwCoin(fromX, fromZ) {
    const CP = COIN_POND;
    const a = Math.random() * Math.PI * 2, rr = 0.15 + Math.random() * 0.5;
    coinFx.fromX = fromX; coinFx.fromZ = fromZ;
    coinFx.tx = CP.x + Math.cos(a) * CP.rx * rr; coinFx.tz = CP.z + Math.sin(a) * CP.rz * rr;
    coinFx.t = 0;
    coinFx.coin.visible = true;
    return { x: coinFx.tx, z: coinFx.tz };
  }

  /* ══════════ 이벤트 스팟 ② 소원 돌탑 언덕 (산언덕 꼭대기 · 돌탑 쌓기) ══════════ */
  const stoneTowerStones = [];
  const towerDrops = [];
  {
    const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.18, 0.16, 20), new THREE.MeshStandardMaterial({ map: texRock, color: 0xcfc6b2, roughness: 0.95 }));
    baseStone.position.set(STONE_TOWER.x, HILL.H + 0.08, STONE_TOWER.z); baseStone.receiveShadow = true; baseStone.castShadow = true; root.add(baseStone);
    // 돌탑 앞 작은 안내 돌판 (v3.5.3: 한 줄이 판 폭을 넘어 잘리던 것을 두 줄 자동 맞춤으로)
    const plateTex = canvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#e6dcc4'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
      drawBoardText(c, w, h, [
        { lines: ['소원 돌탑'], size: 48, color: '#331e08' },
        { lines: ['돌을 하나씩 올려 보세요'], size: 30, color: '#331e08' }
      ], { padX: 22, padY: 10 });
    });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.3, 0.07), new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.85 }));
    plate.position.set(STONE_TOWER.x - 1.15, HILL.H + 0.2, STONE_TOWER.z + 0.2); plate.rotation.y = 0.5; plate.castShadow = true; root.add(plate);
    const platePost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), M.woodDark); platePost.position.set(STONE_TOWER.x - 1.15, HILL.H + 0.12, STONE_TOWER.z + 0.2); root.add(platePost);
    // 탑돌 9개 (미리 만들어 두고 쌓는 만큼 보여 준다)
    const stoneGeo = new THREE.DodecahedronGeometry(1, 0);
    const stoneMat = new THREE.MeshStandardMaterial({ map: texRock, color: 0xd8cfba, roughness: 0.95, flatShading: true });
    const dims = [[0.46, 0.24], [0.40, 0.22], [0.36, 0.21], [0.33, 0.20], [0.30, 0.19], [0.27, 0.18], [0.24, 0.17], [0.21, 0.16], [0.17, 0.15]];
    let y = HILL.H + 0.16;
    dims.forEach(([r, h], i) => {
      const m = new THREE.Mesh(stoneGeo, stoneMat);
      const ox = ((i * 37) % 7 - 3) * 0.022, oz = ((i * 53) % 7 - 3) * 0.022;
      m.position.set(STONE_TOWER.x + ox, y + h * 0.85, STONE_TOWER.z + oz);
      m.rotation.set(i * 0.7, i * 1.3, i * 0.4);
      m.scale.set(r * 1.15, h * 1.25, r);
      m.castShadow = true; m.visible = false;
      root.add(m); stoneTowerStones.push(m);
      y += h * 1.55;
    });
    // 터치 판정 (돌탑)
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.7, 12), lanternHitMat);
    hit.position.set(STONE_TOWER.x, HILL.H + 1.35, STONE_TOWER.z); hit.userData = { kind: 'stonetower', id: 'stonetower' }; root.add(hit); hitMeshes.push(hit);
  }
  function setStoneTower(n) {
    const k = Math.max(0, Math.min(stoneTowerStones.length, n | 0));
    stoneTowerStones.forEach((m, i) => { m.visible = i < k; });
    return k;
  }
  function addStoneTowerStone(n) {
    const i = Math.max(0, Math.min(stoneTowerStones.length, n | 0)) - 1;
    if (i < 0) return null;
    const m = stoneTowerStones[i];
    m.visible = true;
    towerDrops.push({ mesh: m, t: 0, baseY: m.position.y });
    m.position.y = m.position.y + 0.85;
    return m;
  }

  /* ══════════ 이벤트 스팟 ③ 용궁 해돋이 전망 포토존 (산언덕 전망대) ══════════ */
  {
    const PS = PHOTO_SPOT;
    // 전망대 원형 석조 데크 + 금빛 포토 스팟 표시
    const deck = new THREE.Mesh(new THREE.CircleGeometry(2.3, 40), new THREE.MeshStandardMaterial({ map: texStone, color: 0xf2e8d0, roughness: 0.92 }));
    deck.rotation.x = -Math.PI / 2; deck.position.set(PS.x, HILL.H + 0.028, PS.z); deck.receiveShadow = true; root.add(deck);
    const ringMark = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.66, 36), new THREE.MeshBasicMaterial({ color: 0xffd77a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ringMark.rotation.x = -Math.PI / 2; ringMark.position.set(PS.x, HILL.H + 0.045, PS.z); root.add(ringMark);
    // 해돋이 전망 표지석 (동쪽에서 오는 사람을 향해 글씨)
    const slabMat = new THREE.MeshStandardMaterial({ map: texRock, color: 0xd6ccb6, roughness: 0.95 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 1.5), M.stoneDark); plinth.position.set(80.5, HILL.H + 0.11, -4.6); root.add(plinth);
    const stele = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.5, 1.15), slabMat); stele.position.set(80.5, HILL.H + 0.97, -4.6); stele.castShadow = true; root.add(stele);
    const capR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 1.3), M.stoneDark); capR.position.set(80.5, HILL.H + 1.78, -4.6); root.add(capR);
    const faceTex = canvasTex(512, 384, (c, w, h) => {
      c.fillStyle = '#d9cfb8'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(90,70,40,0.25)'; c.lineWidth = 2;
      for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 0, 6.3); c.stroke(); }
      c.fillStyle = '#5a3416'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = boardFont(84);
      c.fillText('龍宮 海', w / 2, 100);
      c.fillText('日出', w / 2, 196);
      let szH = 50; c.font = boardFont(szH);
      while (c.measureText('용궁 해돋이 전망대').width > w - 70 && szH > 24) { szH -= 2; c.font = boardFont(szH); }
      c.fillText('용궁 해돋이 전망대', w / 2, 312);
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.86), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.9 }));
    face.position.set(80.5 + 0.176, HILL.H + 1.02, -4.6); face.rotation.y = Math.PI / 2; root.add(face);
    // 돌벤치
    const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.86, 0.42, 20), M.stonePlain); bench.position.set(83.6, HILL.H + 0.21, -6.6); bench.castShadow = true; bench.receiveShadow = true; root.add(bench);
    const benchTop = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.8, 0.1, 20), M.stoneDark); benchTop.position.set(83.6, HILL.H + 0.46, -6.6); root.add(benchTop);
    // 터치 판정 (포토 스팟)
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.6, 14), lanternHitMat);
    hit.position.set(PS.x, HILL.H + 0.9, PS.z); hit.userData = { kind: 'photospot', id: 'photospot' }; root.add(hit); hitMeshes.push(hit);
  }

  /* ══════════ 해안 전망 광장 — 우뚝 선 황금 부처님 입상 (연화대좌 · 원형 두광) ══════════ */
  const statuePlaza = new THREE.Group();
  root.add(statuePlaza);
  let standingBuddha = null;
  const statueInfo = { relief: false, geo: null };
  {
    const texPlaza = texStone.clone(); texPlaza.needsUpdate = true; texPlaza.wrapS = texPlaza.wrapT = THREE.RepeatWrapping; texPlaza.repeat.set(10.4, 6.0);
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(23.6, 13.4), new THREE.MeshStandardMaterial({ map: texPlaza, roughness: 0.95, color: 0xe6dcc4 }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(38.2, 0.012, 5.9); plaza.receiveShadow = true; root.add(plaza);
    const texPath2 = texStone.clone(); texPath2.needsUpdate = true; texPath2.wrapS = texPath2.wrapT = THREE.RepeatWrapping; texPath2.repeat.set(2.4, 2.2);
    const path2 = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.4), new THREE.MeshStandardMaterial({ map: texPath2, roughness: 0.95 }));
    path2.rotation.x = -Math.PI / 2; path2.position.set(24.2, 0.01, 1.5); path2.receiveShadow = true; root.add(path2);

    // ── 본마당 중앙 청동대불좌상 (v3.15.2) — 대표님 누끼 사진의 입체 릴리프 + 청동·석조 3D 볼륨 + 하단 업라이팅 조명 4기 ──
    //    기존 흰 약사여래입상·3단 원형 석대를 누끼 사진(청동 좌상 · 2단 청동 연화대좌 · 석조 팔각 난간·계단·청동 향로)으로 교체.
    //    좌표·방향(STATUE_PED)·기도 방석·불전함·안내판·햇살 광배는 그대로. 새 PointLight 는 0개 (빛 콘·발광만).
    const ped = new THREE.Group();
    ped.position.set(STATUE_PED.x, 0, STATUE_PED.z); ped.rotation.y = STATUE_PED.ry;
    statuePlaza.add(ped);

    const ST = {
      w: 7.849, h: 8.80,                 // 로컬 크기(m) — 누끼 사진 크롭 1536×1722 비율 유지
      depthFront: 1.15, depthBack: 2.0,
      baseY: 0.02,
      headY: 0.02 + 0.875 * 8.80,        // 얼굴 중심 높이 (≈7.72) — 햇살 광배 기준
      haloR: 2.30
    };
    standingBuddha = new THREE.Group();
    standingBuddha.name = 'bronzeBuddha';
    standingBuddha.position.set(0, ST.baseY, 0);
    ped.add(standingBuddha);

    // 전면 재질 — 청동대불 사진(투명 알파 매트 · 노멀맵 · 은은한 금빛 발광)
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.56, metalness: 0.28, envMapIntensity: 0.55,
      emissive: 0xffffff, emissiveIntensity: 0.10,
      alphaTest: 0.5, alphaToCoverage: false, side: THREE.FrontSide
    });
    // 뒷면·옆면 볼륨 재질 — 위는 녹청 어린 청동 결, 아래(석조 기단)는 화강암 결로 나눈 텍스처
    const texBronzeBack = canvasTex(512, 460, (g, w, h) => {
      // 청동 (위 ~ 78%)
      const bg = g.createLinearGradient(0, 0, 0, h * 0.78);
      bg.addColorStop(0, '#77857c'); bg.addColorStop(0.55, '#5f6d66'); bg.addColorStop(1, '#4d5955');
      g.fillStyle = bg; g.fillRect(0, 0, w, h * 0.78);
      for (let i = 0; i < 240; i++) {
        const x = Math.random() * w, y = Math.random() * h * 0.78, r = 8 + Math.random() * 34;
        g.fillStyle = Math.random() < 0.55 ? `rgba(126,158,142,${0.06 + Math.random() * 0.10})` : `rgba(42,52,50,${0.06 + Math.random() * 0.10})`;
        g.beginPath(); g.ellipse(x, y, r, r * (0.4 + Math.random() * 0.5), Math.random() * 3, 0, Math.PI * 2); g.fill();
      }
      // 가로 세로 옷주름 느낌의 은은한 결
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = `rgba(30,38,36,${0.10 + Math.random() * 0.10})`; g.lineWidth = 1 + Math.random() * 2.5;
        const y = Math.random() * h * 0.74; g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 8);
        g.stroke();
      }
      // 석조 기단 (아래 22%)
      const sy = h * 0.78;
      g.fillStyle = '#c9c2b2'; g.fillRect(0, sy, w, h - sy);
      for (let i = 0; i < 1400; i++) {
        const x = Math.random() * w, y = sy + Math.random() * (h - sy), r = 0.6 + Math.random() * 1.3;
        const d = Math.random();
        g.fillStyle = d < 0.42 ? `rgba(92,86,74,${0.16 + Math.random() * 0.18})` : (d < 0.82 ? `rgba(246,241,228,${0.18 + Math.random() * 0.22})` : 'rgba(150,140,120,0.18)');
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(40,36,28,0.35)'; g.fillRect(0, sy - 2, w, 4);     // 기단 경계선
    }, 1, 1);
    texBronzeBack.wrapS = texBronzeBack.wrapT = THREE.RepeatWrapping;
    const stoneBackMat = new THREE.MeshStandardMaterial({
      map: texBronzeBack, emissiveMap: texBronzeBack, emissive: 0xffffff, emissiveIntensity: 0.08,
      roughness: 0.66, metalness: 0.32, envMapIntensity: 0.4, side: THREE.FrontSide
    });
    statueInfo.stoneMat = stoneMat; statueInfo.stoneBackMat = stoneBackMat;   // v3.14.2 야간 경관조명 등록용
    const statueAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
    const statueLoader = new THREE.TextureLoader();

    // 높이맵(RGBA: R=앞면 깊이 · G=뒷면 두께 · A=마스크) → 닫힌 입체 메쉬 2장 (앞=사진 · 뒤=청동/석조 볼륨)
    const buildStatueRelief = (hm) => {
      const gw = hm.width, gh = hm.height, px = hm.data, n = gw * gh;
      const posF = new Float32Array(n * 3), posB = new Float32Array(n * 3), uvs = new Float32Array(n * 2);
      const al = new Float32Array(n);
      for (let j = 0; j < gh; j++) {
        const v = 1 - j / (gh - 1);
        for (let i = 0; i < gw; i++) {
          const k = j * gw + i, o = k * 4, u = i / (gw - 1);
          const x = (u - 0.5) * ST.w, y = v * ST.h;
          posF[k * 3] = x; posF[k * 3 + 1] = y; posF[k * 3 + 2] = (px[o] / 255) * ST.depthFront;
          posB[k * 3] = x; posB[k * 3 + 1] = y; posB[k * 3 + 2] = -(px[o + 1] / 255) * ST.depthBack - 0.03;
          uvs[k * 2] = u; uvs[k * 2 + 1] = v;
          al[k] = px[o + 3] / 255;
        }
      }
      const idxF = [], idxB = [];
      for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
        const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
        if (Math.max(al[a], al[b], al[c], al[d]) < 0.10) continue;
        idxF.push(a, c, b, b, c, d);   // 앞면(+z)
        if ((al[a] + al[b] + al[c] + al[d]) * 0.25 > 0.38) idxB.push(a, b, c, b, d, c);   // 뒷면(−z)
      }
      const mk = (pos, idx) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
        return g;
      };
      return { front: mk(posF, idxF), back: mk(posB, idxB), idxF: idxF.length, idxB: idxB.length };
    };

    // 컬러(알파 매트) · 노멀맵 텍스처
    statueLoader.load(statueAsset('assets/bronze-buddha-v3152.webp?v=3.18.3'), (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
      stoneMat.map = tex; stoneMat.emissiveMap = tex; stoneMat.needsUpdate = true; statueInfo.photo = true;
    }, undefined, () => {});
    statueLoader.load(statueAsset('assets/bronze-buddha-v3152-normal.webp?v=3.18.3'), (tex) => {
      tex.anisotropy = maxAniso;
      stoneMat.normalMap = tex; stoneMat.normalScale.set(1.1, 1.1); stoneMat.needsUpdate = true; statueInfo.normal = true;
    }, undefined, () => {});

    // 높이맵 로드 전·실패 시 임시 조형 — 기존 금빛 입상이 자리를 지킨다
    const fbStatue = makeStandingBuddha();
    fbStatue.scale.setScalar(0.84);
    standingBuddha.add(fbStatue);

    const stHm = new Image();
    stHm.onload = () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = stHm.naturalWidth || stHm.width; cv.height = stHm.naturalHeight || stHm.height;
        const g2 = cv.getContext('2d', { willReadFrequently: true });
        g2.drawImage(stHm, 0, 0);
        const geo = buildStatueRelief(g2.getImageData(0, 0, cv.width, cv.height));
        standingBuddha.remove(fbStatue);
        const back = new THREE.Mesh(geo.back, stoneBackMat); back.name = 'statueBack'; back.castShadow = true; back.receiveShadow = true;
        const front = new THREE.Mesh(geo.front, stoneMat); front.name = 'statueFront'; front.castShadow = true; front.receiveShadow = true;
        standingBuddha.add(back, front);

        // ── 햇살 모양 황금 광배 — 새 청동대불의 머리 높이·비례에 맞춰 중앙 정렬(반지름 약 2.3m) ──
        const halo = new THREE.Group();
        halo.position.set(0, ST.headY - ST.baseY, -0.30);
        halo.scale.setScalar(0.95);
        standingBuddha.add(halo);
        const discOuter = new THREE.Mesh(new THREE.CircleGeometry(2.42, 56), GZ.haloDisc);
        halo.add(discOuter);
        const discInner = new THREE.Mesh(new THREE.CircleGeometry(1.32, 44), new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.3, toneMapped: false, depthWrite: false }));
        discInner.position.z = 0.02; halo.add(discInner);
        [[2.42, 0.075], [1.78, 0.045], [1.32, 0.06]].forEach(([r, tb]) => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tb, 8, 64), GOLD_L);
          ring.position.z = 0.03; halo.add(ring);
        });
        const raysA = [], raysB = [], beads = [];
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2;
          raysA.push({ p: [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.02], s: [0.07, i % 2 ? 0.42 : 0.62, 0.05], r: [0, 0, a - Math.PI / 2] });
        }
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 + Math.PI / 24;
          const len = i % 2 ? 0.72 : 1.02;
          raysB.push({ p: [Math.cos(a) * (2.48 + len * 0.5), Math.sin(a) * (2.48 + len * 0.5), 0.0], s: [0.1, len, 0.06], r: [0, 0, a - Math.PI / 2] });
        }
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * Math.PI * 2 + Math.PI / 36;
          beads.push({ p: [Math.cos(a) * 2.42, Math.sin(a) * 2.42, 0.05], s: 0.055 });
        }
        makeInst(UNIT_CONE, GZ.ray, raysA, halo);
        makeInst(UNIT_CONE, GZ.ray, raysB, halo);
        makeInst(UNIT_SPH, GOLD_L, beads, halo);
        const gl = new THREE.Sprite(haloGlowMat);
        gl.scale.set(7.2, 7.2, 1);
        gl.position.set(0, 0.05, -0.35);
        halo.add(gl);
        statueInfo.halo = { y: +ST.headY.toFixed(2), r: ST.haloR };

        statueInfo.relief = true;
        statueInfo.geo = geo;
        statueInfo.frontTris = geo.idxF / 3; statueInfo.backTris = geo.idxB / 3;
      } catch (e) { /* 실패 시 기존 조형 유지 */ }
    };
    stHm.onerror = () => {};
    stHm.src = statueAsset('assets/bronze-buddha-v3152-height.png?v=3.18.3');

    // ── 하단 업라이팅 조명 4기 (3D 지중등 기구) + 밤 금빛 빛 콘 (AdditiveBlending · PointLight 0개) ──
    const statueUplight = { count: 0, cones: [], coneMat: null, lensMat: null, poolMat: null, pool: null, fixtures: [] };
    {
      const mHousing = new THREE.MeshStandardMaterial({ color: 0x231f1c, roughness: 0.42, metalness: 0.82, emissive: 0x000000, emissiveIntensity: 0 });
      const lensMat = new THREE.MeshBasicMaterial({ color: 0x6f6656, toneMapped: false });
      // 업라이팅 빛 콘 텍스처 — 램프(아래)에서 밝고 위로 퍼지며 사라진다
      const texStatueBeam = canvasTex(64, 256, (g, w, h) => {
        const img = g.createImageData(w, h);
        for (let y = 0; y < h; y++) {
          const v = 1 - y / (h - 1);
          const fade = Math.pow(1 - v, 1.15) * (0.35 + 0.65 * Math.min(1, v * 5 + 0.2));
          for (let x = 0; x < w; x++) {
            const u = Math.abs((x / (w - 1)) * 2 - 1);
            const a = Math.max(0, 1 - u * u * 0.95) * fade;
            const k = (y * w + x) * 4;
            img.data[k] = 255; img.data[k + 1] = 214; img.data[k + 2] = 150; img.data[k + 3] = Math.round(Math.min(1, a * 1.3) * 255);
          }
        }
        g.putImageData(img, 0, 0);
      });
      const coneMat = new THREE.MeshBasicMaterial({ map: texStatueBeam, color: 0xffcf8a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
      const defs = [
        { a: -0.50, r: 4.30 }, { a: 0.50, r: 4.30 },          // 기단 앞 좌우
        { a: -1.42, r: 4.42 }, { a: 1.42, r: 4.42 }           // 기단 옆 좌우
      ];
      const target = new THREE.Vector3(0, 5.1, 0.35);          // 불상 몸통 중앙
      const upY = new THREE.Vector3(0, 1, 0), fwdZ = new THREE.Vector3(0, 0, 1);
      defs.forEach((d) => {
        const fx = Math.sin(d.a) * d.r, fz = Math.cos(d.a) * d.r;
        // 바닥 원형 받침 + 짧은 기둥
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.07, 14), mHousing); base.position.set(fx, 0.035, fz); base.castShadow = true; ped.add(base);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.20, 8), mHousing); stem.position.set(fx, 0.16, fz); stem.castShadow = true; ped.add(stem);
        // 스포트등 캔 — 불상 몸통 중앙을 향해 위로 기울인다
        const canP = new THREE.Vector3(fx, 0.34, fz);
        const dir = target.clone().sub(canP).normalize();
        const can = new THREE.Group(); can.position.copy(canP); can.quaternion.setFromUnitVectors(fwdZ, dir); ped.add(can);
        const body2 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.36, 12), mHousing); body2.rotation.x = Math.PI / 2; body2.castShadow = true; can.add(body2);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.02, 6, 16), mHousing); rim.position.z = 0.18; can.add(rim);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.078, 16), lensMat); lens.position.z = 0.182; can.add(lens);
        // 금빛 업라이팅 빛 콘 — 렌즈에서 불상 몸통까지 부채꼴로 퍼진다
        const L = target.distanceTo(canP) * 0.80;
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.09, L, 14, 1, true), coneMat);
        const upDir = dir.clone();
        cone.quaternion.setFromUnitVectors(upY, upDir);
        cone.position.copy(canP).addScaledVector(upDir, L / 2 + 0.16);
        cone.renderOrder = 3; cone.frustumCulled = false; ped.add(cone);
        statueUplight.cones.push(cone);
        statueUplight.fixtures.push({ x: +fx.toFixed(2), z: +fz.toFixed(2), y: 0.34 });
      });
      // 바닥·기단에 번지는 따뜻한 빛 웅덩이 (가짜 업라이팅 번짐)
      const texUpPool = canvasTex(128, 128, (g) => {
        const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
        gr.addColorStop(0, 'rgba(255,226,170,0.85)'); gr.addColorStop(0.45, 'rgba(255,200,128,0.42)'); gr.addColorStop(1, 'rgba(255,180,100,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      });
      const poolMat = new THREE.MeshBasicMaterial({ map: texUpPool, color: 0xffb870, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 8.2), poolMat);
      pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.055, 1.5); pool.renderOrder = 2; ped.add(pool);
      statueUplight.count = defs.length; statueUplight.coneMat = coneMat; statueUplight.lensMat = lensMat; statueUplight.poolMat = poolMat; statueUplight.pool = pool;
      statueInfo.uplight = statueUplight;
    }

    // ── 기도 자리 (v3.3.1) — 계단 앞 광장의 융단 · 야외 방석 8석 · '기도의 자리' 표석 ──
    {
      const rugMat = new THREE.MeshStandardMaterial({ color: 0x6a2822, roughness: 0.94, emissive: 0x1c0705, emissiveIntensity: 0.35 });
      const rugEdgeMat = new THREE.MeshStandardMaterial({ color: 0x3d1a16, roughness: 0.95 });
      const goldTrim = new THREE.MeshStandardMaterial({ color: 0xd9a747, metalness: 0.7, roughness: 0.4, emissive: 0x3a2408, emissiveIntensity: 0.3 });
      const RG = PRAY_RUG;
      put(ped, new THREE.BoxGeometry(RG.hw * 2 + 0.3, 0.05, RG.hd * 2 + 0.3), rugEdgeMat, 0, 0.025, RG.lz);
      put(ped, new THREE.BoxGeometry(RG.hw * 2, 0.062, RG.hd * 2), rugMat, 0, 0.031, RG.lz);
      makeInst(UNIT_BOX, goldTrim, [
        { p: [0, 0.066, RG.lz - RG.hd + 0.16], s: [RG.hw * 2 - 0.5, 0.014, 0.06] },
        { p: [0, 0.066, RG.lz + RG.hd - 0.16], s: [RG.hw * 2 - 0.5, 0.014, 0.06] },
        { p: [-RG.hw + 0.25, 0.066, RG.lz], s: [0.06, 0.014, RG.hd * 2 - 0.36] },
        { p: [RG.hw - 0.25, 0.066, RG.lz], s: [0.06, 0.014, RG.hd * 2 - 0.36] }
      ], ped);

      // 방석 8석 — 윗면 높이는 PRAY_CUSHION_TOP(0.165)과 맞춘다
      const cBaseMat = new THREE.MeshStandardMaterial({ color: 0x3b261a, roughness: 0.9 });
      const cTopMat = new THREE.MeshStandardMaterial({ color: 0x8d3a2c, roughness: 0.88, emissive: 0x240a07, emissiveIntensity: 0.4 });
      const basesP = [], topsP = [], trimsP = [];
      PRAY_CUSHIONS.forEach((c) => {
        basesP.push({ p: [c.lx, 0.065, c.lz], s: [0.92, 0.03, 0.92] });
        topsP.push({ p: [c.lx, 0.1225, c.lz], s: [0.86, 0.085, 0.86] });
        trimsP.push({ p: [c.lx, 0.167, c.lz - 0.33], s: [0.62, 0.012, 0.045] });
        trimsP.push({ p: [c.lx, 0.167, c.lz + 0.33], s: [0.62, 0.012, 0.045] });
      });
      makeInst(UNIT_BOX, cBaseMat, basesP, ped);
      makeInst(UNIT_BOX, cTopMat, topsP, ped);
      makeInst(UNIT_BOX, goldTrim, trimsP, ped);
      // 방석 슬롯 등록 — 큰절 버튼으로 방석에 앉아 입상을 향해 절한다
      PRAY_CUSHIONS.forEach((c) => {
        cushionSlots.push({ id: c.id, index: c.index, x: c.x, z: c.z, y: c.y, row: c.row, occupied: null, kind: 'pray', facing: c.facing });
      });

      // '기도의 자리' 표석 (계단 바로 앞)
      const plaqueTex = canvasTex(512, 128, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#d8cfba'); gr.addColorStop(1, '#a99d83');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#6d6046'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#3d321d'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '700 62px "TempleSerif", "Noto Serif KR", serif';
        g.fillText('기도의 자리', w / 2, h / 2 + 4);
      });
      const stonePlaque = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.48), new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.85 }));
      stonePlaque.position.set(0, 0.03, 5.55); stonePlaque.receiveShadow = true; ped.add(stonePlaque);
    }
  }

  /* ══════════ 불전함 2기 추가 (부처님 입상 앞 · 제2대웅전 앞) ══════════ */
  const extraDonation = [];
  {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3f1e, roughness: 0.62, metalness: 0.05 });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x452709, roughness: 0.72 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a747, metalness: 0.86, roughness: 0.28, emissive: 0x2a1a04, emissiveIntensity: 0.22 });
    const plaqueMat = new THREE.MeshStandardMaterial({ map: texPlaque('불전'), roughness: 0.5, metalness: 0.3, emissive: 0x2a1a04, emissiveIntensity: 0.3 });
    const slotMat = new THREE.MeshStandardMaterial({ color: 0x0e0903, roughness: 0.95 });
    const hitMat2 = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    const pmat2 = new THREE.PointsMaterial({ map: texGlow, color: 0xffd766, size: 0.26, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    DONATION_BOXES.slice(1).forEach((def) => {
      const grp = new THREE.Group();
      grp.position.set(def.x, def.y, def.z);
      grp.rotation.y = def.rot || 0;
      grp.scale.setScalar((def.scale || 1.45) * 1.05);
      root.add(grp);
      put(grp, new THREE.BoxGeometry(0.78, 0.78, 0.58), woodMat, 0, 0.62, 0);
      [-0.24, 0.24].forEach((y) => put(grp, new THREE.BoxGeometry(0.82, 0.055, 0.62), brass, 0, 0.62 + y, 0));
      [-1, 1].forEach((sx) => put(grp, new THREE.BoxGeometry(0.05, 0.8, 0.6), brass, sx * 0.39, 0.62, 0));
      const lid = put(grp, new THREE.BoxGeometry(0.87, 0.07, 0.67), woodDark, 0, 1.02, 0); lid.rotation.x = 0.05;
      put(grp, new THREE.BoxGeometry(0.44, 0.012, 0.09), brass, 0, 1.055, 0.02);
      put(grp, new THREE.BoxGeometry(0.38, 0.02, 0.045), slotMat, 0, 1.062, 0.02);
      put(grp, new THREE.BoxGeometry(0.42, 0.15, 0.03), plaqueMat, 0, 0.66, 0.30);
      put(grp, new THREE.TorusGeometry(0.07, 0.018, 6, 14, Math.PI), brass, 0, 0.92, 0.31);
      [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]].forEach(([x, z]) => put(grp, new THREE.BoxGeometry(0.1, 0.2, 0.1), woodDark, x, 0.13, z));
      // 야외 돌 받침판
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 1.02), M.stonePlain);
      slab.position.set(0, -0.035, 0); slab.receiveShadow = true; grp.add(slab);
      // 터치 판정
      const hit = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.15), hitMat2);
      hit.position.y = 0.62; hit.userData = { kind: 'donation', id: def.id }; grp.add(hit);
      hitMeshes.push(hit);
      // 공덕 파티클
      const n = 40;
      const pos = new Float32Array(n * 3), seed = [];
      for (let i = 0; i < n; i++) { seed.push({ a: Math.random() * Math.PI * 2, r: Math.random() * 0.26, up: 0.7 + Math.random() * 1.5, delay: Math.random() * 0.32 }); pos[i * 3 + 1] = 1.15; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, pmat2); grp.add(pts);
      // v3.14.11: 불전함별 PointLight 제거 — 공용 fxLight(alwaysOn)를 연출 순간에만 밟힌다
      extraDonation.push({ def, group: grp, fx: { t: 99, points: pts, seed, glowI: 0 } });
    });
  }
  const donateFxs = [{ fx: donateFx, def: DONATION_BOXES[0] }, ...extraDonation.map((r) => ({ fx: r.fx, def: r.def }))];

  /* v3.11.1 — 불전 올리기 3D 이펙트: 불전함 투입구에서 피어오르는 금빛 빛줄기 + 금화·연꽃잎 파티클 + 금빛 시주 봉투 */
  const donateFly = { t: 99, dur: 0.36, from: new THREE.Vector3(), to: new THREE.Vector3(), mesh: null, count: 0 };
  {
    const DONATE_FX_DUR = 3.1;
    const texDonateEnv = canvasTex(128, 96, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#ffeaa6'); gr.addColorStop(0.5, '#ffd35a'); gr.addColorStop(1, '#e0a238');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#b02a1e'; g.lineWidth = 9; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#8a1c12'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 46px "TempleSerif", "Noto Serif KR", serif';
      g.fillText('불전', w / 2, h / 2 + 3);
    });
    const fly = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.19),
      new THREE.MeshBasicMaterial({ map: texDonateEnv, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
    fly.visible = false; fly.name = 'donateFly'; root.add(fly);
    donateFly.mesh = fly;

    const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
    donateFxs.forEach((it, bi) => {
      const def = it.def, fx = it.fx;
      fx.dur = DONATE_FX_DUR;
      // 불전함 그룹의 실제 배율·회전·투입구 위치 (그룹마다 다르다: 제1대웅전 1.45 · 입상 0.89 · 제2대웅전 1.10 · 제3대웅전 1.52)
      const sc = bi === 0 ? 1.45 : ((def.scale || 1.45) * 1.05);
      const rot = def.rot || 0;
      const slot = { x: def.x + Math.sin(rot) * 0.02 * sc, y: def.y + 1.062 * sc, z: def.z + Math.cos(rot) * 0.02 * sc };
      it.scale = sc; it.slot = slot;
      // ① 금빛 빛줄기 — 투입구에서 수직으로 피어오른다
      const beamMat = new THREE.MeshBasicMaterial({ map: texBeam, color: 0xffd98a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
      const beamH = 3.9 + sc * 0.4;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * sc, 0.46 * sc, beamH, 18, 1, true), beamMat);
      beam.position.set(slot.x, slot.y + beamH / 2 - 0.08, slot.z);
      beam.visible = false; beam.name = 'donateBeam'; root.add(beam);
      fx.beam = beam; fx.beamMat = beamMat;
      // ② 금화 파티클 — 투입구 위로 나선을 그리며 솟아오르는 금빛 동전
      const COIN_N = 14;
      const coinMat = new THREE.MeshBasicMaterial({ color: 0xffd35e, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 12), coinMat, COIN_N);
      coins.visible = false; coins.frustumCulled = false; coins.name = 'donateCoins';
      coins.userData.seed = [];
      for (let i = 0; i < COIN_N; i++) {
        coins.setMatrixAt(i, zeroM);
        coins.userData.seed.push({ a: (i / COIN_N) * Math.PI * 2 + (i % 3) * 0.45, r: 0.12 + (i % 4) * 0.10, delay: (i % 5) * 0.13, spin: (i % 2 ? 1 : -1) * (0.8 + (i % 3) * 0.22), up: 0.55 + (i % 4) * 0.14, s: (0.9 + (i % 3) * 0.16) * sc });
      }
      coins.instanceMatrix.needsUpdate = true;
      root.add(coins);
      fx.coins = coins; fx.coinMat = coinMat;
      // ③ 금빛 연꽃잎 파티클
      const PETAL_N = 10;
      const petalMat = new THREE.MeshBasicMaterial({ color: 0xffd67a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const petals = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), petalMat, PETAL_N);
      petals.visible = false; petals.frustumCulled = false; petals.name = 'donatePetals';
      petals.userData.seed = [];
      for (let i = 0; i < PETAL_N; i++) {
        petals.setMatrixAt(i, zeroM);
        petals.userData.seed.push({ a: (i / PETAL_N) * Math.PI * 2 + 0.3, r: 0.28 + (i % 4) * 0.12, delay: (i % 4) * 0.17, spin: (i % 2 ? 1 : -1) * (0.6 + (i % 3) * 0.2), up: 0.7 + (i % 4) * 0.14, s: (0.85 + (i % 3) * 0.2) * Math.max(0.85, Math.min(1.2, sc)) });
      }
      petals.instanceMatrix.needsUpdate = true;
      root.add(petals);
      fx.petals = petals; fx.petalMat = petalMat;
    });
    donateFxs.zeroM = zeroM;
  }
  function resetDonateFx(it) {
    const fx = it.fx;
    fx.t = 99;
    fx.points.material.opacity = 0;
    const arr = fx.points.geometry.attributes.position.array;
    for (let i = 0; i < fx.seed.length; i++) { arr[i * 3] = 0; arr[i * 3 + 1] = 1.15; arr[i * 3 + 2] = 0; }
    fx.points.geometry.attributes.position.needsUpdate = true;
    if (fx.beam) { fx.beam.visible = false; fx.beamMat.opacity = 0; }
    if (fx.coinMat) fx.coinMat.opacity = 0;
    if (fx.coins) { fx.coins.visible = false; for (let i = 0; i < fx.coins.count; i++) fx.coins.setMatrixAt(i, donateFxs.zeroM); fx.coins.instanceMatrix.needsUpdate = true; }
    if (fx.petalMat) fx.petalMat.opacity = 0;
    if (fx.petals) { fx.petals.visible = false; for (let i = 0; i < fx.petals.count; i++) fx.petals.setMatrixAt(i, donateFxs.zeroM); fx.petals.instanceMatrix.needsUpdate = true; }
    fx.glowI = 0;
  }
  function donationCelebrate(boxId, opts = {}) {
    let it = boxId ? donateFxs.find((e) => e.def.id === boxId) : null;
    if (!it && opts && opts.x != null) {
      let bd = 2.6;
      for (const e of donateFxs) { const d = Math.hypot(opts.x - e.def.x, opts.z - e.def.z); if (d < bd) { bd = d; it = e; } }
    }
    if (!it) it = donateFxs[0];
    if (!it) return false;
    const fx = it.fx;
    fx.t = 0;
    const arr = fx.points.geometry.attributes.position.array;
    for (let i = 0; i < fx.seed.length; i++) { arr[i * 3] = 0; arr[i * 3 + 1] = 1.15; arr[i * 3 + 2] = 0; }
    fx.points.geometry.attributes.position.needsUpdate = true;
    fx.points.material.opacity = 0;
    fx.beam.visible = true; fx.beamMat.opacity = 0; fx.beam.scale.set(1, 1, 1); fx.beam.rotation.y = 0;
    fx.coins.visible = true; fx.coinMat.opacity = 0;
    fx.petals.visible = true; fx.petalMat.opacity = 0;
    fx.glowI = 10;   // v3.14.11 — 실제 조명은 공용 fxLight 가 다음 update() 에서 이 값으로 비춘다(라이트 수 고정)
    // 금빛 시주 봉투가 아바타 손에서 투입구로 날아가 들어간다
    if (opts && opts.from) {
      donateFly.from.set(opts.from.x, opts.from.y, opts.from.z);
      donateFly.to.set(it.slot.x, it.slot.y + 0.02, it.slot.z);
      donateFly.t = 0; donateFly.mesh.visible = true;
      donateFly.mesh.position.copy(donateFly.from);
      donateFly.mesh.scale.setScalar(1);
      donateFly.count += 1;
    } else {
      donateFly.t = 99; donateFly.mesh.visible = false;
    }
    return true;
  }
  function donationBurst(x, z) {
    // v3.11.1: 기존 호출도 새 연출(빛줄기·금화·연꽃잎)을 함께 시작한다
    let id = null;
    if (x != null) {
      let bd = 1e9;
      for (const it of donateFxs) { const d = Math.hypot(x - it.def.x, z - it.def.z); if (d < bd) { bd = d; id = it.def.id; } }
    }
    if (id) return donationCelebrate(id);
    donateFxs.forEach((it) => { donationCelebrate(it.def.id); });
    return true;
  }
  function donationFxState(boxId) {
    const it = donateFxs.find((e) => e.def.id === boxId) || null;
    if (!it) return null;
    const fx = it.fx;
    return {
      boxId: it.def.id, t: fx.t, dur: fx.dur, active: fx.t < fx.dur,
      beam: { visible: fx.beam.visible, opacity: Number(fx.beamMat.opacity.toFixed(2)), y: Number(fx.beam.position.y.toFixed(2)) },
      glow: { opacity: Number(fx.points.material.opacity.toFixed(2)) },
      light: { intensity: Number((fx.glowI || 0).toFixed(2)), visible: (fx.glowI || 0) > 0.01 },
      coins: { visible: fx.coins.visible, count: fx.coins.count, opacity: Number(fx.coinMat.opacity.toFixed(2)) },
      petals: { visible: fx.petals.visible, count: fx.petals.count, opacity: Number(fx.petalMat.opacity.toFixed(2)) },
      slot: { x: Number(it.slot.x.toFixed(2)), y: Number(it.slot.y.toFixed(2)), z: Number(it.slot.z.toFixed(2)) },
      fly: {
        active: donateFly.t < donateFly.dur, visible: donateFly.mesh.visible, launched: donateFly.count,
        from: { x: Number(donateFly.from.x.toFixed(2)), y: Number(donateFly.from.y.toFixed(2)), z: Number(donateFly.from.z.toFixed(2)) },
        x: Number(donateFly.mesh.position.x.toFixed(2)), y: Number(donateFly.mesh.position.y.toFixed(2)), z: Number(donateFly.mesh.position.z.toFixed(2)),
        to: { x: Number(donateFly.to.x.toFixed(2)), y: Number(donateFly.to.y.toFixed(2)), z: Number(donateFly.to.z.toFixed(2)) }
      }
    };
  }
  function donationNearest(x, z, maxD = 2.6) {
    let best = null, bd = maxD;
    for (const def of DONATION_BOXES) {
      const d = Math.hypot(x - def.x, z - def.z);
      if (d < bd) { bd = d; best = def; }
    }
    return best;
  }

  /* ══════════ 표지판 2기 (다리 어귀 · 섬 입구) ══════════ */
  {
    const signPostMat = M.woodDark;
    function makeSignpost(x, z, rotY, lines, baseY = 0) {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.3, 0.16), signPostMat); post.position.y = 1.15; post.castShadow = true; g.add(post);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 4), M.woodRedDark); cap.position.y = 2.44; cap.rotation.y = Math.PI / 4; g.add(cap);
      lines.forEach((txt, i) => {
        // v3.5.3: 256×72 → 512×144 캔버스 · 글자 폭에 맞춰 자동 축소(안 잘리게)
        const tex = canvasTex(512, 144, (c, w, h) => {
          c.fillStyle = '#f2dcaa'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#7a4a16'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
          c.fillStyle = '#3a2306'; c.textAlign = 'center'; c.textBaseline = 'middle';
          let size = 84;
          c.font = boardFont(size);
          while (c.measureText(txt).width > w - 56 && size > 24) { size -= 2; c.font = boardFont(size); }
          c.fillText(txt, w / 2, h / 2 + 4);
        });
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 0.06), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: 0x2a1a06, emissiveIntensity: 0.28 }));
        board.position.set(0, 1.98 - i * 0.5, 0.1); board.castShadow = true; g.add(board);
      });
      g.position.set(x, baseY, z); g.rotation.y = rotY;
      root.add(g);
    }
    makeSignpost(13.75, 9.4, -1.8, ['제2대웅전 →', '부처님 입상 →']);
    makeSignpost(24.0, 3.7, 0.2, ['← 제1대웅전', '제2대웅전 ↑', '부처님 입상 →']);
    // v3.10.1 — 이벤트 스팟 · 산언덕 안내 표지판 (v3.11.0: 제3대웅전 다리 어귀에서 비켜 소원 연못 남서쪽으로)
    makeSignpost(47.5, 5.0, -1.15, ['행운의 소원 연못 →', '제3대웅전 다리 ↑']);
    makeSignpost(79.8, -3.6, 1.35, ['해돋이 전망대 →', '소원 돌탑 ↑'], HILL.H);
    makeSignpost(84.2, 12.6, 2.36, ['제3대웅전 ↑', '큰 범종각 →'], HILL.H);
    // v3.11.0 — 12지신 광장 다리 어귀 안내 표지판 (다리 어귀 서쪽, 남쪽 통로에서 다리로 들어서는 자리)
    makeSignpost(87.0, 14.2, -2.5, ['🐲 12지신 광장 ↓', '용궁 십이지신 수호신'], HILL.H);
  }

  /* ══════════ 섬의 꽃밭 · 연꽃 (인스턴스) ══════════ */
  {
    // 화초 덤불 (입상 연화대좌 둘레 + 섬 가장자리)
    const puffs = [];
    const basePts = [[39.2, 15.4], [42.5, 16.0], [46.0, 15.6], [49.4, 13.8], [51.2, 10.4], [26.6, 8.4], [25.8, 11.6], [27.0, 14.6], [30.5, 16.4], [34.0, 16.8], [50.6, 9.2], [38.4, 14.2], [28.6, 10.2]];   // v3.11.0: 다리 입구를 막던 관목을 연못 둘레로 옮김
    const flowerCols = [0xffa6c4, 0xffd85e, 0xfff0f4, 0xffb36b, 0xff8fb5, 0xffe184];
    // 연화대좌를 둘러싼 꽃 화단 (부처님이 계신 정면 계단·기도 자리 쪽은 비워 둔다)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3;
      if (Math.abs(Math.atan2(Math.sin(a - 3.55), Math.cos(a - 3.55))) < 0.78) continue;
      basePts.push([44 + Math.cos(a) * 5.7, 9.5 + Math.sin(a) * 5.7]);
    }
    basePts.forEach(([x, z], i) => {
      const n = 4;
      for (let k = 0; k < n; k++) {
        const px = x + (Math.random() - 0.5) * 1.25, pz = z + (Math.random() - 0.5) * 1.25;
        const s = 0.3 + ((i * 7 + k * 3) % 5) * 0.075;
        puffs.push({ p: [px, s * 0.38, pz], r: [0, i * 1.3 + k, 0], s: [s * 1.2, s * 0.72, s], c: (i + k) % 3 === 0 ? 0x4f8f4e : flowerCols[(i * 2 + k) % flowerCols.length] });
      }
    });
    makeInst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, emissive: 0x1a0e08, emissiveIntensity: 0.2 }), puffs, root);

    // 연꽃 군락 (꽃밭 가장자리)
    const lotuses = [[33.2, 15.8], [35.4, 16.4], [38.0, 16.9], [40.8, 17.0], [43.2, 16.6], [50.6, 12.6], [51.8, 8.6], [25.6, 10.2], [26.2, 13.4], [29.0, 16.2]];
    const petItems = [], cenItems = [];
    lotuses.forEach(([lx, lz], li) => {
      const col = li % 3 === 0 ? 0xffd85e : (li % 3 === 1 ? 0xff9ec2 : 0xfff2f6);
      const s = 0.9 + (li % 4) * 0.12;
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        petItems.push({ p: [lx + Math.cos(a) * 0.13 * s, 0.3 * s, lz + Math.sin(a) * 0.13 * s], r: [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55], s: [0.13 * s, 0.42 * s, 0.13 * s], c: col });
      }
      cenItems.push({ p: [lx, 0.36 * s, lz], s: [0.11 * s, 0.1 * s, 0.11 * s], c: 0xffcf5e });
    });
    makeInst(new THREE.ConeGeometry(1, 1, 5), new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x3a1c2a, emissiveIntensity: 0.3 }), petItems, root);
    makeInst(UNIT_SPH, new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0x4a3208, emissiveIntensity: 0.4 }), cenItems, root);
  }

  // 범종각
  const bellPav = new THREE.Group();
  bellPav.position.set(MAP.bellPos.x, 0, MAP.bellPos.z);
  root.add(bellPav);
  let bellPivot = null;
  {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.16, 3.9), M.stone);
    base.position.y = 0.08; base.receiveShadow = true; base.castShadow = true; bellPav.add(base);
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 3.0, 10), M.woodRed);
      post.position.set(sx * 1.4, 0.16 + 1.5, sz * 1.4);
      post.castShadow = true; bellPav.add(post);
      const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 10), M.stonePlain);
      pb.position.set(sx * 1.4, 0.25, sz * 1.4); bellPav.add(pb);
    }));
    [-1, 1].forEach((s) => {
      const beam1 = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.3, 0.24), M.dancheong);
      beam1.position.set(0, 3.08, s * 1.4); bellPav.add(beam1);
      const beam2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 3.3), M.dancheong);
      beam2.position.set(s * 1.4, 3.08, 0); bellPav.add(beam2);
    });
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 2.9), M.woodDark);
    cross.position.set(0, 3.0, 0); bellPav.add(cross);
    // 지붕
    const eave = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 4.4), M.roofRidge);
    eave.position.y = 3.48; eave.castShadow = true; bellPav.add(eave);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.5, 4), M.roof);
    roof.position.y = 4.28; roof.rotation.y = Math.PI / 4; bellPav.add(roof);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), M.gold);
    top.position.y = 5.05; bellPav.add(top);

    // 범종
    bellPivot = new THREE.Group();
    bellPivot.position.set(0, 3.0, 0);
    bellPav.add(bellPivot);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 6), M.woodDark);
    chain.position.y = -0.2; bellPivot.add(chain);
    const prof = [
      new THREE.Vector2(0.02, 0.0), new THREE.Vector2(0.58, 0.0), new THREE.Vector2(0.55, 0.1),
      new THREE.Vector2(0.47, 0.5), new THREE.Vector2(0.41, 0.95), new THREE.Vector2(0.3, 1.25),
      new THREE.Vector2(0.16, 1.4), new THREE.Vector2(0.02, 1.44)
    ];
    const bellMesh = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), M.bronze);
    bellMesh.position.y = -1.72;
    bellMesh.castShadow = true;
    bellPivot.add(bellMesh);
    [0.08, 0.62].forEach((ry) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(ry === 0.08 ? 0.56 : 0.44, 0.035, 6, 24), M.goldDark);
      band.rotation.x = Math.PI / 2;
      band.position.y = -1.72 + ry;
      bellPivot.add(band);
    });
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.05, 8, 6), lanternHitMat);
    hit.position.y = -0.95;
    hit.userData = { kind: 'bell', id: 'bell' };
    bellPivot.add(hit);
    hitMeshes.push(hit);
  }

  // 일주문 (산책로 끝)
  {
    const gate = new THREE.Group();
    gate.name = 'iljumun';
    gate.position.set(0, 0, 28.6);
    [-1, 1].forEach((sx) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.9), M.stonePlain);
      base.position.set(sx * 2.5, 0.2, 0); gate.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.2, 12), M.woodRed);
      col.position.set(sx * 2.5, 2.5, 0); col.castShadow = true; gate.add(col);
      const lt = makeLantern('pink', { isDefault: true });
      lt.group.position.set(sx * 1.8, 4.62, 0.25);
      lt.group.scale.setScalar(0.85);
      lt.group.children.forEach((ch) => { if (ch.isMesh && ch.material === lanternHitMat) ch.visible = false; });
      const gi = hitMeshes.indexOf(lt.hit);
      if (gi >= 0) hitMeshes.splice(gi, 1);
      gate.add(lt.group);
    });
    const beamG = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.55, 0.5), M.dancheong);
    beamG.position.y = 4.5; gate.add(beamG);
    // 일주문 현판 '용궁사'
    const gpm = new THREE.MeshStandardMaterial({ map: texPlaque('용궁사'), roughness: 0.45, metalness: 0.4, emissive: 0x2a1a04, emissiveIntensity: 0.35 });
    const gp = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.95, 0.12), gpm);
    gp.position.set(0, 3.86, -0.3);
    gate.add(gp);
    const gpf = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.12, 0.08), M.woodRedDark);
    gpf.position.set(0, 3.86, -0.24);
    gate.add(gpf);
    const roofG = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.32, 2.1), M.roofRidge);
    roofG.position.y = 4.95; roofG.rotation.z = 0; gate.add(roofG);
    const roofTop = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 7.4, 4, 1), M.roofRidge);
    roofTop.rotation.z = Math.PI / 2; roofTop.rotation.x = Math.PI / 4;
    roofTop.position.y = 5.15; gate.add(roofTop);
    root.add(gate);
  }

  /* ══════════ 자연 : 소나무 · 나무 · 덤불 · 산 · 구름 ══════════ */
  const pinePositions = [
    // 해송 — 대웅전 좌우 · 마당 가장자리 절벽 위 (바다 전망은 시원하게 트여 있도록 듬성듬성)
    // v3.9.0: 넓어진 앞마당(±13.2)·공양간 자리(8.95, 18.9)를 비켜 옮김
    [-14.6, 5.2], [-13.8, -5.0], [-14.1, -11.8], [-13.1, -22.7],
    [14.2, -3.4], [14.15, 10.9], [14.0, -11.7], [12.6, -21.9],
    // 산책로 · 일주문 곁 절벽 위
    [-11.8, 20.5], [-7.3, 27.1], [12.8, 15.8], [8.0, 29.8],
    // 대웅전 뒤 언덕 숲
    [-5.3, -30.0], [0.0, -33.3], [5.8, -32.8],
    // 동쪽 섬(제2대웅전 구역) 가장자리 해송
    ...[2.34, 2.78, 3.62, 0.32, 0.92, -0.62, -1.12, -1.72].map((th) => [ISLAND.cx + Math.cos(th) * (islandR(th) - 0.55), ISLAND.cz + Math.sin(th) * (islandR(th) - 0.55)]),
    // v3.5.0 치유의 공원 가장자리 해송 (다리 축·정자·쉼터 자리는 비운다)
    ...[0.55, 1.15, 1.75, 2.35, 2.95, 3.55, 4.15, 4.75, 5.35, 5.95]
      .map((th) => [PARK.cx + Math.cos(th) * (parkR(th) - 2.4), PARK.cz + Math.sin(th) * (parkR(th) - 2.4)])
      .filter(([x, z]) => !nearBridgeCorridor(x, z, 1.5) && Math.hypot(x - HEAL_PAVILION.x, z - HEAL_PAVILION.z) > 5.5 && Math.hypot(x - HEAL_SHELTER.x, z - HEAL_SHELTER.z) > 5.5),
    // 산언덕 비탈 · 꼭대기 돌난간 밖 해송 (y = 산언덕 지형 높이 — 아래에서 붙인다)
  ];
  // 산언덕 해송 — 지형 높이를 따로 계산해 붙인다 (v3.11.0: 넓어진 꼭대기 광장 바깥 사면을 따라 14그루 재배치)
  // v3.14.5: [69.5, 5.0] 해송은 넓어진 돌계단(소맷돌 바깥선 z 5.58)과 겹쳐 남쪽 사면 [68.4, 8.4] 로 옮겼다
  [[68.4, 8.4], [68.5, -6.5], [72.5, -14.0], [79.0, -18.2], [88.5, -21.3], [100.0, -22.5], [110.0, -20.8], [118.5, -10.0], [120.0, 0.5], [115.5, 11.5], [106.5, 16.0], [96.0, 16.6], [82.0, 14.6], [76.5, 11.2]]
    .forEach(([x, z]) => pinePositions.push([x, z, hillHeightAt(x, z)]));
  // v3.4.3 — 12지신 광장 담장 너머 소나무 숲 (해동용궁사 12지신상 뒤태 분위기 · v3.9.0 넓어진 담장 바깥으로)
  [14, 38, 62, 86, 110, 134, 158, 176].forEach((deg, i) => {
    const th = Math.PI * (deg / 180);
    const rr = i % 2 ? 13.76 : 13.6;
    pinePositions.push([ZODIAC.cx + Math.cos(th) * rr, ZODIAC.cz + Math.sin(th) * rr, ZODIAC.y]);
  });
  {
    const n = pinePositions.length;
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.28, 3.4, 7);
    trunkGeo.translate(0, 1.7, 0);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, M.bark, n);
    const coneGeo = new THREE.ConeGeometry(1, 1, 8);
    const layers = [
      { r: 2.15, h: 3.0, y: 2.7 },
      { r: 1.65, h: 2.6, y: 4.15 },
      { r: 1.1, h: 2.1, y: 5.45 }
    ];
    const coneInsts = layers.map((l) => new THREE.InstancedMesh(coneGeo, M.leafPine.clone(), n));
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const [x, z, py] = pinePositions[i];
      const y0 = py || 0;
      const s = 0.82 + ((i * 37) % 10) / 10 * 0.55;
      const rot = (i * 1.7) % (Math.PI * 2);
      dummy.position.set(x, y0, z); dummy.rotation.set(0, rot, 0); dummy.scale.set(s, s, s);
      dummy.updateMatrix(); trunkInst.setMatrixAt(i, dummy.matrix);
      layers.forEach((l, li) => {
        dummy.position.set(x, y0 + l.y * s, z);
        dummy.rotation.set(0, rot + li, 0);
        dummy.scale.set(l.r * s, l.h * s, l.r * s);
        dummy.updateMatrix(); coneInsts[li].setMatrixAt(i, dummy.matrix);
        const hue = 0.38 + ((i + li) % 5) * 0.006;
        col.setHSL(hue, 0.42 + (i % 4) * 0.03, 0.29 + ((i + li) % 3) * 0.03);
        coneInsts[li].setColorAt(i, col);
      });
    }
    trunkInst.castShadow = true; trunkInst.receiveShadow = true;
    root.add(trunkInst);
    coneInsts.forEach((inst) => { inst.castShadow = true; inst.receiveShadow = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; root.add(inst); });
  }

  // 활엽수 (둥근 나무)
  const roundTrees = [
    [-9.0, -29.8, 0.9], [9.2, -29.6, 0.9],
    [ISLAND.cx + Math.cos(2.05) * (islandR(2.05) - 0.75), ISLAND.cz + Math.sin(2.05) * (islandR(2.05) - 0.75), 0.8],
    [ISLAND.cx + Math.cos(1.05) * (islandR(1.05) - 0.85), ISLAND.cz + Math.sin(1.05) * (islandR(1.05) - 0.85), 0.8],   // v3.4.0: 소원 연못 앞을 가리지 않도록 남쪽으로 옮김
    // 산언덕 비탈 활엽수 (v3.11.0 · y = 지형 높이 · 꼭대기 광장 바깥 사면)
    [75.5, 12.6, 0.85, hillHeightAt(75.5, 12.6)], [109.5, 15.2, 0.8, hillHeightAt(109.5, 15.2)],
    // v3.5.0 치유의 공원 활엽수 (연못 둘레길 바깥 잔디밭)
    [-42.5, 12.5, 0.85], [-50.5, 20.5, 0.9], [-63.5, 27.0, 0.85], [-75.0, 21.0, 0.9],
    [-86.0, -3.0, 0.85], [-76.0, -17.0, 0.9], [-51.0, -15.8, 0.85], [-88.5, 8.5, 0.8]
  ];
  // v3.5.0 치유의 공원 꽃나무 (분홍·연분홍 봄꽃 수관)
  {
    const flowerTrees = [
      [-42.0, 9.0, 0.9], [-52.0, 22.5, 0.95], [-72.0, 24.5, 0.9], [-89.5, 11.5, 0.85],
      [-89.0, -7.5, 0.9], [-70.0, -24.5, 0.95], [-49.0, -21.0, 0.9], [-40.5, 15.5, 0.85]
    ].filter(([x, z]) => !nearBridgeCorridor(x, z, 1.5));
    const nF = flowerTrees.length;
    const trunkGeoF = new THREE.CylinderGeometry(0.16, 0.3, 2.7, 8);
    trunkGeoF.translate(0, 1.35, 0);
    const tInstF = new THREE.InstancedMesh(trunkGeoF, M.bark, nF);
    const bInstF = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true, emissive: 0x3a1a24, emissiveIntensity: 0.25 }), nF * 4);
    const colsF = [0xffc4d6, 0xffdde7, 0xffb3c9, 0xffe9f0];
    flowerTrees.forEach(([x, z, s], i) => {
      dummy.position.set(x, 0, z); dummy.rotation.set(0, i * 0.9, 0); dummy.scale.set(s, s, s);
      dummy.updateMatrix(); tInstF.setMatrixAt(i, dummy.matrix);
      [[0, 3.3, 0, 1.6], [0.95, 2.85, 0.3, 1.1], [-0.9, 2.9, -0.35, 1.15], [0.1, 3.95, -0.1, 1.05]].forEach(([dx, dy, dz, r], pi) => {
        dummy.position.set(x + dx * s, dy * s, z + dz * s);
        dummy.rotation.set(i * 0.4, i + pi, 0);
        dummy.scale.set(r * s, r * s * 0.85, r * s);
        dummy.updateMatrix(); bInstF.setMatrixAt(i * 4 + pi, dummy.matrix);
        _col.set(colsF[(i + pi) % colsF.length]);
        bInstF.setColorAt(i * 4 + pi, _col);
      });
    });
    tInstF.castShadow = true; bInstF.castShadow = true; bInstF.receiveShadow = true;
    if (bInstF.instanceColor) bInstF.instanceColor.needsUpdate = true;
    root.add(tInstF, bInstF);
  }
  {
    const n = roundTrees.length;
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.34, 3.0, 8);
    trunkGeo.translate(0, 1.5, 0);
    const tInst = new THREE.InstancedMesh(trunkGeo, M.bark, n);
    const ballGeo = new THREE.IcosahedronGeometry(1, 1);
    const bInst = new THREE.InstancedMesh(ballGeo, M.leafRound.clone(), n * 3);
    const col = new THREE.Color();
    roundTrees.forEach(([x, z, s, py], i) => {
      const y0 = py || 0;
      dummy.position.set(x, y0, z); dummy.rotation.set(0, i, 0); dummy.scale.set(s, s, s);
      dummy.updateMatrix(); tInst.setMatrixAt(i, dummy.matrix);
      const parts = [[0, 3.7, 0, 1.75], [1.05, 3.1, 0.35, 1.2], [-0.95, 3.2, -0.4, 1.25]];
      parts.forEach(([dx, dy, dz, r], pi) => {
        dummy.position.set(x + dx * s, y0 + dy * s, z + dz * s);
        dummy.rotation.set(i * 0.4, i + pi, 0);
        dummy.scale.set(r * s, r * s * 0.86, r * s);
        dummy.updateMatrix(); bInst.setMatrixAt(i * 3 + pi, dummy.matrix);
        col.setHSL(0.3 + ((i + pi) % 4) * 0.012, 0.45, 0.34 + ((i + pi) % 3) * 0.035);
        bInst.setColorAt(i * 3 + pi, col);
      });
    });
    tInst.castShadow = true;
    bInst.castShadow = true; bInst.receiveShadow = true;
    if (bInst.instanceColor) bInst.instanceColor.needsUpdate = true;
    root.add(tInst, bInst);
  }

  // 덤불 · 꽃灌木 (v3.9.0: 넓어진 앞마당 테두리 밖으로)
  {
    const bushes = [];
    for (let z = -2; z <= 12; z += 1.6) {
      const rx2 = 13.95 + Math.random() * 0.4, rz2 = z + Math.random() * 0.5;
      const lx2 = -13.95 - Math.random() * 0.4, lz2 = z + Math.random() * 0.5;
      if (!(rx2 > 11.3 && rz2 > -0.6 && rz2 < 3.9)) bushes.push([rx2, rz2, 0]);   // 다리 어귀는 비워 둔다
      if (!nearBridgeCorridor(lx2, lz2, 0.9)) bushes.push([lx2, lz2, 0]);           // v3.5.0: 네 번째 다리(BRIDGE4) 어귀는 비워 둔다
    }
    for (let x = -11; x <= 11; x += 1.7) {
      if (Math.abs(x) < 3.2) continue;
      const bx = x + Math.random() * 0.4, bz = 13.45 + Math.random() * 0.4;
      if (bx > 6.3) continue;   // v3.8.0: 공양품점 앞자리(마당 남쪽 가장자리)는 비워 둔다
      bushes.push([bx, bz, 0]);
    }
    bushes.push([14.1, 8.6, 1], [14.3, 9.3, 1], [-14.4, -2.9, 0], [14.4, -2.9, 0], [-14.4, -6.5, 0], [14.4, -6.5, 0], [-13.6, -11.5, 0], [13.6, -11.5, 0]);
    const n = bushes.length;
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x62a85c, roughness: 0.95, flatShading: true }), n);
    const col = new THREE.Color();
    bushes.forEach(([x, z, flower], i) => {
      const s = 0.55 + ((i * 13) % 7) / 10 * 0.55;
      dummy.position.set(x, s * 0.42, z);
      dummy.rotation.set(0, i * 1.3, 0);
      dummy.scale.set(s * 1.15, s * 0.72, s);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
      if (flower) col.setHSL(0.95, 0.45, 0.62); else col.setHSL(0.32 + (i % 4) * 0.01, 0.42, 0.3 + (i % 3) * 0.03);
      inst.setColorAt(i, col);
    });
    inst.castShadow = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    root.add(inst);
  }

  // 앞마당 품밭 돌멩이 (v3.9.0: 넓어진 마당 테두리 밖으로)
  {
    const stones = [[-14.3, 3], [-14.2, 8.5], [14.1, -1], [14.4, 10.5], [-14.2, -3.5], [13.6, 13.8], [-6.8, 15.5], [6.4, 16.8], [-8.2, 21], [8.6, 23.6], [-4.2, 16.2], [5.2, 29]];
    const inst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.3, 0), M.stonePlain, stones.length);
    stones.forEach(([x, z], i) => {
      dummy.position.set(x, 0.12, z);
      dummy.rotation.set(i, i * 2, i * 0.5);
      const s = 0.7 + (i % 4) * 0.25;
      dummy.scale.set(s * 1.3, s * 0.75, s);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    });
    inst.castShadow = true; inst.receiveShadow = true;
    root.add(inst);
  }

  // 수평선 너머 먼 바위섬 (바다 위 옅고 낮은 실루엣)
  {
    const isletMat = new THREE.MeshLambertMaterial({ color: 0x9ab2c0, flatShading: true, fog: false });
    const farMat = new THREE.MeshLambertMaterial({ color: 0xaec2cc, flatShading: true, fog: false });
    [[-170, 36, 36, 6.5, isletMat], [-148, -24, 22, 4.5, farMat], [152, 94, 38, 6, isletMat], [62, 172, 26, 5, farMat], [-98, 160, 30, 4.5, isletMat], [174, -48, 26, 5, farMat]].forEach(([x, z, r, h, mat]) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 11, 1), mat);
      m.position.set(x, SEA_Y + h / 2, z);
      m.rotation.y = (x * 0.13) % 3;
      m.scale.set(1, 1, 0.72);
      root.add(m);
    });
  }

  // 구름
  const clouds = [];
  {
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    const cGeo = new THREE.SphereGeometry(1, 10, 8);
    const defs = [[-55, 42, -70, 7], [30, 48, -85, 9], [75, 40, -40, 6], [-80, 44, 20, 8], [60, 46, 50, 7], [-20, 50, 80, 8], [10, 40, -110, 11], [-90, 38, -10, 6], [96, 30, 150, 12], [-60, 28, 132, 10], [-128, 34, 60, 10], [132, 32, 30, 11], [44, 24, 164, 9]];
    defs.forEach(([x, y, z, s], i) => {
      const g = new THREE.Group();
      [[0, 0, 0, 1], [1.1, 0.1, 0, 0.72], [-1.05, 0.05, 0.1, 0.68], [0.35, 0.35, 0.2, 0.7], [-0.35, 0.28, -0.1, 0.62]].forEach(([dx, dy, dz, r]) => {
        const m = new THREE.Mesh(cGeo, cloudMat);
        m.position.set(dx * s, dy * s, dz * s);
        m.scale.set(s * r, s * r * 0.55, s * r * 0.8);
        g.add(m);
      });
      g.position.set(x, y, z);
      root.add(g);
      clouds.push({ g, speed: 0.25 + (i % 3) * 0.12, x0: x });
    });
  }

  // 떠다니는 빛가루 (꽃가루)
  let motes = null;
  {
    const n = 110;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 26;
      pos[i * 3 + 1] = 0.5 + Math.random() * 10.5;
      pos[i * 3 + 2] = -23 + Math.random() * 45;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: texGlow, color: 0xffe7a8, size: 0.13, transparent: true, opacity: 0.7,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
    });
    motes = new THREE.Points(geo, mat);
    root.add(motes);
  }

  /* ══════════ 업데이트 & 공개 API ══════════ */
  let bellSwingT = 99;
  let bellSwingAmp = 0;
  let bigBellT = 99;

  /* ══════════ v3.12.0 — 낮 · 노을 · 밤 시간대 (자동/낮/밤) ══════════
     t ∈ [0, 2] — 0 = 낮 · 1 = 노을 · 2 = 밤. 자동 모드에서는 기기 로컬 시간으로 목표 t 를 정하고
     (06~17시 낮 · 17~19시 노을(18시 정점) · 19~06시 밤) 하늘·바다·안개·조명·노을/달·별빛·야경 등을 부드럽게 바꿔 준다. */
  const TM_ADD = (base, add, k) => base + add * k;
  const TM_P = {
    day: {
      skyTop: new THREE.Color(0x2366bd), skyMid: new THREE.Color(0x8ac6ee), skyBot: new THREE.Color(0xe8f1ee),
      warmCol: new THREE.Color(0xffcc8a), warmAmt: 0.72, glowCol: new THREE.Color(0xffb861), glowAmt: 0.42,
      coreCol: new THREE.Color(0xffdb99), coreAmt: 0.55, horizon: new THREE.Color(0xccdbdf), night: 0,
      sunDir: SUN_DIR.clone(), sunGlowCol: new THREE.Color(0xffc987), sunGlowOp: 0.72, sunGlowScale: 86,
      sunCoreCol: new THREE.Color(0xfff1cf), sunCoreOp: 0.95, sunCoreScale: 24,
      hemiSky: new THREE.Color(0xcfe6ff), hemiGround: new THREE.Color(0x3f6b3c), hemiI: 1.0,
      sunCol: new THREE.Color(0xfff0d0), sunI: 1.75, sunPos: new THREE.Vector3(26, 40, 24),
      seaDeep: new THREE.Color(0x135a8a), seaShallow: new THREE.Color(0x3cb6d2), seaSun: new THREE.Color(0xffd592),
      seaFoam: new THREE.Color(0xfffaf0), hazeWarm: new THREE.Color(0xffdcae), hazeCool: new THREE.Color(0xcfe4ee),
      fog: new THREE.Color(0xcfeaf2), fogNear: 46, fogFar: 135,
      exposure: 0.96, litMul: 1.0, spotMul: 1.0, statueMul: 1.0, parkMul: 1.0, restMul: 1.0, envMul: 1.0,
      stoneLamp: new THREE.Color(0xffdf9a)
    },
    sunset: {
      skyTop: new THREE.Color(0x2c2f7a), skyMid: new THREE.Color(0xe97a52), skyBot: new THREE.Color(0xffd38a),
      warmCol: new THREE.Color(0xff8a4e), warmAmt: 0.88, glowCol: new THREE.Color(0xff8a3c), glowAmt: 0.78,
      coreCol: new THREE.Color(0xffc77a), coreAmt: 0.82, horizon: new THREE.Color(0xf2a070), night: 0,
      sunDir: SUNSET_DIR.clone(), sunGlowCol: new THREE.Color(0xff9a52), sunGlowOp: 0.9, sunGlowScale: 110,
      sunCoreCol: new THREE.Color(0xffd090), sunCoreOp: 0.98, sunCoreScale: 36,
      hemiSky: new THREE.Color(0xffc89a), hemiGround: new THREE.Color(0x4a3b34), hemiI: 0.84,
      sunCol: new THREE.Color(0xff9a52), sunI: 1.55, sunPos: new THREE.Vector3(58, 13, 30),
      seaDeep: new THREE.Color(0x2a2450), seaShallow: new THREE.Color(0xc4604a), seaSun: new THREE.Color(0xff9d5c),
      seaFoam: new THREE.Color(0xffe6cf), hazeWarm: new THREE.Color(0xffb07a), hazeCool: new THREE.Color(0xd7a0a0),
      fog: new THREE.Color(0xf0a67a), fogNear: 46, fogFar: 135,
      exposure: 0.98, litMul: 1.12, spotMul: 1.05, statueMul: 1.0, parkMul: 0.95, restMul: 1.15, envMul: 0.92,
      stoneLamp: new THREE.Color(0xffe8b4)
    },
    night: {
      skyTop: new THREE.Color(0x03071c), skyMid: new THREE.Color(0x0b1838), skyBot: new THREE.Color(0x172b50),
      warmCol: new THREE.Color(0x2c3f6e), warmAmt: 0.42, glowCol: new THREE.Color(0x6b8ad0), glowAmt: 0.30,
      coreCol: new THREE.Color(0xd6e4ff), coreAmt: 0.72, horizon: new THREE.Color(0x0c1628), night: 1,
      sunDir: MOON_DIR.clone(), sunGlowCol: new THREE.Color(0x8fa8e0), sunGlowOp: 0.40, sunGlowScale: 66,
      sunCoreCol: new THREE.Color(0xe6efff), sunCoreOp: 0.96, sunCoreScale: 19,
      hemiSky: new THREE.Color(0x3a5a9a), hemiGround: new THREE.Color(0x141d30), hemiI: 0.30,
      sunCol: new THREE.Color(0x9db9ff), sunI: 0.44, sunPos: new THREE.Vector3(-27, 32, 56),
      seaDeep: new THREE.Color(0x04122a), seaShallow: new THREE.Color(0x11324f), seaSun: new THREE.Color(0xc2d6ff),
      seaFoam: new THREE.Color(0xbfd2ee), hazeWarm: new THREE.Color(0x1e3358), hazeCool: new THREE.Color(0x162846),
      fog: new THREE.Color(0x081226), fogNear: 36, fogFar: 112,
      exposure: 0.92, litMul: 1.45, spotMul: 1.18, statueMul: 0.55, parkMul: 0.45, restMul: 1.5, envMul: 0.5,
      stoneLamp: new THREE.Color(0xfff1c6)
    }
  };
  const timeMood = {
    mode: 'auto', hour: 12, hourOverride: null, cur: 0, target: 0, instant: true,
    night: 0, litMul: 1, spotMul: 1, statueMul: 1, exposure: 0.96, envMul: 1,
    fogColor: new THREE.Color(0xcfeaf2), fogNear: 46, fogFar: 135, key: 'day'
  };
  // 숯불·석등·창호처럼 밤에 더 따뜻하게 빛날 재질들 (emissiveIntensity 를 밤에 올린다)
  const nightWarmMats = [];
  const warmRest = [];
  restGroup.traverse((o) => { if (o.isPointLight) warmRest.push({ l: o, base: o.intensity }); });
  {
    // 공양간 한지 창호·정자 등불·쉼터 표시등 — 이름·재질로 찾아 등록
    restGroup.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material;
      if (m.emissive && m.emissive.getHex() === 0xffb45e && m.emissiveIntensity > 0) nightWarmMats.push({ m, day: m.emissiveIntensity, night: Math.max(m.emissiveIntensity * 2.1, 1.05) });
    });
  }

  /* ══════════ v3.14.2 — 사찰 야간 경관조명 ══════════
     · 대형 청동 대불 : 연못 돌 테두리에 세운 3D 투광등 4기(금속 하우징 · 발광 렌즈 · 빛 원뿔)와
       스포트라이트 4기 · 좌대 보조광으로 밤이 되면 대불 전신·얼굴·광배를 따뜻한 금빛으로 비춘다.
     · 주요 전각·문·불상(제1·2·3대웅전 · 천왕문 · 해탈문 · 일주문 · 범종각 · 치유의 정자 · 와불상 · 입상 부처님 · 포대화상) :
       단청 · 기와 · 목재 · 현판 · 사진 패널의 emissiveMap 발광 + 핵심 포인트라이트 + 처마등(3D 경관 등기구 · 한 번에 인스턴스 렌더)로
       은은한 금빛/온백색 경관조명을 만든다. 라이트는 꼭 필요한 곳에만 두어 모바일 성능 부담을 줄인다. */
  const nightLand = { mats: [], lights: [], floods: [], fixtures: [], lamps: [], beams: [], sprites: [] };
  const nightFixtures = new THREE.Group();
  nightFixtures.name = 'nightLandscape';
  root.add(nightFixtures);
  const nightSkipMats = new Set(nightWarmMats.map((w) => w.m));

  function regNightMat(mat, opt = {}) {
    if (!mat || !mat.isMeshStandardMaterial || mat.userData.__nightLand) return null;
    mat.userData.__nightLand = true;
    const dayCol = mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000);
    const dayI = mat.emissiveIntensity != null ? mat.emissiveIntensity : 1;
    if (opt.mapEm && mat.map && !mat.emissiveMap) { mat.emissiveMap = mat.map; mat.needsUpdate = true; }
    const rec = { mat, dayCol, dayI, nightCol: opt.nightCol ? opt.nightCol.clone() : new THREE.Color(0xffd9a8), nightI: opt.nightI == null ? 0.5 : opt.nightI, kind: opt.kind || '' };
    nightLand.mats.push(rec);
    return rec;
  }
  const nlWarmOf = (col, tint) => col.clone().multiply(new THREE.Color(tint));
  // 색만 있는 구조 재질(목재·기둥·처마 띠·용마루·금빛 장식 등)의 야간 발광 계수
  const NL_COL_RULES = {
    0x9c3323: { i: 0.42, t: 0xffd6ac },   // 붉은 기둥 · 들보
    0x7a2418: { i: 0.48, t: 0xffd6ac },   // 진홍 기둥 · 현판 틀
    0x5a341c: { i: 0.38, t: 0xffd0a0 },   // 짙은 목재
    0x1f6a52: { i: 0.30, t: 0xffe0b4 },   // 청록 기둥머리 · 박공 띠
    0x235c49: { i: 0.38, t: 0xffe0b4 },   // 처마 끝 단청
    0x2a6b58: { i: 0.30, t: 0xffe0b4 },   // 서까래 청록
    0x363e43: { i: 0.22, t: 0xffd2a0 },   // 용마루 · 회색 기와선
    0x4c565c: { i: 0.18, t: 0xffd2a0 },
    0xf0e6d0: { i: 0.22, t: 0xffe2b8 },   // 박공 회벽
    0xece0c8: { i: 0.20, t: 0xffe2b8 },   // 회벽
    0xe6b048: { i: 0.80, t: 0xffcf70 },   // 금빛 장식
    0xf7d070: { i: 0.80, t: 0xffd880 },
    0xb98a33: { i: 0.70, t: 0xffc870 },
    0xd9a747: { i: 0.62, t: 0xffc870 },
    0x9c7632: { i: 0.55, t: 0xffb860 },   // 청동 (범종)
    0xe7bb60: { i: 0.70, t: 0xffcf70 },
    0xf3cd79: { i: 0.70, t: 0xffd880 }
  };
  function classifyNightMat(m) {
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.alphaTest > 0 || m.emissiveMap) return null;
    if (nightSkipMats.has(m) || m.userData.__nightLand) return null;
    const hex = m.color ? m.color.getHex() : -1;
    const hasMap = !!m.map;
    const mw = hasMap && m.map.image ? m.map.image.width : 0;
    const emHex = m.emissive ? m.emissive.getHex() : 0;
    // 금빛 현판 — 밤에 금빛 바탕과 글씨가 또렷하게 살아난다
    if (hasMap && emHex === 0x2a1a04 && m.metalness >= 0.3 && m.roughness <= 0.5)
      return { kind: 'plaque', nightI: 0.56, nightCol: new THREE.Color(0xffe2b2), mapEm: true };
    // 단청 (들보 · 기둥머리 · 처마판) — 천장 안쪽 단청판(원래 어두운 녹색 자체 발광)은 더 은은하게
    if (hasMap && mw === 256 && m.metalness < 0.1 && Math.abs(m.roughness - 0.75) < 0.015 && (hex === 0xffffff || hex === 0x9a9a9a)) {
      const ceilLike = hex === 0x9a9a9a || emHex === 0x0c2a20 || emHex === 0x0d3327;
      return ceilLike
        ? { kind: 'ceiling', nightI: 0.40, nightCol: new THREE.Color(0xffd4a2), mapEm: true }
        : { kind: 'dancheong', nightI: 0.70, nightCol: new THREE.Color(0xffd6a2), mapEm: true };
    }
    // 기와지붕
    if (hasMap && hex === 0xffffff && m.metalness >= 0.02 && m.metalness <= 0.12 && Math.abs(m.roughness - 0.86) < 0.03)
      return { kind: 'roof', nightI: 0.32, nightCol: new THREE.Color(0xffcb92), mapEm: true };
    const r = NL_COL_RULES[hex];
    if (r) return { kind: 'structure', nightI: r.i, nightCol: nlWarmOf(m.color, r.t) };
    return null;
  }
  function registerNightGroup(g, mult = 1) {
    if (!g) return 0;
    let n = 0;
    g.traverse((o) => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m) continue;
        const rule = classifyNightMat(m);
        if (rule) {
          if (mult !== 1 && rule.kind !== 'plaque') rule.nightI *= mult;
          if (regNightMat(m, rule)) n++;
        }
      }
    });
    return n;
  }
  // 조각상(사천왕 · 포대화상)처럼 이미 고유 발광이 있는 재질은 밤에 발광을 키운다
  function boostNightEmissiveGroup(g, iMul = 1.9) {
    if (!g) return;
    g.traverse((o) => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (!m || !m.isMeshStandardMaterial || m.transparent || m.alphaTest > 0 || m.emissiveMap) continue;
        if (nightSkipMats.has(m) || m.userData.__nightLand) continue;
        const emHex = m.emissive ? m.emissive.getHex() : 0;
        if (emHex !== 0 && m.emissiveIntensity > 0) {
          const nightCol = m.emissive.clone().lerp(new THREE.Color(0xffc878), 0.45);
          regNightMat(m, { kind: 'statue', nightI: Math.min(1.25, m.emissiveIntensity * iMul + 0.18), nightCol });
        } else if (m.color) {
          regNightMat(m, { kind: 'statue', nightI: 0.26, nightCol: nlWarmOf(m.color, 0xffd6ac) });
        }
      }
    });
  }

  const nlHaeTal = root.getObjectByName('haeTalMun');
  const nlIlju = root.getObjectByName('iljumun');
  const nlPav = root.getObjectByName('healPavilion');
  const nlGuardians = ['cheonwang-jiguk', 'cheonwang-jeungjang', 'cheonwang-gwangmok', 'cheonwang-damun'].map((n) => root.getObjectByName(n)).filter(Boolean);
  // 전각별 발광 세기 — 이미 법당 조명이 밝은 제3대웅전 · 산언덕 큰 범종각은 재질을 따로 떼어내(아래) 은은하게만 발광시킨다
  const unshareGroupMats = (g) => {
    if (!g) return;
    const map = new Map();
    g.traverse((o) => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      if (Array.isArray(o.material)) {
        o.material = o.material.map((m) => {
          if (!m || !m.isMeshStandardMaterial) return m;
          let c = map.get(m); if (!c) { c = m.clone(); map.set(m, c); }
          return c;
        });
      } else if (o.material && o.material.isMeshStandardMaterial) {
        let c = map.get(o.material); if (!c) { c = o.material.clone(); map.set(o.material, c); }
        o.material = c;
      }
    });
  };
  unshareGroupMats(hall3);
  unshareGroupMats(bellPav3);
  registerNightGroup(hall, 0.85);
  registerNightGroup(hall2, 0.80);
  registerNightGroup(hall3, 0.10);
  registerNightGroup(bellPav3, 0.40);
  [bellPav, nlHaeTal, cheonwangmun, nlPav, nlIlju, restGroup, shopGroup, altarGroup].forEach((g) => registerNightGroup(g, 1));
  if (hoteiInfo.group) registerNightGroup(hoteiInfo.group);
  nlGuardians.forEach((g) => boostNightEmissiveGroup(g, 1.9));
  if (hoteiInfo.group) boostNightEmissiveGroup(hoteiInfo.group, 1.15);

  // 금빛 입상 부처님(GZ) 전용 야간 발광 — 밤에도 황금빛이 또렷하게
  regNightMat(GZ.gold, { kind: 'statue', nightI: 0.95, nightCol: new THREE.Color(0xffb246) });
  regNightMat(GZ.goldL, { kind: 'statue', nightI: 1.00, nightCol: new THREE.Color(0xffc65c) });
  regNightMat(GZ.goldD, { kind: 'statue', nightI: 0.80, nightCol: new THREE.Color(0xd28a30) });
  regNightMat(GZ.hair, { kind: 'statue', nightI: 0.68, nightCol: new THREE.Color(0x9a6e2c) });
  regNightMat(GZ.face, { kind: 'statue', nightI: 0.56, nightCol: new THREE.Color(0x8a5a22) });
  regNightMat(GZ.mouth, { kind: 'statue', nightI: 0.56, nightCol: new THREE.Color(0xc0704a) });

  // 사진 패널 불상들 — 밤에 따뜻한 온백색으로 더 환하게 발광
  let nlHealPhotoRec = null;
  if (healBuddha) {
    const ph = healBuddha.getObjectByName('healBuddhaPhoto');
    if (ph && ph.material) nlHealPhotoRec = regNightMat(ph.material, { kind: 'photo', nightI: 0.88, nightCol: new THREE.Color(0xffeed8) });
    const bk = healBuddha.getObjectByName('healBuddhaBack');
    if (bk && bk.material) regNightMat(bk.material, { kind: 'photoBack', mapEm: true, nightI: 0.58, nightCol: new THREE.Color(0xffd2a2) });
    const sd = healBuddha.getObjectByName('healBuddhaSide');
    if (sd && sd.material) regNightMat(sd.material, { kind: 'photoSide', nightI: 0.46, nightCol: nlWarmOf(sd.material.color, 0xffd8ae) });
    // 배광판 앞면(사진 뒤판)
    healBuddha.traverse((o) => {
      if (o.isMesh && o.material && o.name !== 'healBuddhaPhoto' && o.name !== 'healBuddhaBack' && o.name !== 'healBuddhaSide' && !o.material.userData.__nightLand) {
        regNightMat(o.material, { kind: 'photoBack', nightI: 0.52, nightCol: nlWarmOf(o.material.color || new THREE.Color(0x46675f), 0xffd8ae) });
      }
    });
  }
  const nlPhotoBright = (grp, names, nightI, nightCol) => {
    if (!grp) return;
    names.forEach((nm) => {
      const o = grp.getObjectByName(nm);
      if (o && o.material && o.material.isMeshStandardMaterial) {
        const mat = Array.isArray(o.material) ? o.material[0] : o.material;
        regNightMat(mat, { kind: 'photo', nightI, nightCol: new THREE.Color(nightCol) });
      }
    });
  };
  // (릴리프 메시는 높이맵 로드 후 비동기로 생기므로, 메시 이름 + 재질 참조 둘 다로 등록)
  nlPhotoBright(hall2, ['reclineFlatPhoto', 'reclineFront'], 0.64, 0xffe6c2);
  nlPhotoBright(hall3, ['medicineFlatPhoto', 'medicineFront'], 0.64, 0xffe6c2);
  // v3.14.3 — 제3대웅전 후불탱화 : 낮에는 원래 색, 밤에는 은은한 금빛 온백색으로 또렷하게 (v3.14.2 에서 하얀 벽으로 사라졌던 것 복구)
  const nlHall3Taenghwa = hall3.getObjectByName('hall3Taenghwa');
  if (nlHall3Taenghwa && nlHall3Taenghwa.material) {
    regNightMat(nlHall3Taenghwa.material, { kind: 'taenghwa', nightI: 0.56, nightCol: new THREE.Color(0xffe7c4) });
  }
  if (reclineInfo.photoMat) regNightMat(reclineInfo.photoMat, { kind: 'photo', nightI: 0.64, nightCol: new THREE.Color(0xffe6c2) });
  if (reclineInfo.backMat) regNightMat(reclineInfo.backMat, { kind: 'photo', nightI: 0.86, nightCol: new THREE.Color(0xffe0b4) });
  const nlMedInfo = triad3Info.med || (hall3.userData && hall3.userData.medInfo) || null;
  if (nlMedInfo && nlMedInfo.photoMat) regNightMat(nlMedInfo.photoMat, { kind: 'photo', nightI: 0.64, nightCol: new THREE.Color(0xffe6c2) });
  if (nlMedInfo && nlMedInfo.backMat) regNightMat(nlMedInfo.backMat, { kind: 'photo', nightI: 0.86, nightCol: new THREE.Color(0xffe0b4) });
  if (hoteiInfo.group) { nlPhotoBright(hoteiInfo.group, ['hoteiFront', 'hoteiFlatPhoto'], 0.64, 0xffe6c2); nlPhotoBright(hoteiInfo.group, ['hoteiBack'], 0.52, 0xffe0b4); }
  // 입상 광장 부처님 (석조 사진 릴리프) — 밤에 온백색으로 부드럽게 발광
  if (statueInfo.stoneMat) regNightMat(statueInfo.stoneMat, { kind: 'photo', nightI: 0.46, nightCol: new THREE.Color(0xffe6c2) });
  if (statueInfo.stoneBackMat) regNightMat(statueInfo.stoneBackMat, { kind: 'photo', nightI: 0.30, nightCol: new THREE.Color(0xffe0b4) });

  /* ── 야간 경관조명 등기구 공용 재질 · 텍스처 ── */
  const nlMetalMat = new THREE.MeshStandardMaterial({ color: 0x2b2723, roughness: 0.42, metalness: 0.8, emissive: 0x1c140c, emissiveIntensity: 0.40 });
  const nlBrassMat = new THREE.MeshStandardMaterial({ color: 0xb98a45, roughness: 0.34, metalness: 0.82, emissive: 0x3a2608, emissiveIntensity: 0.45 });
  const NL_LENS_DAY = new THREE.Color(0x9c917e), NL_LENS_NIGHT = new THREE.Color(0xfff0cc);
  const nlLensMat = new THREE.MeshBasicMaterial({ color: NL_LENS_DAY.clone(), toneMapped: false });
  const nlGlowMat = new THREE.SpriteMaterial({ map: texGlow, color: 0xffdc9e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  // 빛 원뿔 텍스처 — 렌즈 쪽이 밝고 먼 쪽으로 퍼지며 사라진다
  const texNLBeam = canvasTex(128, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const v = 1 - y / (h - 1);                 // 0 = 렌즈 · 1 = 먼 끝
      const spread = 0.07 + 0.43 * v;
      const fade = Math.pow(1 - v, 1.3) * (0.32 + 0.68 * Math.min(1, v * 6 + 0.22));
      for (let x = 0; x < w; x++) {
        const u = (x / (w - 1)) * 2 - 1;
        const d = Math.abs(u) / spread;
        const a = d >= 1 ? 0 : Math.pow(1 - d * d, 1.8) * fade;
        const k = (y * w + x) * 4;
        img.data[k] = 255; img.data[k + 1] = 226; img.data[k + 2] = 172; img.data[k + 3] = Math.round(Math.min(1, a) * 255);
      }
    }
    g.putImageData(img, 0, 0);
  });
  // v3.14.7 — 빛 원뿔(사각형 두 장이 교차하는 얇은 빛줄기)은 멀리서 비스듬히 보면 밉맵이 좁은 빛줄기 알파를 주변 투명 픽셀과 평균내버려
  // 거리에 따라 빛 원뿔이 통째로 흐려져 사라진다(특히 비등방성 필터링이 약한 모바일 GPU에서 12지신 제단 빔이 다리 위 거리에서 소멸).
  // 밉맵을 끄고 선형 필터로만 샘플링해 거리와 무관하게 빛줄기 밝기를 유지한다.
  texNLBeam.generateMipmaps = false; texNLBeam.minFilter = THREE.LinearFilter; texNLBeam.needsUpdate = true;
  const nlBeamMat = new THREE.MeshBasicMaterial({ map: texNLBeam, color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const nlBeamGeo = new THREE.PlaneGeometry(1, 1); nlBeamGeo.translate(0, 0.5, 0); nlBeamGeo.rotateX(Math.PI / 2);

  function makeNLFlood(sc) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.30), nlMetalMat); base.position.y = 0.025; g.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.15, 8), nlMetalMat); post.position.y = 0.12; g.add(post);
    [-1, 1].forEach((sx) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.20, 0.07), nlMetalMat); arm.position.set(sx * 0.108, 0.22, -0.03); g.add(arm);
    });
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.27, 8), nlBrassMat); pin.rotation.z = Math.PI / 2; pin.position.set(0, 0.24, -0.03); g.add(pin);
    const head = new THREE.Group(); head.position.set(0, 0.24, 0); g.add(head);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.105, 0.34, 14), nlMetalMat);
    body.rotation.x = Math.PI / 2; body.position.z = -0.02; head.add(body);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 20), nlBrassMat); rim.position.z = 0.15; head.add(rim);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.132, 18), nlLensMat); lens.position.z = 0.151; head.add(lens);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.095, 0.07, 10), nlMetalMat); cap.rotation.x = Math.PI / 2; cap.position.z = -0.22; head.add(cap);
    const glow = new THREE.Sprite(nlGlowMat); glow.scale.set(1.15, 1.15, 1); glow.position.z = 0.19; head.add(glow);
    g.scale.setScalar(sc || 1);
    return { group: g, head, lens, glow };
  }

  /* 대형 청동 대불 — 연못 돌 테두리 위 투광등 4기 (3D 기구 + 빛 원뿔 + 스포트라이트) */
  {
    const P = HEAL_POND;
    const R_FLOOD = 11.06, Y_FLOOD = 0.44;
    const defs = [
      { a: -20, tgt: [P.x, 15.2, P.z - 0.9], intensity: 185, angle: 0.34, color: 0xffd7a0, decay: 1.45 },
      { a:  20, tgt: [P.x, 15.2, P.z + 0.9], intensity: 185, angle: 0.34, color: 0xffd7a0, decay: 1.45 },
      { a: -57, tgt: [P.x, 18.5, P.z - 0.6], intensity: 250, angle: 0.27, color: 0xffe2b6, decay: 1.45 },
      { a:  57, tgt: [P.x, 18.5, P.z + 0.6], intensity: 250, angle: 0.27, color: 0xffe2b6, decay: 1.45 }
    ];
    defs.forEach((d) => {
      const rad = d.a * Math.PI / 180;
      const x = P.x + Math.cos(rad) * R_FLOOD, z = P.z + Math.sin(rad) * R_FLOOD;
      const F = makeNLFlood(1.05);
      F.group.position.set(x, Y_FLOOD, z);
      nightFixtures.add(F.group);
      const sy = Y_FLOOD + 0.24 * 1.05;
      const dir = new THREE.Vector3(d.tgt[0] - x, d.tgt[1] - sy, d.tgt[2] - z);
      const dist = dir.length();
      const dn = dir.clone().normalize();
      F.head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dn);
      // 빛 원뿔 (교차하는 두 평면)
      const L = dist * 0.93;
      const W = 2 * L * Math.tan(d.angle) * 0.92;
      const bg = new THREE.Group();
      bg.position.set(x + dn.x * 0.18, sy + dn.y * 0.18, z + dn.z * 0.18);
      bg.quaternion.copy(F.head.quaternion);
      const bA = new THREE.Mesh(nlBeamGeo, nlBeamMat); bA.scale.set(W, 1, L); bA.frustumCulled = false; bg.add(bA);
      const bB = new THREE.Mesh(nlBeamGeo, nlBeamMat); bB.scale.set(W, 1, L); bB.rotation.z = Math.PI / 2; bB.frustumCulled = false; bg.add(bB);
      nightFixtures.add(bg);
      nightLand.beams.push(bg);
      // 스포트라이트
      const sp = new THREE.SpotLight(d.color, 0, 54, d.angle, 0.78, d.decay);
      sp.position.set(x, sy, z);
      sp.target.position.set(d.tgt[0], d.tgt[1], d.tgt[2]);
      root.add(sp, sp.target);
      nightLand.floods.push({ light: sp, base: d.intensity, day: 0, fixture: F, key: d.a < 0 ? 'outerS' : '' });
      nightLand.lights.push({ light: sp, base: d.intensity, day: 0, flood: true });
      nightLand.fixtures.push(F);
    });
    // 좌대 · 연화대좌 · 연못가 돌 테두리를 던지는 보조 온백색 광
    const wash = new THREE.PointLight(0xffcf92, 0, 22, 1.65);
    wash.position.set(P.x + 5.6, 3.4, P.z);
    root.add(wash);
    nightLand.lights.push({ light: wash, base: 30, day: 0 });
    // 대불 머리 뒤 은은한 금빛 후광
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffcf8c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.position.set(P.x - 1.15, 18.3, P.z); halo.scale.set(15, 15, 1);
    root.add(halo);
    nightLand.sprites.push({ sp: halo, day: 0, night: 0.30 });
  }

  /* 처마등 · 경관 등기구 — 위치를 모아 인스턴스로 한 번에 그린다 (드로우콜 절약) */
  const nlLampSpots = [];
  function addNLEaveLamp(x, y, z, sc = 1) { nlLampSpots.push([x, y, z, sc]); nightLand.lamps.push({ x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), s: sc }); }
  // 제1대웅전 — 처마 앞쪽 4기
  [[-8.7, 11.05, -4.5], [-3.2, 11.05, -4.5], [3.2, 11.05, -4.5], [8.7, 11.05, -4.5]].forEach(([x, y, z]) => addNLEaveLamp(x, y, z, 1.1));
  // 제2대웅전 — 처마 앞쪽 4기
  [39 - 7.4, 39 - 2.6, 39 + 2.6, 39 + 7.4].forEach((x) => addNLEaveLamp(x, 9.32, -1.95, 1.05));
  // 제3대웅전 — 1층 처마 4기 + 2층 처마 2기
  [[-2.5 - 8.0, 23.2, 92.08], [-2.5 - 2.6, 23.2, 92.08], [-2.5 + 2.6, 23.2, 92.08], [-2.5 + 8.0, 23.2, 92.08]].forEach(([z, y, x]) => addNLEaveLamp(x, y, z, 1.15));
  [[-2.5 - 3.2, 30.15, 91.0], [-2.5 + 3.2, 30.15, 91.0]].forEach(([z, y, x]) => addNLEaveLamp(x, y, z, 1.1));
  // 천왕문 — 동쪽(다리 쪽) 처마 2기 · 서쪽(공원 쪽) 처마 2기
  [[-33.18, 7.22, 0.4 - 1.75], [-33.18, 7.22, 0.4 + 1.75], [-37.62, 7.22, 0.4 - 1.75], [-37.62, 7.22, 0.4 + 1.75]].forEach(([x, y, z]) => addNLEaveLamp(x, y, z, 1.1));
  // 해탈문 — 서쪽(오르막 길) 처마 2기 · 동쪽(마당) 처마 2기
  [[75.68, 17.18, 1.5 - 1.7], [75.68, 17.18, 1.5 + 1.7], [79.52, 17.18, 1.5 - 1.7], [79.52, 17.18, 1.5 + 1.7]].forEach(([x, y, z]) => addNLEaveLamp(x, y, z, 1.1));
  // 일주문 — 처마 좌우 2기
  [[-2.95, 4.12, 28.78], [2.95, 4.12, 28.78]].forEach(([x, y, z]) => addNLEaveLamp(x, y, z, 1.0));
  // 산언덕 큰 범종각 — 처마 네 모서리 4기
  [[82.2 - 2.45, 15.95, 8.2 - 2.45], [82.2 + 2.45, 15.95, 8.2 - 2.45], [82.2 - 2.45, 15.95, 8.2 + 2.45], [82.2 + 2.45, 15.95, 8.2 + 2.45]].forEach(([x, y, z]) => addNLEaveLamp(x, y, z, 1.05));
  // 작은 범종각 — 처마 네 모서리 2기(남·북 앞)
  [[-8.65 - 1.75, 3.0, 4.4 + 1.75], [-8.65 + 1.75, 3.0, 4.4 + 1.75]].forEach(([x, y, z]) => addNLEaveLamp(x, y, z, 0.95));
  // 치유의 정자 — 처마 네 모서리 4기
  [[-83.5 - 2.35, 3.08, 2 - 2.35], [-83.5 + 2.35, 3.08, 2 - 2.35], [-83.5 - 2.35, 3.08, 2 + 2.35], [-83.5 + 2.35, 3.08, 2 + 2.35]].forEach(([x, y, z]) => addNLEaveLamp(x, y, z, 0.92));
  {
    const N = nlLampSpots.length;
    const mk = (mat, tv, sv) => {
      const inst = new THREE.InstancedMesh(tv, mat, N);
      inst.frustumCulled = false;
      nlLampSpots.forEach(([x, y, z, sc], i) => {
        _p3.set(x + sv[0] * sc, y + sv[1] * sc, z + sv[2] * sc);
        _q.set(0, 0, 0, 1); _s3.set(sc, sc, sc);
        _m4.compose(_p3, _q, _s3);
        inst.setMatrixAt(i, _m4);
      });
      inst.instanceMatrix.needsUpdate = true;
      nightFixtures.add(inst);
      return inst;
    };
    mk(nlLensMat, new THREE.CylinderGeometry(0.115, 0.095, 0.24, 8), [0, -0.045, 0]);
    mk(nlBrassMat, new THREE.CylinderGeometry(0.13, 0.16, 0.08, 8), [0, 0.10, 0]);
    mk(nlMetalMat, new THREE.CylinderGeometry(0.018, 0.018, 0.34, 5), [0, 0.30, 0]);
    mk(nlMetalMat, new THREE.CylinderGeometry(0.09, 0.06, 0.05, 8), [0, -0.19, 0]);
    // 처마등 빛망울 — 한 번의 Points 렌더
    const pg = new THREE.BufferGeometry();
    const pa = new Float32Array(N * 3);
    nlLampSpots.forEach(([x, y, z, sc], i) => { pa[i * 3] = x; pa[i * 3 + 1] = y - 0.045 * sc; pa[i * 3 + 2] = z; });
    pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
    const nlLampGlowMat = new THREE.PointsMaterial({ map: texGlow, color: 0xffd8a0, size: 1.9, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const pts = new THREE.Points(pg, nlLampGlowMat);
    pts.frustumCulled = false;
    nightFixtures.add(pts);
    nightLand.lampGlowMat = nlLampGlowMat;
  }

  /* 주요 전각·문 핵심 포인트라이트 — 밤에만 켜진다 */
  function addNLLight(light, base, day = 0) {
    light.intensity = 0;
    root.add(light);
    nightLand.lights.push({ light, base, day });
    return light;
  }
  {
    // 천왕문 — 사천왕 4기 · 기둥 · 들보 · 현판을 감싸는 따뜻한 빛
    addNLLight(new THREE.PointLight(0xffcf92, 0, 19, 1.55).translateX(-35.15).translateY(4.85).translateZ(0.4), 30);
    // 일주문 — 현판 「용궁사」와 처마·기둥
    addNLLight(new THREE.PointLight(0xffcf92, 0, 13, 1.6).translateX(0).translateY(4.05).translateZ(28.30), 18);
    // 해탈문 — 현판 「해탈문」 양면 · 단청 들보 · 기둥
    addNLLight(new THREE.PointLight(0xffcf92, 0, 15, 1.65).translateX(77.6).translateY(15.6).translateZ(1.5), 16);
    // 산언덕 큰 범종각 — 대형 청동 범종 · 종대 · 현판
    addNLLight(new THREE.PointLight(0xffcf92, 0, 17, 1.55).translateX(82.2).translateY(14.9).translateZ(8.2), 8);
    // 작은 범종각 — 범종 · 단청 들보
    addNLLight(new THREE.PointLight(0xffcf92, 0, 9.5, 1.65).translateX(-8.65).translateY(3.55).translateZ(4.4), 10);
    // 부처님 입상 광장 — 입상 앞에서 비추는 따뜻한 경관조명 (광장·입상만 밝힌다)
    addNLLight(new THREE.PointLight(0xffdca6, 0, 22, 1.5).translateX(37.4).translateY(5.4).translateZ(6.5), 44);
  }

  /* ══════════ v3.14.3 — 12지신 광장 야간 무드등 · 중앙 태극팔괘 제단 조명 ══════════
     · 12지신 석상 12기 앞 기단에 작은 지중 업라이트 2기씩(24기 · 인스턴스) → 따뜻한 금빛/온백색 무드등
     · 석상마다 빛망울(Points) + 은은한 빛 원뿔(투사광) + 발치 바닥 빛 웅덩이(인스턴스)로 무드등처럼 감싼다
     · 중앙 태극팔괘 제단 : 둘레 지중등 8기 + 상향 빛 원뿔 + 바닥 고리 발광 + 은은한 후광 + 태극팔괘 문양 발광
     · 실제 라이트는 중앙 1기 + 좌우 보조 2기(총 3기)만 추가해 모바일 성능 부담을 최소화한다. */
  const nlZodiac = (() => {
    const Z = ZODIAC, Y = Z.y, PLAT = Y + 0.56;
    const mood = zodiacPlaza.userData.mood || { mats: {}, plaqueMats: [] };
    const g = new THREE.Group();
    g.name = 'zodiacNightMood';
    nightFixtures.add(g);
    const N = ZODIAC_STATUES.length;

    // 1) 광장 재질 야간 발광 등록 — 밤에 석상·기단·담장·명패·태극팔괘가 은은히 살아난다
    const mm = mood.mats || {};
    if (mm.granite) regNightMat(mm.granite, { kind: 'zodiacStatue', mapEm: true, nightI: 0.17, nightCol: new THREE.Color(0xffd8a4) });
    if (mm.graniteDark) regNightMat(mm.graniteDark, { kind: 'zodiacStatue', nightI: 0.10, nightCol: new THREE.Color(0xffd09a) });
    if (mm.platform) regNightMat(mm.platform, { kind: 'zodiacStone', nightI: 0.08, nightCol: new THREE.Color(0xffd4a2) });
    if (mm.platformLow) regNightMat(mm.platformLow, { kind: 'zodiacStone', nightI: 0.07, nightCol: new THREE.Color(0xffd0a0) });
    if (mm.floor) regNightMat(mm.floor, { kind: 'zodiacStone', nightI: 0.04, nightCol: new THREE.Color(0xffd0a0) });
    if (mm.wall) regNightMat(mm.wall, { kind: 'zodiacWall', nightI: 0.10, nightCol: new THREE.Color(0xffd69c) });
    if (mm.wallLow) regNightMat(mm.wallLow, { kind: 'zodiacWall', nightI: 0.075, nightCol: new THREE.Color(0xffd69c) });
    if (mm.band) regNightMat(mm.band, { kind: 'zodiacBand', nightI: 0.22, nightCol: new THREE.Color(0xffe0b4) });
    if (mm.roof) regNightMat(mm.roof, { kind: 'zodiacRoof', mapEm: true, nightI: 0.24, nightCol: new THREE.Color(0xffcb92) });
    if (mm.eave) regNightMat(mm.eave, { kind: 'zodiacEave', nightI: 0.12, nightCol: new THREE.Color(0xffd2a0) });
    if (mm.altar) regNightMat(mm.altar, { kind: 'zodiacAltar', nightI: 0.22, nightCol: new THREE.Color(0xffd9aa) });
    (mood.plaqueMats || []).forEach((m) => regNightMat(m, { kind: 'zodiacPlaque', mapEm: true, nightI: 0.55, nightCol: new THREE.Color(0xfff0d6) }));
    if (mood.altarTopMat) regNightMat(mood.altarTopMat, { kind: 'zodiacTaegeuk', mapEm: true, nightI: 0.92, nightCol: new THREE.Color(0xfff1cf) });

    // 공용 텍스처 — 부드러운 바닥 빛 웅덩이 · 제단 둘레 은은한 빛 고리
    const texZodPool = canvasTex(128, 128, (c) => {
      const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.35, 'rgba(255,240,210,0.55)');
      gr.addColorStop(0.72, 'rgba(255,224,170,0.16)');
      gr.addColorStop(1, 'rgba(255,214,150,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    });
    const texZodRing = canvasTex(256, 256, (c) => {
      const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.54, 'rgba(255,255,255,0)');
      gr.addColorStop(0.68, 'rgba(255,236,190,0.45)');
      gr.addColorStop(0.82, 'rgba(255,240,205,0.95)');
      gr.addColorStop(0.92, 'rgba(255,214,150,0.30)');
      gr.addColorStop(1, 'rgba(255,214,150,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    });

    const ZOD_LENS_DAY = new THREE.Color(0x8f8674), ZOD_LENS_NIGHT = new THREE.Color(0xfff0c8);
    const zodLensMat = new THREE.MeshBasicMaterial({ color: ZOD_LENS_DAY.clone(), toneMapped: false });
    const zodBeamMat = new THREE.MeshBasicMaterial({ map: texNLBeam, color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const zodGlowMat = new THREE.PointsMaterial({ map: texGlow, color: 0xffdca4, size: 0.82, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const zodPoolMat = new THREE.MeshBasicMaterial({ map: texZodPool, color: 0xffc67a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const zodCenterPoolMat = new THREE.MeshBasicMaterial({ map: texZodPool, color: 0xffcc84, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const zodRingMat = new THREE.MeshBasicMaterial({ map: texZodRing, color: 0xffe2ac, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const zodHaloMat = new THREE.SpriteMaterial({ map: texGlow, color: 0xffd79c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

    const glowPos = [];          // 빛망울 위치 (석상 업라이트 24 + 제단 지중등 8)
    // 빛 원뿔은 모든 업라이트의 교차 두 평면을 하나의 BufferGeometry 로 합쳐 1콜로 그린다 (드로우콜 절약)
    const beamPos = [], beamUv = [], beamIdx = [];
    let beamCount = 0;
    const _zAxis = new THREE.Vector3(0, 0, 1), _bp = new THREE.Vector3(), _bq2 = new THREE.Quaternion(), _bm = new THREE.Matrix4();
    const addZodBeam = (start, target, halfAngle) => {
      const dir = target.clone().sub(start);
      const L = dir.length();
      if (L < 0.05) return;
      const q = new THREE.Quaternion().setFromUnitVectors(_zAxis, dir.normalize());
      const W = 2 * L * Math.tan(halfAngle) * 0.95;
      const corners = [[-0.5 * W, 0, 0], [0.5 * W, 0, 0], [0.5 * W, 0, L], [-0.5 * W, 0, L]];
      const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
      for (const rot of [0, Math.PI / 2]) {
        _bq2.copy(q); if (rot) _bq2.multiply(new THREE.Quaternion().setFromAxisAngle(_zAxis, rot));
        _bm.compose(start, _bq2, new THREE.Vector3(1, 1, 1));
        const base = beamPos.length / 3;
        for (let k = 0; k < 4; k++) {
          _bp.set(corners[k][0], corners[k][1], corners[k][2]).applyMatrix4(_bm);
          beamPos.push(_bp.x, _bp.y, _bp.z); beamUv.push(uvs[k][0], uvs[k][1]);
        }
        beamIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      beamCount++;
    };

    // 2) 12지신 석상 앞 지중 업라이트 — 석상마다 좌우 2기씩 (24기 · 인스턴스 4콜)
    {
      const baseGeo = new THREE.CylinderGeometry(0.10, 0.115, 0.05, 10);
      const bodyGeo = new THREE.CylinderGeometry(0.055, 0.078, 0.16, 10);
      const rimGeo = new THREE.TorusGeometry(0.064, 0.014, 6, 14); rimGeo.rotateX(Math.PI / 2);
      const lensGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.022, 12);
      const N_FIX = N * 2;
      const baseI = new THREE.InstancedMesh(baseGeo, nlMetalMat, N_FIX);
      const bodyI = new THREE.InstancedMesh(bodyGeo, nlMetalMat, N_FIX);
      const rimI = new THREE.InstancedMesh(rimGeo, nlBrassMat, N_FIX);
      const lensI = new THREE.InstancedMesh(lensGeo, zodLensMat, N_FIX);
      const poolGeo = new THREE.PlaneGeometry(2.5, 2.0); poolGeo.rotateX(-Math.PI / 2);
      const poolI = new THREE.InstancedMesh(poolGeo, zodPoolMat, N);
      const _m0 = new THREE.Matrix4(), _ml = new THREE.Matrix4(), _idq = new THREE.Quaternion();
      const _pos = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1);
      let fi = 0;
      ZODIAC_STATUES.forEach((st, si) => {
        const ux = Math.cos(st.th), uz = Math.sin(st.th);          // 바깥(석상) 방향
        const tx = -Math.sin(st.th), tz = Math.cos(st.th);         // 접선 방향
        const tiltQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(uz, 0, -ux), 0.28); // 석상 쪽으로 살짝 기울임
        [-1, 1].forEach((sd) => {
          const fx = Z.cx + ux * 9.86 + tx * sd * 0.78;
          const fz = Z.cz + uz * 9.86 + tz * sd * 0.78;
          // 받침 (수평)
          _pos.set(fx, PLAT + 0.025, fz);
          _ml.compose(_pos, _idq, _one); baseI.setMatrixAt(fi, _ml);
          // 몸체·테·렌즈 (석상 쪽으로 기울인 로컬 좌표)
          _pos.set(fx, PLAT + 0.03, fz);
          _m0.compose(_pos, tiltQ, _one);
          const setLocal = (inst, ly) => {
            _ml.makeTranslation(0, ly, 0); _ml.premultiply(_m0); inst.setMatrixAt(fi, _ml);
          };
          setLocal(bodyI, 0.08); setLocal(rimI, 0.16); setLocal(lensI, 0.165);
          // 렌즈 끝(빛이 나오는 곳)
          const lensTop = new THREE.Vector3(0, 0.19, 0).applyMatrix4(_m0);
          glowPos.push(lensTop.x, lensTop.y + 0.02, lensTop.z);
          // 빛 원뿔 — 렌즈 끝에서 석상 가슴·얼굴 쪽으로 상향
          const target = new THREE.Vector3(Z.cx + ux * 10.55 + tx * sd * 0.10, PLAT + 1.58, Z.cz + uz * 10.55 + tz * sd * 0.10);
          addZodBeam(lensTop, target, 0.40);
          fi++;
        });
        // 석상 발치 바닥 빛 웅덩이 (기단 윗면) — 길쭉한 타원이 석상 바깥 방향
        _pos.set(Z.cx + ux * 10.52, PLAT + 0.018, Z.cz + uz * 10.52);
        const pq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 - st.th, 0));
        _ml.compose(_pos, pq, _one); poolI.setMatrixAt(si, _ml);
      });
      [baseI, bodyI, rimI, lensI, poolI].forEach((inst) => { inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false; g.add(inst); });
    }

    // 3) 중앙 태극팔괘 제단 — 바닥 상향 지중등 8기 + 은은한 빛 고리 · 웅덩이 · 후광
    {
      const N_ALT = 8;
      const ringGeo = new THREE.TorusGeometry(0.115, 0.017, 6, 16); ringGeo.rotateX(Math.PI / 2);
      const lensGeo = new THREE.CylinderGeometry(0.092, 0.092, 0.02, 12);
      const ringI = new THREE.InstancedMesh(ringGeo, nlBrassMat, N_ALT);
      const lensI = new THREE.InstancedMesh(lensGeo, zodLensMat, N_ALT);
      const _m4a = new THREE.Matrix4(), _q0 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s1 = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < N_ALT; i++) {
        const a = (i / N_ALT) * Math.PI * 2;
        const px = Z.cx + Math.cos(a) * 3.34, pz = Z.cz + Math.sin(a) * 3.34;
        _p.set(px, Y + 0.035, pz); _m4a.compose(_p, _q0, _s1); ringI.setMatrixAt(i, _m4a);
        _p.set(px, Y + 0.04, pz); _m4a.compose(_p, _q0, _s1); lensI.setMatrixAt(i, _m4a);
        glowPos.push(px, Y + 0.06, pz);
        // 제단 위쪽으로 은은히 번지는 상향 빛
        addZodBeam(new THREE.Vector3(px, Y + 0.05, pz), new THREE.Vector3(Z.cx + Math.cos(a) * 1.55, Y + 0.72, Z.cz + Math.sin(a) * 1.55), 0.36);
      }
      ringI.instanceMatrix.needsUpdate = true; lensI.instanceMatrix.needsUpdate = true;
      ringI.frustumCulled = false; lensI.frustumCulled = false;
      g.add(ringI, lensI);
      // 바닥 빛 고리 (제단 둘레) · 중앙 바닥 빛 웅덩이 (광장 바닥을 은은한 금빛으로)
      const ringPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), zodRingMat);
      ringPlane.rotation.x = -Math.PI / 2; ringPlane.position.set(Z.cx, Y + 0.034, Z.cz); g.add(ringPlane);
      const cPool = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 9.2), zodCenterPoolMat);
      cPool.rotation.x = -Math.PI / 2; cPool.position.set(Z.cx, Y + 0.03, Z.cz); g.add(cPool);
      // 제단 위 은은한 금빛 후광
      const halo = new THREE.Sprite(zodHaloMat);
      halo.position.set(Z.cx, Y + 1.15, Z.cz); halo.scale.set(6.4, 2.7, 1); g.add(halo);
      nightLand.sprites.push({ sp: halo, day: 0, night: 0.26 });
    }

    // 4) 빛망울 — 업라이트 24기 + 제단 지중등 8기 = 32기 (Points 1콜) · 빛 원뿔 전체 1콜
    //    v3.14.7: 정점을 광장 중앙(Z.cx, Z.cz) 기준 로컬 좌표로 바꾸고 메시를 광장 중앙에 둔다 —
    //    (원점에 두면 투명 객체 정렬에서 카메라보다 훨씬 먼 물체로 취급되어 다른 가산 광층과의 그리기 순서가 뒤틀릴 수 있다)
    {
      const localize = (arr) => {
        const out = new Float32Array(arr.length);
        for (let i = 0; i < arr.length; i += 3) { out[i] = arr[i] - Z.cx; out[i + 1] = arr[i + 1]; out[i + 2] = arr[i + 2] - Z.cz; }
        return out;
      };
      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.BufferAttribute(localize(glowPos), 3));
      pg.computeBoundingSphere();
      const pts = new THREE.Points(pg, zodGlowMat);
      pts.position.set(Z.cx, 0, Z.cz);
      pts.frustumCulled = false; g.add(pts);
      if (beamPos.length) {
        const bgeo = new THREE.BufferGeometry();
        bgeo.setAttribute('position', new THREE.Float32BufferAttribute(localize(beamPos), 3));
        bgeo.setAttribute('uv', new THREE.Float32BufferAttribute(beamUv, 2));
        bgeo.setIndex(beamIdx);
        bgeo.computeBoundingSphere();
        const beamMesh = new THREE.Mesh(bgeo, zodBeamMat);
        beamMesh.position.set(Z.cx, 0, Z.cz);
        beamMesh.frustumCulled = false; g.add(beamMesh);
      }
    }

    // 5) 실제 라이트 3기만 추가 — 중앙 제단 상공 1기 + 광장 동·서 보조 2기 (밤 분위기를 해치지 않게 은은하게)
    addNLLight(new THREE.PointLight(0xffd49a, 0, 14, 1.8).translateX(Z.cx).translateY(Y + 3.0).translateZ(Z.cz), 7);
    [132, 48].forEach((deg) => {
      const a = deg * Math.PI / 180;
      addNLLight(new THREE.PointLight(0xffcf92, 0, 12, 1.8).translateX(Z.cx + Math.cos(a) * 7.4).translateY(Y + 3.4).translateZ(Z.cz + Math.sin(a) * 7.4), 5);
    });

    return {
      lensMat: zodLensMat, lensDay: ZOD_LENS_DAY, lensNight: ZOD_LENS_NIGHT,
      beamMat: zodBeamMat, beamNight: 0.22,
      glowMat: zodGlowMat, glowNight: 0.86,
      poolMat: zodPoolMat, poolNight: 0.42,
      centerPoolMat: zodCenterPoolMat, centerPoolNight: 0.30,
      ringMat: zodRingMat, ringNight: 0.82,
      haloMat: zodHaloMat, haloNight: 0.24,
      counts: { fixtures: N * 2 + 8, beams: beamCount, beamQuads: beamPos.length / 12, pools: N, centerLights: 8, lights: 3 }
    };
  })();
  nightLand.zodiac = nlZodiac;

  /* ══════════ v3.14.5 — 광장 공동 발원 원판 야간 무드등 (제1대웅전 앞마당 한가운데) ══════════
     · 연꽃 만다라 원판 문양 자체(emissiveMap)가 밤에 은은한 금빛으로 살아나고
     · 둘레 지중 무드등 12기 렌즈 · 작은 빛망울 · 은은한 상향 빛 · 바닥 빛 웅덩이 · 얇은 금빛 빛 고리가 켜진다
     · 실제 라이트는 원판 상공 보조 PointLight 1기만 추가해 모바일 성능 부담을 최소화한다. */
  const nlVow = (() => {
    const V = VOW_SPOT;
    const mood = vowGroup.userData.mood;
    if (!mood) return null;
    const g = new THREE.Group();
    g.name = 'vowNightMood';
    g.position.set(V.x, 0, V.z);
    nightFixtures.add(g);

    // 1) 재질 야간 발광 등록 — 연꽃 문양(emissiveMap) · 금동 테두리 · 화강암 띠 · 무드등 렌즈(발광)
    regNightMat(mood.discMat, { kind: 'vowMandala', nightI: 1.02, nightCol: new THREE.Color(0xffd590) });
    regNightMat(mood.goldMat, { kind: 'vowGold', nightI: 0.60, nightCol: new THREE.Color(0xffc66a) });
    regNightMat(mood.bandMat, { kind: 'vowStone', nightI: 0.12, nightCol: new THREE.Color(0xffd2a0) });
    regNightMat(mood.lensMat, { kind: 'vowLens', mapEm: true, nightI: 1.25, nightCol: new THREE.Color(0xfff1cc) });

    // 공용 텍스처 — 부드러운 바닥 빛 웅덩이 · 테두리 둘레의 얇은 금빛 빛 고리
    const texVowPool = canvasTex(128, 128, (c) => {
      const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,0.92)');
      gr.addColorStop(0.30, 'rgba(255,238,200,0.60)');
      gr.addColorStop(0.62, 'rgba(255,214,150,0.22)');
      gr.addColorStop(0.86, 'rgba(255,200,130,0.06)');
      gr.addColorStop(1, 'rgba(255,196,120,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    });
    const texVowRing = canvasTex(256, 256, (c) => {
      const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.74, 'rgba(255,255,255,0)');
      gr.addColorStop(0.81, 'rgba(255,232,184,0.22)');
      gr.addColorStop(0.845, 'rgba(255,244,214,0.92)');
      gr.addColorStop(0.88, 'rgba(255,214,150,0.26)');
      gr.addColorStop(0.96, 'rgba(255,210,140,0)');
      gr.addColorStop(1, 'rgba(255,210,140,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    });

    const poolMat = new THREE.MeshBasicMaterial({ map: texVowPool, color: 0xffc478, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const lampPoolMat = new THREE.MeshBasicMaterial({ map: texVowPool, color: 0xffd08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const ringMat = new THREE.MeshBasicMaterial({ map: texVowRing, color: 0xffe2ac, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const glowMat = new THREE.PointsMaterial({ map: texGlow, color: 0xffe0a8, size: 0.66, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const beamMat = new THREE.MeshBasicMaterial({ map: texNLBeam, color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });

    // 2) 바닥 빛 웅덩이(원판 전체를 감싸는 은은한 금빛) · 얇은 빛 고리(테두리 바깥)
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 7.8), poolMat);
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.018; pool.renderOrder = 1; g.add(pool);
    const ringPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), ringMat);
    ringPlane.rotation.x = -Math.PI / 2; ringPlane.position.y = 0.021; ringPlane.renderOrder = 2; g.add(ringPlane);

    const _pm = new THREE.Matrix4(), _pp = new THREE.Vector3(), _pq = new THREE.Quaternion(), _ps = new THREE.Vector3(1, 1, 1);
    // 3) 지중 무드등마다 작은 빛 웅덩이 (인스턴스 1콜)
    {
      const lpGeo = new THREE.PlaneGeometry(1.25, 1.25); lpGeo.rotateX(-Math.PI / 2);
      const lpI = new THREE.InstancedMesh(lpGeo, lampPoolMat, mood.N_LAMP);
      mood.lampPos.forEach(([lx, lz], i) => { _pp.set(lx, 0.0165, lz); _pm.compose(_pp, _pq, _ps); lpI.setMatrixAt(i, _pm); });
      lpI.instanceMatrix.needsUpdate = true; lpI.frustumCulled = false; lpI.renderOrder = 2; g.add(lpI);
    }
    // 4) 빛망울 — 무드등 12기 렌즈 위 (Points 1콜) + 은은한 상향 빛 원뿔 (인스턴스 1콜)
    {
      const gp = new Float32Array(mood.N_LAMP * 3);
      mood.lampPos.forEach(([lx, lz], i) => { gp[i * 3] = lx; gp[i * 3 + 1] = 0.085; gp[i * 3 + 2] = lz; });
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(gp, 3));
      const pts = new THREE.Points(pg, glowMat); pts.frustumCulled = false; pts.renderOrder = 3; g.add(pts);
      const beamGeo = new THREE.ConeGeometry(0.34, 1.0, 14, 1, true); beamGeo.translate(0, 0.5, 0);
      const beamI = new THREE.InstancedMesh(beamGeo, beamMat, mood.N_LAMP);
      mood.lampPos.forEach(([lx, lz], i) => { _pp.set(lx, 0.055, lz); _pm.compose(_pp, _pq, _ps); beamI.setMatrixAt(i, _pm); });
      beamI.instanceMatrix.needsUpdate = true; beamI.frustumCulled = false; beamI.renderOrder = 1; g.add(beamI);
    }
    // 5) 보조 라이트 1기 — 원판 상공에서 마당 한가운데를 은은한 금빛으로
    addNLLight(new THREE.PointLight(0xffd49a, 0, 11, 1.8).translateX(V.x).translateY(1.9).translateZ(V.z), 5.5);

    return {
      beamMat, beamNight: 0.12,
      glowMat, glowNight: 0.86,
      poolMat, poolNight: 0.27,
      lampPoolMat, lampPoolNight: 0.42,
      ringMat, ringNight: 0.64,
      counts: { fixtures: mood.N_LAMP, lamps: mood.N_LAMP, beams: mood.N_LAMP, rings: 3, lights: 1 }
    };
  })();
  nightLand.vow = nlVow;
  function vowNightSnap() {
    const v = nightLand.vow, m = vowGroup.userData.mood;
    if (!v || !m) return null;
    return {
      ...v.counts,
      discEmI: Number(m.discMat.emissiveIntensity.toFixed(3)), discEmColor: '#' + m.discMat.emissive.getHexString(),
      discHasEmMap: !!m.discMat.emissiveMap,
      goldEmI: Number(m.goldMat.emissiveIntensity.toFixed(3)), goldEmColor: '#' + m.goldMat.emissive.getHexString(),
      lensEmI: Number(m.lensMat.emissiveIntensity.toFixed(3)), lensEmColor: '#' + m.lensMat.emissive.getHexString(),
      beamOpacity: Number(v.beamMat.opacity.toFixed(3)), glowOpacity: Number(v.glowMat.opacity.toFixed(3)),
      poolOpacity: Number(v.poolMat.opacity.toFixed(3)), lampPoolOpacity: Number(v.lampPoolMat.opacity.toFixed(3)),
      ringOpacity: Number(v.ringMat.opacity.toFixed(3))
    };
  }

  /* ══════════ v3.14.5 — 제3대웅전 오름길 돌계단 야간 스텝등 · 은은한 금빛 발광 라인 ══════════
     · 33단 디딤판 코(nosing) 아래에서 은은한 금빛 빛이 흘러나오는 발광 띠(인스턴스 1콜 · additive)
     · 좌우 소맷돌 위 작은 스텝등 11기씩(22기) — 놋테·렌즈·발광체 인스턴스 · 빛망울(Points) · 디딤판 빛 웅덩이
     · 상단 돌 참에도 은은한 빛 웅덩이 1기 · 보조 PointLight 는 아래·중턱 2기만 추가 */
  const nlStairs = (() => {
    const S = HILL_STAIRS, T = S.tread, R = S.rise, zc = S.zc;
    const grp = root.getObjectByName('hill3Stairs');
    if (!grp || !grp.userData.mood) return null;
    const mood = grp.userData.mood;
    const g = new THREE.Group(); g.name = 'hill3StairsNight'; nightFixtures.add(g);
    const lineY = (x) => S.yFoot + ((x - S.x0) / T) * R;
    const slope = Math.atan2(R, T);

      // 1) 재질 야간 발광 — 에강암 디딤판·소맷돌·코(nosing)가 밤에 은은한 온백색으로 살아난다
    regNightMat(mood.stepMat, { kind: 'stairStone', nightI: 0.065, nightCol: new THREE.Color(0xffd9ac) });
    regNightMat(mood.cheekMat, { kind: 'stairStone', nightI: 0.06, nightCol: new THREE.Color(0xffd6a6) });
    regNightMat(mood.noseMat, { kind: 'stairNose', nightI: 0.15, nightCol: new THREE.Color(0xffe2b6) });
    regNightMat(mood.capMat, { kind: 'stairStone', nightI: 0.055, nightCol: new THREE.Color(0xffd2a0) });
    regNightMat(mood.landMat, { kind: 'stairStone', nightI: 0.065, nightCol: new THREE.Color(0xffd9ac) });
    regNightMat(mood.postMat, { kind: 'stairStone', nightI: 0.06, nightCol: new THREE.Color(0xffd6a6) });

    // 2) 공용 텍스처 — 코 밑에서 흘러내리는 빛(위 밝고 아래로 사라짐 · 좌우 끝 부드럽게) · 바닥 빛 웅덩이
    const texStLine = canvasTex(128, 32, (c, w, h) => {
      const img = c.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = y / (h - 1);                                   // 0 = 위(밝음) → 1 = 아래(사라짐)
        for (let x = 0; x < w; x++) {
          const u = x / (w - 1);
          const edge = Math.pow(Math.sin(Math.PI * u), 0.55);
          const a = edge * Math.pow(1 - v, 1.7) * (0.5 + 0.5 * Math.pow(1 - v, 0.5));
          const k = (y * w + x) * 4;
          img.data[k] = 255; img.data[k + 1] = 214; img.data[k + 2] = 150; img.data[k + 3] = Math.round(Math.min(1, a) * 255);
        }
      }
      c.putImageData(img, 0, 0);
    });
    // v3.14.7 — 가늘고 긴 금빛 발광 띠도 먼 거리에서 밉맵 평균으로 사라지지 않게 밉맵 없이 선형 필터로 샘플링
    texStLine.generateMipmaps = false; texStLine.minFilter = THREE.LinearFilter; texStLine.needsUpdate = true;
    const texStPool = canvasTex(128, 128, (c) => {
      const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,255,255,0.92)');
      gr.addColorStop(0.34, 'rgba(255,238,204,0.56)');
      gr.addColorStop(0.68, 'rgba(255,216,156,0.18)');
      gr.addColorStop(1, 'rgba(255,206,140,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    });
    const stLineMat = new THREE.MeshBasicMaterial({ map: texStLine, color: 0xffcb80, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    const stPoolMat = new THREE.MeshBasicMaterial({ map: texStPool, color: 0xffc478, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const stGlowMat = new THREE.PointsMaterial({ map: texGlow, color: 0xffdca4, size: 0.58, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const ST_LENS_DAY = new THREE.Color(0x8f8674), ST_LENS_NIGHT = new THREE.Color(0xfff0c8);
    const stLensMat = new THREE.MeshBasicMaterial({ color: ST_LENS_DAY.clone(), toneMapped: false });

    // 3) 33단 코 밑 금빛 발광 띠 (인스턴스 1콜 · 해탈문 쪽을 향한 평면)
    {
      const W = S.halfW * 2 + 0.10;
      const lg = new THREE.PlaneGeometry(1, 1); lg.rotateY(-Math.PI / 2);
      const lineI = new THREE.InstancedMesh(lg, stLineMat, S.n);
      const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
      for (let k = 0; k < S.n; k++) {
        const xf = S.x0 + k * T, y = hillStairStepY(k);
        _p.set(xf - 0.012, y - 0.095, zc); _s.set(1, 0.13, W - 0.22);
        _m.compose(_p, _q, _s); lineI.setMatrixAt(k, _m);
      }
      lineI.instanceMatrix.needsUpdate = true; lineI.frustumCulled = false; lineI.renderOrder = 2; g.add(lineI);
    }

    // 4) 좌우 소맷돌 스텝등 22기 (3단마다 하나 · 인스턴스) + 빛망울 · 디딤판 빛 웅덩이
    const FIX_K = [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31];
    const N_FIX = FIX_K.length * 2;
    const glowPos = [];
    {
      const housingG = new THREE.CylinderGeometry(0.115, 0.135, 0.035, 14); housingG.translate(0, 0.018, 0);
      const ringG = new THREE.TorusGeometry(0.088, 0.016, 6, 16); ringG.rotateX(Math.PI / 2); ringG.translate(0, 0.038, 0);
      const lensG = new THREE.CylinderGeometry(0.076, 0.076, 0.018, 14); lensG.translate(0, 0.048, 0);
      const poolG = new THREE.PlaneGeometry(1, 1); poolG.rotateX(-Math.PI / 2);
      const hI = new THREE.InstancedMesh(housingG, nlMetalMat, N_FIX);
      const rI = new THREE.InstancedMesh(ringG, nlBrassMat, N_FIX);
      const lI = new THREE.InstancedMesh(lensG, stLensMat, N_FIX);
      const pI = new THREE.InstancedMesh(poolG, stPoolMat, N_FIX + 1);
      const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
      const _q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, slope));
      const _q0 = new THREE.Quaternion();
      let fi = 0;
      FIX_K.forEach((k) => {
        const x = S.x0 + (k + 0.5) * T, capY = lineY(x) + 0.752, sy = hillStairStepY(k);
        [-1, 1].forEach((sd) => {
          _p.set(x, capY, zc + sd * (S.halfW + 0.20));
          _m.compose(_p, _q, _s); hI.setMatrixAt(fi, _m); rI.setMatrixAt(fi, _m); lI.setMatrixAt(fi, _m);
          glowPos.push(x - Math.sin(slope) * 0.10, capY + Math.cos(slope) * 0.10, zc + sd * (S.halfW + 0.20));
          // 디딤판 빛 웅덩이 (스텝등 바로 안쪽 계단 단)
          _p.set(x, sy + 0.013, zc + sd * (S.halfW - 0.82)); _s.set(0.27, 1, 1.7);
          _m.compose(_p, _q0, _s); pI.setMatrixAt(fi, _m);
          _s.set(1, 1, 1);
          fi++;
        });
      });
      // 상단 돌 참 빛 웅덩이 (마지막 인스턴스)
      _p.set((S.x1 + S.landingX1) / 2 + 0.1, S.yTop + 0.013, zc); _s.set(2.5, 1, 6.6);
      _m.compose(_p, _q0, _s); pI.setMatrixAt(N_FIX, _m);
      [hI, rI, lI, pI].forEach((inst) => { inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false; g.add(inst); });
      pI.renderOrder = 1;
    }
    // 5) 빛망울 22기 (Points 1콜)
    {
      const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(glowPos), 3));
      const pts = new THREE.Points(pg, stGlowMat); pts.frustumCulled = false; pts.renderOrder = 3; g.add(pts);
    }
    // 6) 보조 PointLight 2기 — 계단 아래·중턱을 은은한 금빛으로 (모바일 성능 자장)
    addNLLight(new THREE.PointLight(0xffd096, 0, 11.5, 1.95).translateX(67.3).translateY(5.85).translateZ(zc), 3.2);
    addNLLight(new THREE.PointLight(0xffd096, 0, 11.5, 1.95).translateX(71.3).translateY(8.85).translateZ(zc), 3.6);

    return {
      lineMat: stLineMat, lineNight: 0.44,
      poolMat: stPoolMat, poolNight: 0.24,
      glowMat: stGlowMat, glowNight: 0.78,
      lensMat: stLensMat, lensDay: ST_LENS_DAY, lensNight: ST_LENS_NIGHT,
      counts: { steps: S.n, lines: S.n, fixtures: N_FIX, fixturesPerSide: FIX_K.length, pools: N_FIX + 1, lights: 2 }
    };
  })();
  nightLand.stairs = nlStairs;
  function stairsNightSnap() {
    const s = nightLand.stairs;
    if (!s) return null;
    return { ...s.counts, lineOpacity: Number(s.lineMat.opacity.toFixed(3)), poolOpacity: Number(s.poolMat.opacity.toFixed(3)), glowOpacity: Number(s.glowMat.opacity.toFixed(3)), lensColor: '#' + s.lensMat.color.getHexString() };
  }

  /* ══════════════════════════════════════════════════════════════════════
     v3.15.0 — 뒷산 다보산 : 다보산 길 산문 · 연등 오솔길 · 중간 폭포 · 다보탑 광장 · 마애여래불
     · 야간 조명은 전부 emissive 틴트 + 반투명 빛 콘 + 빛망울(스프라이트·Points)뿐 — 새 PointLight 0개.
     · 구조물·계단·울타리·기둥·연등은 InstancedMesh 로 모아 그린다. */
  const dabRig = {
    group: new THREE.Group(), stairTop: [], lanternDay: null, lanternGlow: null, lanternHalo: null,
    stepPool: null, beamMat: null, pools: null, padLens: null, uplightCone: null,
    granite: null, graniteD: null, stairM: null, stairTopM: null, plazaM: null, wallM: null,
    gold: null, mauve: null,
    orbGlow: null, orbRings: [], orbT: 99,
    spiral: [], lotusFl: [], spiralMat: [],
    lapRing: [], lapT: 99, lapLap: 0,
    haloMat: null, haloGlow: null, haloRingMat: null, haloRing: null, maaePhotoMat: null, maaeInfo: null, maaeBackMat: null, maaeGlow: 0, maaeT: 99, maaeHot: 0,
    flameMats: [], smoke: null, smokeMat: null, wfMats: [], wfDrops: null, wfFoam: null, wfRing: null,
    ribbons: [], ribbonHits: [],
    tapOn: false, tapBoost: 0,
    lightsN: 0
  };
  dabRig.group.name = 'dabosan';
  root.add(dabRig.group);
  {
    const G = dabRig.group, D = DABO, MAAE = D.maae;
    const T0 = D.y + MAAE.rise;                    // 마애불 제단 단 높이 (11.06)
    const H = D.y;

    /* ── 공용 텍스처 ── */
    const texMtn = canvasTex(256, 256, (g) => {
      g.fillStyle = '#6f8a5f'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 70; i++) {
        const x = Math.random() * 256, y = Math.random() * 256, r = 14 + Math.random() * 34;
        const rock = Math.random() < 0.34;
        g.fillStyle = rock ? `rgba(139,134,118,${0.18 + Math.random() * 0.22})` : (Math.random() < 0.5 ? `rgba(88,118,74,${0.2 + Math.random() * 0.2})` : `rgba(126,150,98,${0.16 + Math.random() * 0.2})`);
        g.beginPath(); g.ellipse(x, y, r, r * (0.45 + Math.random() * 0.5), Math.random() * 3, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 500; i++) {
        g.strokeStyle = Math.random() < 0.5 ? 'rgba(60,92,56,0.45)' : 'rgba(150,170,120,0.35)';
        g.lineWidth = 1.3; const x = Math.random() * 256, y = Math.random() * 256;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() * 4 - 2), y - 3 - Math.random() * 4); g.stroke();
      }
    });
    texMtn.wrapS = texMtn.wrapT = THREE.RepeatWrapping; texMtn.repeat.set(1, 1); texMtn.needsUpdate = true;

    const texPlaza = canvasTex(512, 512, (g, w, h) => {
      // 원형 광장 바닥 — 가운데서 바깥으로 돌리는 부채꼴 화강암 석판 + 동심원 띠
      g.fillStyle = '#b3ab98'; g.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      const rings = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
      for (let k = 1; k < rings.length; k++) {
        const r0 = rings[k - 1] * 250, r1 = rings[k] * 250;
        const n = 6 + k * 5;
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2 + (k % 2) * 0.12, a1 = ((i + 1) / n) * Math.PI * 2 + (k % 2) * 0.12;
          const v = 166 + Math.floor(Math.random() * 22);
          g.fillStyle = `rgb(${v + 8},${v + 2},${v - 12})`;
          g.beginPath(); g.arc(cx, cy, r1 - 1.5, a0 + 0.008, a1 - 0.008); g.arc(cx, cy, r0 + 1.5, a1 - 0.008, a0 + 0.008, true); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(96,88,72,0.55)'; g.lineWidth = 2.5; g.stroke();
          for (let q = 0; q < 7; q++) {
            g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(70,62,48,0.08)';
            const rr = r0 + 6 + Math.random() * (r1 - r0 - 12), aa = a0 + 0.03 + Math.random() * (a1 - a0 - 0.06);
            g.fillRect(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, 3 + Math.random() * 6, 2);
          }
        }
      }
      g.fillStyle = 'rgba(120,110,92,0.55)'; g.beginPath(); g.arc(cx, cy, 30, 0, Math.PI * 2); g.fill();
    });

    const texDaboBeam = canvasTex(64, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = 1 - y / (h - 1);                       // 0 = 아래(밝음) → 1 = 위(사라짐)
        const fade = Math.pow(1 - v, 1.25) * (0.35 + 0.65 * Math.min(1, v * 5 + 0.2));
        for (let x = 0; x < w; x++) {
          const u = Math.abs((x / (w - 1)) * 2 - 1);
          const a = Math.max(0, 1 - u) * fade;
          const k = (y * w + x) * 4;
          img.data[k] = 255; img.data[k + 1] = 214; img.data[k + 2] = 150; img.data[k + 3] = Math.round(Math.min(1, a * 1.3) * 255);
        }
      }
      g.putImageData(img, 0, 0);
    });

    const texDaboPool = canvasTex(128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,236,190,0.95)'); gr.addColorStop(0.4, 'rgba(255,208,140,0.5)'); gr.addColorStop(1, 'rgba(255,190,110,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });

    const texLotusFl = canvasTex(128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = 64, cy = 70;
      for (let ring = 0; ring < 2; ring++) {
        const n = ring ? 8 : 6, len = ring ? 30 : 44;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + ring * 0.4;
          g.save(); g.translate(cx, cy); g.rotate(a);
          const gr = g.createLinearGradient(0, 0, 0, -len);
          gr.addColorStop(0, 'rgba(255,196,110,0.25)'); gr.addColorStop(0.55, 'rgba(255,224,150,0.85)'); gr.addColorStop(1, 'rgba(255,246,210,0.95)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
          g.quadraticCurveTo(len * 0.42, -len * 0.55, 0, -len);
          g.quadraticCurveTo(-len * 0.42, -len * 0.55, 0, 0); g.fill();
          g.strokeStyle = 'rgba(255,240,190,0.9)'; g.lineWidth = 1.4; g.stroke();
          g.restore();
        }
      }
      const cg = g.createRadialGradient(cx, cy, 0, cx, cy, 12);
      cg.addColorStop(0, 'rgba(255,250,220,1)'); cg.addColorStop(1, 'rgba(255,200,100,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill();
    });

    const texHaloDabo = canvasTex(512, 512, (g, w, h) => {
      const cx = 256, cy = 256;
      g.clearRect(0, 0, w, h);
      const bg = g.createRadialGradient(cx, cy, 10, cx, cy, 250);
      bg.addColorStop(0, 'rgba(240,232,210,0.94)'); bg.addColorStop(0.45, 'rgba(220,206,176,0.60)'); bg.addColorStop(0.85, 'rgba(186,170,140,0.34)'); bg.addColorStop(1, 'rgba(130,116,92,0.22)');
      g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, 250, 0, Math.PI * 2); g.fill();
      // 광선 24가닥
      g.save(); g.translate(cx, cy);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, r0 = 150, r1 = i % 2 ? 238 : 246, wd = i % 2 ? 0.035 : 0.05;
        g.fillStyle = i % 2 ? 'rgba(236,228,208,0.45)' : 'rgba(248,242,226,0.62)';
        g.beginPath(); g.moveTo(Math.cos(a - wd) * r0, Math.sin(a - wd) * r0);
        g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + wd) * r0, Math.sin(a + wd) * r0); g.closePath(); g.fill();
      }
      // 연꽃잎 두 겹 문양
      for (let ring = 0; ring < 2; ring++) {
        const n = ring ? 16 : 12, rr = ring ? 120 : 172, pl = ring ? 22 : 34;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + ring * 0.26;
          g.save(); g.rotate(a); g.translate(rr, 0);
          g.fillStyle = ring ? 'rgba(212,200,172,0.34)' : 'rgba(232,222,198,0.46)';
          g.strokeStyle = 'rgba(120,70,20,0.55)'; g.lineWidth = 3;
          g.beginPath(); g.ellipse(0, 0, pl * 0.45, pl, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          g.restore();
        }
      }
      // 원 테두리
      g.lineWidth = 12; g.strokeStyle = 'rgba(206,192,160,0.85)'; g.beginPath(); g.arc(cx, cy, 236, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 5; g.strokeStyle = 'rgba(90,52,16,0.6)'; g.beginPath(); g.arc(cx, cy, 222, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 4; g.strokeStyle = 'rgba(90,52,16,0.5)'; g.beginPath(); g.arc(cx, cy, 140, 0, Math.PI * 2); g.stroke();
      g.restore();
    });
    texHaloDabo.needsUpdate = true;

    const texWaterfall = canvasTex(64, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      // 물줄기 — 세로로 흐르는 밝은 물결 가닥
      for (let i = 0; i < 26; i++) {
        const x = Math.random() * w, wd = 1 + Math.random() * 3.4, y0 = Math.random() * h, len = 60 + Math.random() * 160;
        const gr = g.createLinearGradient(0, y0, 0, y0 + len);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.25, `rgba(226,246,255,${0.35 + Math.random() * 0.45})`); gr.addColorStop(0.8, 'rgba(255,255,255,0.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x, y0, wd, len);
        if (y0 + len > h) { g.fillRect(x, y0 - h, wd, len); }
      }
      g.fillStyle = 'rgba(200,232,255,0.22)'; g.fillRect(0, 0, w, h);
    });
    texWaterfall.wrapS = texWaterfall.wrapT = THREE.RepeatWrapping; texWaterfall.repeat.set(1.4, 1.6); texWaterfall.needsUpdate = true;

    const texDaboFoam = canvasTex(128, 128, (g) => {
      g.clearRect(0, 0, 128, 128);
      for (let i = 0; i < 46; i++) {
        const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 26;
        g.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.5})`;
        g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.6 + Math.random() * 3.4, 0, Math.PI * 2); g.fill();
      }
    });

    const texPlaqueDabo = canvasTex(768, 256, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#ffe9a6'); bg.addColorStop(0.5, '#f0c264'); bg.addColorStop(1, '#c8922f');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.lineWidth = 14; g.strokeStyle = '#6e4210'; g.strokeRect(7, 7, w - 14, h - 14);
      g.lineWidth = 4; g.strokeStyle = 'rgba(110,70,20,0.6)'; g.strokeRect(28, 28, w - 56, h - 56);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.font = '900 132px "TempleSerif", "Noto Serif KR", serif';
      g.lineWidth = 12; g.strokeStyle = 'rgba(255,248,224,0.85)'; g.strokeText('다보산 길', w / 2, 108);
      g.fillStyle = '#221102'; g.fillText('다보산 길', w / 2, 108);
      g.font = '800 46px "TempleSerif", "Noto Serif KR", serif';
      g.lineWidth = 5; g.strokeStyle = 'rgba(255,248,224,0.8)'; g.strokeText('Dabotsan Trail', w / 2, 206);
      g.fillStyle = '#3a2208'; g.fillText('Dabotsan Trail', w / 2, 206);
    });

    /* ── 재질 (모두 이 구역 전용 — 기존 공용 재질은 건드리지 않는다) ── */
    const mStone = new THREE.MeshStandardMaterial({ map: texStone, color: 0xd8d0bc, roughness: 0.94 });
    const mStoneD = new THREE.MeshStandardMaterial({ map: texStone, color: 0xa39b88, roughness: 0.96 });
    /* ── v3.15.1 화강암 텍스처 — 갓바위 석조여래좌상 · 바위 군락 · 통합 광장 판석 ── */
    const texDaboGranite = canvasTex(256, 256, (g) => {
      g.fillStyle = '#c9c2b2'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i++) {                       // 은은한 큰 얼룩
        const x = Math.random() * 256, y = Math.random() * 256, r = 18 + Math.random() * 40;
        g.fillStyle = Math.random() < 0.5 ? `rgba(120,112,98,${0.05 + Math.random() * 0.07})` : `rgba(236,230,214,${0.05 + Math.random() * 0.08})`;
        g.beginPath(); g.ellipse(x, y, r, r * (0.5 + Math.random() * 0.5), Math.random() * 3, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 2600; i++) {                     // 화강암 반점 (장석 · 흑운모)
        const x = Math.random() * 256, y = Math.random() * 256, r = 0.6 + Math.random() * 1.1;
        const d = Math.random();
        g.fillStyle = d < 0.42 ? `rgba(84,78,68,${0.22 + Math.random() * 0.26})` : (d < 0.8 ? `rgba(244,239,226,${0.25 + Math.random() * 0.3})` : 'rgba(160,146,128,0.25)');
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }, 1, 1);
    texDaboGranite.wrapS = texDaboGranite.wrapT = THREE.RepeatWrapping;

    const texDaboBoulder = canvasTex(512, 512, (g) => {
      g.fillStyle = '#c9c2b2'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 110; i++) {
        const x = Math.random() * 512, y = Math.random() * 512, r = 24 + Math.random() * 70;
        const dark = Math.random() < 0.5;
        g.fillStyle = dark ? `rgba(112,104,90,${0.04 + Math.random() * 0.06})` : `rgba(240,234,218,${0.04 + Math.random() * 0.07})`;
        g.beginPath(); g.ellipse(x, y, r, r * (0.45 + Math.random() * 0.5), Math.random() * 3, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 7000; i++) {
        const x = Math.random() * 512, y = Math.random() * 512, r = 0.5 + Math.random() * 0.9;
        const d = Math.random();
        g.fillStyle = d < 0.42 ? `rgba(84,78,68,${0.12 + Math.random() * 0.16})` : (d < 0.82 ? `rgba(246,242,230,${0.14 + Math.random() * 0.2})` : 'rgba(150,138,120,0.16)');
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      // 풍화된 잔금 — 짧게 흩어진 가는 선 (한 방향으로 흐르지 않는다)
      g.strokeStyle = 'rgba(84,76,64,0.28)'; g.lineWidth = 1.6;
      for (let i = 0; i < 22; i++) {
        let x = Math.random() * 512, y = Math.random() * 512; const a = Math.random() * Math.PI * 2;
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 3; k++) { x += Math.cos(a + (Math.random() - 0.5) * 1.2) * 26; y += Math.sin(a + (Math.random() - 0.5) * 1.2) * 26; g.lineTo(x, y); }
        g.stroke();
      }
    }, 1, 1);
    texDaboBoulder.wrapS = texDaboBoulder.wrapT = THREE.RepeatWrapping;

    const texDaboDeck = canvasTex(512, 512, (g, w, h) => {
      // 통합 광장 바닥 — 엇갈리며 깔린 밝은 화강암 판석 (타일 이음매가 이어져 한 덩어리로 보인다)
      g.fillStyle = '#9c9483'; g.fillRect(0, 0, w, h);
      const rows = 6, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        let x = -Math.random() * 70;
        while (x < w) {
          const bw = 70 + Math.random() * 70;
          const v = 182 + Math.floor(Math.random() * 20);
          g.fillStyle = `rgb(${v + 6},${v + 2},${v - 10})`;
          g.fillRect(x + 1.6, r * rh + 1.6, bw - 3.2, rh - 3.2);
          for (let q = 0; q < 8; q++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(90,82,68,0.07)'; g.fillRect(x + 4 + Math.random() * (bw - 14), r * rh + 4 + Math.random() * (rh - 12), 4 + Math.random() * 12, 2); }
          for (let q = 0; q < 26; q++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(70,64,54,0.16)' : 'rgba(250,246,236,0.22)'; g.beginPath(); g.arc(x + 4 + Math.random() * (bw - 8), r * rh + 4 + Math.random() * (rh - 8), 0.7 + Math.random() * 0.9, 0, Math.PI * 2); g.fill(); }
          g.strokeStyle = 'rgba(104,96,80,0.7)'; g.lineWidth = 2.8; g.strokeRect(x + 1.4, r * rh + 1.4, bw - 2.8, rh - 2.8);
          x += bw;
        }
      }
    }, 1, 1);
    texDaboDeck.wrapS = texDaboDeck.wrapT = THREE.RepeatWrapping; texDaboDeck.anisotropy = 4;

    const mGranite = new THREE.MeshStandardMaterial({ map: texDaboGranite, color: 0xd6cfbf, roughness: 0.9, metalness: 0.02 });
    const mGraniteD = new THREE.MeshStandardMaterial({ map: texDaboGranite, color: 0xa79e8a, roughness: 0.92, metalness: 0.02 });
    const mGold = new THREE.MeshStandardMaterial({ color: 0xf2c35c, metalness: 0.68, roughness: 0.3, emissive: 0x8a5a12, emissiveIntensity: 0.5, envMapIntensity: 0.9 });
    const mRock = new THREE.MeshStandardMaterial({ map: texRock, color: 0xd9d2c2, roughness: 0.96, flatShading: true });
    const mRockDark = new THREE.MeshStandardMaterial({ map: texRock, color: 0x7d7566, roughness: 0.98, flatShading: true });
    const mMoss = new THREE.MeshStandardMaterial({ map: texRock, color: 0x7f9268, roughness: 0.97, flatShading: true });
    const mWoodPost = new THREE.MeshStandardMaterial({ color: 0x4a2e1a, roughness: 0.85 });
    // v3.15.2 — 석굴 마애여래좌상 화강암 암벽 셸 (대표님 누끼 사진 바위 색감에 맞춘 화강암 결)
    const mBoulder = new THREE.MeshStandardMaterial({ map: texDaboBoulder, color: 0xbdb6a5, roughness: 0.95 });
    const mBoulderB = new THREE.MeshStandardMaterial({ map: texDaboBoulder, color: 0xaea795, roughness: 0.96 });
    const mBoulderMoss = new THREE.MeshStandardMaterial({ map: texDaboBoulder, color: 0x9ba48c, roughness: 0.96 });
    const mBronze = new THREE.MeshStandardMaterial({ color: 0x8f6b2e, metalness: 0.72, roughness: 0.4, emissive: 0x2a1a06, emissiveIntensity: 0.3 });
    const mCandle = new THREE.MeshStandardMaterial({ color: 0xf3ead6, roughness: 0.7, emissive: 0xffd9a0, emissiveIntensity: 0.12 });
    dabRig.granite = mGranite; dabRig.graniteD = mGraniteD; dabRig.stairM = mStone; dabRig.stoneD = mStoneD; dabRig.gold = mGold;

    /* ══════════ 1) 산 지형 — 다보탑 광장을 중심으로 솟은 뒷산 (오솔길 테라스로 깎아 이어 붙인다) ══════════ */
    {
      const NA = 150, NR = 36;
      const pos = [D.x, H - 0.5, D.z];
      const uv = [D.x / 8, D.z / 8];
      const idx = [];
      const ringR = (th, q) => {
        const Rf = D.hillR * (1 + 0.05 * Math.sin(th * 5 + 0.7) + 0.03 * Math.sin(th * 9 + 2.1));
        return q * Rf;
      };
      for (let k = 1; k <= NR; k++) {
        const q = Math.pow(k / NR, 1.0);
        for (let i = 0; i < NA; i++) {
          const th = (i / NA) * Math.PI * 2;
          const r = ringR(th, q);
          const x = D.x + Math.cos(th) * r, z = D.z + Math.sin(th) * r;
          const y = daboMeshHeight(x, z);
          pos.push(x, y, z); uv.push(x / 8, z / 8);
        }
      }
      for (let i = 0; i < NA; i++) idx.push(0, 1 + ((i + 1) % NA), 1 + i);
      for (let k = 1; k < NR; k++) {
        const base = 1 + (k - 1) * NA, next = base + NA;
        for (let i = 0; i < NA; i++) {
          const a = base + i, b = base + ((i + 1) % NA), c = next + i, dd = next + ((i + 1) % NA);
          idx.push(a, c, b, b, c, dd);
        }
      }
      const gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      gg.setIndex(idx); gg.computeVertexNormals();
      const mtnMat = new THREE.MeshStandardMaterial({ map: texMtn, roughness: 0.98, color: 0xdfe4d6 });
      const mtn = new THREE.Mesh(gg, mtnMat);
      mtn.name = 'daboMountain'; mtn.receiveShadow = true; mtn.frustumCulled = false;
      G.add(mtn);
      regNightMat(mtnMat, { kind: 'daboMountain', nightI: 0.10, nightCol: new THREE.Color(0x5a6b8a) });
    }

    /* ══════════ 2) 다보산 길 산문 (일주문 형식 기와 산문 · 현판 「다보산 길 / Dabotsan Trail」) ══════════ */
    {
      const GT = D.gate, gx = GT.x, gz = GT.z;
      const gate = new THREE.Group(); gate.name = 'daboGate'; gate.position.set(gx, 0, gz); G.add(gate);
      // 기둥 2기 + 주춧돌
      [-1, 1].forEach((sd) => {
        const px = sd * GT.half;
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.92), mStoneD); base.position.set(px, 0.21, 0); base.castShadow = true; gate.add(base);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 4.35, 12), M.woodRed); post.position.set(px, 2.55, 0); post.castShadow = true; gate.add(post);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), M.dancheong); cap.position.set(px, 4.74, 0); gate.add(cap);
      });
      // 창방(아래 들보) · 상량(위 들보) · 단청
      const beam1 = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.36, 0.3), M.dancheong); beam1.position.set(0, 3.86, 0); gate.add(beam1);
      const beam2 = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.28, 0.28), M.woodRedDark); beam2.position.set(0, 4.9, 0); gate.add(beam2);
      [-1, 1].forEach((sd) => {   // 소로(받침 나무)
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.62), M.dancheong); br.position.set(sd * 1.75, 4.42, 0); gate.add(br);
        const br2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.62), M.dancheong); br2.position.set(sd * 3.05, 4.42, 0); gate.add(br2);
      });
      // 기와지붕 — 용마루 + 앞뒤 기와 경사면 + 처마 서까래 띠
      const eave = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.18, 2.5), M.roofRidge); eave.position.set(0, 5.18, 0); eave.castShadow = true; gate.add(eave);
      [-1, 1].forEach((sd) => {
        const slope = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.16, 1.62), M.roof);
        slope.position.set(0, 5.62, sd * 0.66); slope.rotation.x = sd * 0.52; slope.castShadow = true; gate.add(slope);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(8.52, 0.14, 0.16), M.eaveTrim); trim.position.set(0, 5.18 + 0.06, sd * 1.28); gate.add(trim);
      });
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(8.62, 0.24, 0.3), M.roofRidge); ridge.position.set(0, 6.06, 0); gate.add(ridge);
      [-1, 1].forEach((sd) => {
        const end = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.5), M.roofRidge); end.position.set(sd * 4.28, 6.2, 0); gate.add(end);
        const gable = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 2.0), M.plaster); gable.position.set(sd * 3.6, 5.62, 0); gate.add(gable);
      });
      // 현판 「다보산 길 · Dabotsan Trail」 — 남쪽(참배객이 오는 쪽)을 향한다
      const plqMat = new THREE.MeshStandardMaterial({ map: texPlaqueDabo, roughness: 0.45, metalness: 0.35, emissive: 0xffe2a8, emissiveMap: texPlaqueDabo, emissiveIntensity: 0.10 });
      const plq = new THREE.Mesh(new THREE.BoxGeometry(3.05, 1.0, 0.12), plqMat);
      plq.position.set(0, 4.36, 0.34); gate.add(plq);
      const plqBack = new THREE.Mesh(new THREE.BoxGeometry(3.25, 1.14, 0.08), M.woodRedDark); plqBack.position.set(0, 4.36, 0.27); gate.add(plqBack);
      regNightMat(plqMat, { kind: 'daboPlaque', nightI: 0.62, nightCol: new THREE.Color(0xffe6b8) });
      // 처마 연등 2기 (작은 청사초롱)
      [-1, 1].forEach((sd) => {
        const lg = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffb866, roughness: 0.6, emissive: 0xff9a3c, emissiveIntensity: 0.35 }));
        lg.scale.set(1, 1.25, 1); lg.position.set(sd * 2.7, 4.86, 0.98); gate.add(lg);
        regNightMat(lg.material, { kind: 'daboGateLantern', nightI: 1.0, nightCol: new THREE.Color(0xffc470) });
      });

      // 양옆 석등 2기 (기존 석등 양식 · stoneLampMat 발광 창)
      GT.lanterns.forEach(([lx, lz]) => {
        const sl = new THREE.Group(); sl.position.set(lx, 0, lz); G.add(sl);
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.86), mStoneD); b1.position.y = 0.11; sl.add(b1);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.62), mStone); b2.position.y = 0.32; sl.add(b2);
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.25, 8), mStone); pil.position.y = 1.03; sl.add(pil);
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), mStoneD); tray.position.y = 1.72; sl.add(tray);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 0.4), stoneLampMat); bulb.position.y = 2.0; sl.add(bulb);
        [-1, 1].forEach((s2) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), mStoneD); p.position.set(s2 * 0.22, 2.0, 0.22); sl.add(p); const p2 = p.clone(); p2.position.z = -0.22; sl.add(p2); });
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.42, 4), mStoneD); roof.position.y = 2.44; roof.rotation.y = Math.PI / 4; sl.add(roof);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mStoneD); top.position.y = 2.72; sl.add(top);
        sl.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      });
    }

    /* ══════════ 3) 연등 오솔길 — 44단 돌계단(3개 층층 돌계단 + 계단참) · 양옆 나무 기둥 · 줄 연등 ══════════ */
    {
      const stepItems = [], curbItems = [], lantItems = [], glowItems = [], poolItems = [];
      const cols = [0xffd05a, 0xff94b0, 0xfff0d6, 0xffc04a, 0xff8a6a, 0xffe08a];
      const stringPts = [];
      const postParams = [];   // 각 기둥: {x,z,y}
      const RISE_TXT = 0.42;   // 디딤판 두께(눈대)
      for (let li = 0; li < DABO_TRAIL.length; li++) {
        const L = DABO_TRAIL[li];
        const x0 = L[1], z0 = L[2], x1 = L[3], z1 = L[4], y0 = L[5], y1 = L[6], hw = L[7];
        const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
        const ux = dx / len, uz = dz / len;
        const ry = Math.atan2(-uz, ux);
        const px = -uz, pz = ux;                       // 진행 방향의 왼쪽 법선
        if (L[0] === 's') {
          const n = Math.round((y1 - y0) / 0.24);
          const tread = len / n, rise = (y1 - y0) / n;
          for (let k = 0; k < n; k++) {
            const tc = (k + 0.5) * tread;
            const cx = x0 + ux * tc, cz = z0 + uz * tc;
            const top = y0 + (k + 1) * rise;
            const bottom = Math.min(y0 - 0.7, top - 1.2);
            const hgt = top - bottom;
            stepItems.push({ p: [cx, top - hgt / 2, cz], s: [tread + 0.05, hgt, hw * 2], r: [0, ry, 0] });
            // 소맷돌 (양옆 낮은 경계석 · 한 단씩)
            [-1, 1].forEach((sd) => {
              const ox = px * sd * (hw + 0.12), oz = pz * sd * (hw + 0.12);
              curbItems.push({ p: [cx + ox, top - 0.62, cz + oz], s: [tread + 0.04, 1.3, 0.26], r: [0, ry, 0] });
            });
            // 디딤판 빛 웅덩이 (밤에만 보이는 은은한 금빛)
            if (k % 2 === 0) poolItems.push({ p: [cx, top + 0.02, cz], s: [hw * 2.1, 1, tread * 4.2], r: [-Math.PI / 2, 0, ry] });
          }
        } else {
          // 계단참 · 입구 길: 판석 깔기 (얇은 석판 몇 장)
          const n = Math.max(1, Math.round(len / 1.1));
          for (let k = 0; k < n; k++) {
            const tc = (k + 0.5) * (len / n), cx = x0 + ux * tc, cz = z0 + uz * tc;
            stepItems.push({ p: [cx, y0 - 0.11, cz], s: [len / n + 0.02, 0.22, hw * 2], r: [0, ry, 0] });
          }
        }
        // 나무 기둥 + 기둥 사이 줄 연등 — 구간마다 양쪽에 1기씩 세우고 한 줄로 잇는다
        const spanN = Math.max(1, Math.round(len / 2.4));
        for (let k = 0; k <= spanN; k++) {
          const tc = (k / spanN) * len;
          const gx = x0 + ux * tc, gz = z0 + uz * tc, gy = y0 + (y1 - y0) * (tc / len);
          [-1, 1].forEach((sd) => {
            const ox = px * sd * (hw + 0.36), oz = pz * sd * (hw + 0.36);
            postParams.push({ sd, x: gx + ox, z: gz + oz, y: gy, topY: gy + 2.55, li, k, n: spanN });
          });
        }
      }
      // 기둥 (나무 원기둥 · 조금씩 기울여 오솔길 느낌)
      const postGeoCyl = new THREE.CylinderGeometry(0.055, 0.075, 3.3, 7); postGeoCyl.translate(0, 1.65, 0);
      {
        const inst = new THREE.InstancedMesh(postGeoCyl, mWoodPost, postParams.length);
        postParams.forEach((pp, i) => {
          _p3.set(pp.x, pp.y - 0.7, pp.z); _e.set((i % 3 - 1) * 0.035, i * 0.6, ((i * 7) % 3 - 1) * 0.04); _q.setFromEuler(_e); _s3.set(1, 1, 1);
          _m4.compose(_p3, _q, _s3); inst.setMatrixAt(i, _m4);
        });
        inst.instanceMatrix.needsUpdate = true; inst.castShadow = true; G.add(inst);
      }
      // 줄 (기둥 꼭대기 → 다음 기둥 꼭대기 · 처지는 사슬 곡선) — 같은 구간·같은 편끼리 잇는다
      {
        const pos = [];
        for (let i = 0; i < postParams.length; i++) {
          const a = postParams[i];
          if (a.k >= a.n) continue;
          for (let j = i + 1; j < postParams.length; j++) {
            const b = postParams[j];
            if (b.li === a.li && b.sd === a.sd && b.k === a.k + 1) {
              const SEG = 5;
              let prev = null;
              for (let s = 0; s <= SEG; s++) {
                const t = s / SEG;
                const sag = 0.42 * 4 * t * (1 - t);
                const pt = [a.x + (b.x - a.x) * t, a.topY + (b.topY - a.topY) * t - sag, a.z + (b.z - a.z) * t];
                if (prev) pos.push(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2]);
                prev = pt;
              }
              // 줄에 매달린 연등 4기 (줄 아랫면에 둥둥)
              const cnt = 4;
              for (let q = 0; q < cnt; q++) {
                const t = (q + 0.5) / cnt;
                const sag = 0.42 * 4 * t * (1 - t);
                const lx = a.x + (b.x - a.x) * t, lz = a.z + (b.z - a.z) * t;
                const ly = a.topY + (b.topY - a.topY) * t - sag - 0.24;
                lantItems.push({ p: [lx, ly, lz], s: [0.155, 0.195, 0.155], c: cols[(q + j + i) % cols.length] });
                glowItems.push([lx, ly, lz]);
              }
              break;
            }
          }
        }
        const lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x3a2a1a, transparent: true, opacity: 0.9 }));
        lines.frustumCulled = false; G.add(lines);
      }
      // 계단 (InstancedMesh · 화강암)
      {
        const inst = new THREE.InstancedMesh(UNIT_BOX, mStone, stepItems.length);
        stepItems.forEach((it, i) => {
          _p3.set(it.p[0], it.p[1], it.p[2]); _e.set(it.r[0], it.r[1], it.r[2]); _q.setFromEuler(_e); _s3.set(it.s[0], it.s[1], it.s[2]);
          _m4.compose(_p3, _q, _s3); inst.setMatrixAt(i, _m4);
          _col.setHSL(0.1, 0.08 + (i % 3) * 0.02, 0.72 + (i % 5) * 0.014); inst.setColorAt(i, _col);
        });
        inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        inst.castShadow = true; inst.receiveShadow = true; G.add(inst);
      }
      // 소맷돌
      {
        const inst = new THREE.InstancedMesh(UNIT_BOX, mStoneD, curbItems.length);
        curbItems.forEach((it, i) => {
          _p3.set(it.p[0], it.p[1], it.p[2]); _e.set(it.r[0], it.r[1], it.r[2]); _q.setFromEuler(_e); _s3.set(it.s[0], it.s[1], it.s[2]);
          _m4.compose(_p3, _q, _s3); inst.setMatrixAt(i, _m4);
        });
        inst.instanceMatrix.needsUpdate = true; inst.castShadow = true; inst.receiveShadow = true; G.add(inst);
      }
      // 연등 (낮 — 종이 등 색색의 주머니 / 밤 — emissive 발광)
      {
        const geo = new THREE.SphereGeometry(1, 12, 9);
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, emissive: 0xffb050, emissiveIntensity: 0.16 });
        const inst = new THREE.InstancedMesh(geo, mat, lantItems.length);
        lantItems.forEach((it, i) => {
          _p3.set(it.p[0], it.p[1], it.p[2]); _q.set(0, 0, 0, 1); _s3.set(it.s[0], it.s[1], it.s[2]);
          _m4.compose(_p3, _q, _s3); inst.setMatrixAt(i, _m4);
          _col.set(it.c); inst.setColorAt(i, _col);
        });
        inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        G.add(inst); dabRig.lanternDay = { inst, mat, count: lantItems.length };
        // 밤 — 부드러운 발광 후광(같은 자리 · 조금 크게 · additive) + 빛망울 Points
        const gmat = new THREE.MeshBasicMaterial({ color: 0xffc678, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
        const ginst = new THREE.InstancedMesh(geo, gmat, lantItems.length);
        lantItems.forEach((it, i) => {
          _p3.set(it.p[0], it.p[1], it.p[2]); _q.set(0, 0, 0, 1); _s3.set(it.s[0] * 1.75, it.s[1] * 1.75, it.s[2] * 1.75);
          _m4.compose(_p3, _q, _s3); ginst.setMatrixAt(i, _m4);
        });
        ginst.instanceMatrix.needsUpdate = true; ginst.frustumCulled = false; G.add(ginst);
        dabRig.lanternGlow = gmat;
        const pg = new THREE.BufferGeometry(); const pa = new Float32Array(glowItems.length * 3);
        glowItems.forEach((p, i) => { pa[i * 3] = p[0]; pa[i * 3 + 1] = p[1]; pa[i * 3 + 2] = p[2]; });
        pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
        const pm = new THREE.PointsMaterial({ map: texGlow, color: 0xffcf8a, size: 1.05, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
        const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; G.add(pts);
        dabRig.lanternHalo = pm;
      }
      // 디딤판 빛 웅덩이 (밤에만)
      {
        const geo = new THREE.PlaneGeometry(1, 1);
        const mat = new THREE.MeshBasicMaterial({ map: texDaboPool, color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
        const inst = new THREE.InstancedMesh(geo, mat, poolItems.length);
        poolItems.forEach((it, i) => {
          // PlaneGeometry 을 눕혀(rotation.x −π/2) 디딤판 위 은은한 둥근 빛 웅덩이
          _q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0, 'XYZ'));
          _p3.set(it.p[0], it.p[1], it.p[2]); _s3.set(it.s[0] * 1.15, it.s[0] * 1.15, 1);
          _m4.compose(_p3, _q, _s3); inst.setMatrixAt(i, _m4);
        });
        inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false; inst.renderOrder = 2; G.add(inst);
        dabRig.stepPool = mat; dabRig.poolCount = poolItems.length;
      }
    }

    /* ══════════ 4) 오솔길 중간 폭포 — 바위 절벽에서 작은 계곡 못으로 흘러내리는 산사 폭포 ══════════ */
    {
      const W = D.waterfall, w = W.halfW;
      const wf = new THREE.Group(); wf.name = 'daboWaterfall'; G.add(wf);
      // 바위 절벽 (이끼 바위 — 인스턴스)
      const rockItems = [
        // 물줄기 뒤 절벽 암벽 (물줄기 평면보다 뒤에 선다)
        [W.x0 - 2.15, W.waterY + 1.5, W.z - 0.15, 2.0, 3.0, 2.3, 0.3], [W.x0 - 2.15, W.waterY + 1.9, W.z + 0.1, 2.0, 3.2, 2.4, 1.1],
        [W.x0 - 2.3, W.waterY + 4.4, W.z, 2.4, 2.8, 3.5, 2.0],
        // 폭포 좌우를 감싸는 바위벽
        [W.x0 - 1.5, W.waterY + 1.3, W.z - 2.05, 1.6, 2.4, 1.5, 0.8], [W.x0 - 1.5, W.waterY + 1.4, W.z + 2.05, 1.6, 2.5, 1.5, 1.5],
        [W.x0 - 1.6, W.waterY + 3.5, W.z - 2.0, 1.5, 1.9, 1.4, 0.2], [W.x0 - 1.6, W.waterY + 3.4, W.z + 2.0, 1.5, 1.9, 1.4, 2.3],
        // 폭포 머리 위로 살짝 드리운 이끼 바위
        [W.x0 - 0.55, W.waterY + 4.75, W.z, 1.3, 1.15, 2.7, 0.6],
        // 못 둘레 바위
        [W.poolX + 0.8, W.waterY - 0.05, W.poolZ + 1.55, 0.75, 0.6, 0.75, 0.4], [W.poolX - 0.1, W.waterY - 0.1, W.poolZ - 1.78, 0.8, 0.6, 0.75, 2.2],
        [W.poolX + 0.95, W.waterY - 0.1, W.poolZ - 1.3, 0.7, 0.55, 0.7, 1.3], [W.poolX + 0.55, W.waterY - 0.08, W.poolZ + 0.45, 0.6, 0.5, 0.6, 0.9]
      ];
      const rockGeos = new THREE.DodecahedronGeometry(1, 0);
      rockItems.forEach(([x, y, z, sx, sy, sz, rot], i) => {
        const m = new THREE.Mesh(rockGeos, (i < 8 && i % 2 === 1) ? mMoss : mRock);
        m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rot * 0.4, rot, rot * 0.2); wf.add(m);
      });
      // 못 (잔잔한 계곡 물) — 타원 수면 + 돌 테두리 + 얕은 석축 둘레
      const poolMat = new THREE.MeshStandardMaterial({ color: 0x4d98b0, roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.88, emissive: 0x0e3440, emissiveIntensity: 0.25 });
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28), poolMat);
      pool.rotation.x = -Math.PI / 2; pool.scale.set(W.poolRx, W.poolRz, 1); pool.position.set(W.poolX, W.waterY, W.poolZ); wf.add(pool);
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.92, 0.9, 26, 1, true), mStoneD);
      basin.scale.set(W.poolRx + 0.06, 1, W.poolRz + 0.06); basin.position.set(W.poolX, W.waterY - 0.45, W.poolZ); wf.add(basin);
      const rimItems = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        rimItems.push([W.poolX + Math.cos(a) * (W.poolRx + 0.12), W.waterY + 0.02, W.poolZ + Math.sin(a) * (W.poolRz + 0.12), 0.42 + (i % 3) * 0.08, 0.3 + (i % 2) * 0.08, 0.38 + (i % 4) * 0.06, i]);
      }
      rimItems.forEach(([x, y, z, sx, sy, sz, rot], i) => {
        const m = new THREE.Mesh(rockGeos, i % 2 ? mMoss : mRock); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rot, rot * 1.3, 0); wf.add(m);
      });
      // 다층 물줄기 (UV 스크롤로 떨어지는 흐름) — 3겹 반투명 시트 + 맨 아래 물보라
      const wfH = W.topY - W.waterY;
      const sheetGeo = new THREE.PlaneGeometry(w * 2, wfH, 1, 5);
      // 평면을 살짝 휘게 (중간이 앞으로) — 낙차감
      {
        const p = sheetGeo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const yy = p.getY(i) / wfH + 0.5;        // 0 아래 → 1 위
          p.setZ(i, -0.35 * (1 - yy) * (1 - yy) + 0.10 * Math.sin(yy * 3.1));
        }
        sheetGeo.computeVertexNormals();
      }
      const mkSheet = (xoff, widthMul, op, speedMul) => {
        const tex = texWaterfall.clone(); tex.needsUpdate = true; tex.repeat.set(1.2, 1.6);
        const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xe6f6ff, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
        const m = new THREE.Mesh(sheetGeo, mat);
        m.position.set(W.x0 + 0.02 + xoff, W.waterY + wfH / 2, W.z); m.rotation.y = Math.PI / 2; m.scale.x = widthMul;
        wf.add(m); dabRig.wfMats.push({ mat, tex, speed: 1.9 * speedMul });
      };
      mkSheet(0.06, 1.0, 0.78, 1.0);
      mkSheet(-0.02, 0.62, 0.5, 1.35);
      mkSheet(0.16, 1.16, 0.34, 0.72);
      // 흘러내리는 물기둥 뒷면(밝은 물안개)
      const mistMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.5, wfH * 0.9), mistMat);
      mist.position.set(W.x0 + 0.3, W.waterY + wfH * 0.75, W.z); mist.rotation.y = Math.PI / 2; wf.add(mist);
      regNightMat(poolMat, { kind: 'daboPool', nightI: 0.34, nightCol: new THREE.Color(0x7fb6d8) });
      wf.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) o.receiveShadow = true; });
      // 물거품 링 (수면 위 흰 고리 — 살짝 커졌다 작아지며 잔물결)
      const foamRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      foamRing.rotation.x = -Math.PI / 2; foamRing.position.set(W.poolX - 0.72, W.waterY + 0.03, W.poolZ); wf.add(foamRing);
      dabRig.wfRing = foamRing;
      // 물보라 (작은 흰 방울 — Points · 위로 튀어 올랐다 떨어진다)
      {
        const N = 26; const arr = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) { arr[i * 3] = W.poolX - 0.75; arr[i * 3 + 1] = W.waterY; arr[i * 3 + 2] = W.poolZ; }
        const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        const pm = new THREE.PointsMaterial({ map: texGlow, color: 0xf2fbff, size: 0.34, sizeAttenuation: true, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
        const pts = new THREE.Points(g2, pm); pts.frustumCulled = false; wf.add(pts);
        dabRig.wfDrops = { pts, mat: pm, N, seeds: Array.from({ length: N }, (_, i) => ({ ph: Math.random(), sp: 0.55 + Math.random() * 0.5, x: (Math.random() - 0.5) * 1.5, z: (Math.random() - 0.5) * 1.5, up: 0.5 + Math.random() * 0.65 })) };
      }
      // 폭포 앞 작은 소나무 2그루 (저폴리곤)
      [[W.poolX + 0.5, W.poolZ - 2.2, 0.62], [W.poolX + 0.75, W.poolZ + 2.15, 0.72]].forEach(([x, z, s]) => {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 2.2 * s, 6), M.bark); tr.position.set(x, W.waterY + 1.0 * s, z); wf.add(tr);
        [[1.0, 1.5, 1.55], [0.78, 1.3, 2.35], [0.52, 1.1, 3.05]].forEach(([rr, hh, yy], i) => {
          const c = new THREE.Mesh(new THREE.ConeGeometry(rr * s, hh * s, 7), M.leafPine); c.position.set(x, W.waterY + yy * s, z); c.rotation.y = i; wf.add(c);
        });
      });
    }

    /* ══════════ 5) 통합 광장 (v3.15.1) — 넓어진 원형 광장(반지름 12.0)과 마애불 참배 마당(동쪽 타원)이 빈틈없이 이어진 한 덩어리 화강암 석판 · 가장자리 낮은 돌담 · 석등 6기 · 탑돌이 길 표시 띠 · 다보탑(10.55m) ══════════ */
    {
      const plaza = new THREE.Group(); plaza.name = 'daboPlaza'; G.add(plaza);     // 좌표는 모두 world 기준
      const PZ = D.plazaPivot, NS = 192;

      // ── 5-1) 통합 석판 바닥 — 경계(스무스 유니온)를 따라 방사 삼각형 팬 + 월드 좌표 UV 판석(이음매 없이 이어진다) ──
      {
        const deckMat = new THREE.MeshStandardMaterial({ map: texDaboDeck, roughness: 0.93 });
        const pos = [PZ.x, H + 0.005, PZ.z], uv = [PZ.x / 3.3, PZ.z / 3.3], idx = [];
        for (let i = 0; i < NS; i++) {
          const [ex, ez] = daboEdgePoint((i / NS) * Math.PI * 2, 0.04);
          pos.push(ex, H + 0.005, ez); uv.push(ex / 3.3, ez / 3.3);
        }
        for (let i = 0; i < NS; i++) idx.push(0, 1 + ((i + 1) % NS), 1 + i);
        const dg = new THREE.BufferGeometry();
        dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        dg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        dg.setIndex(idx); dg.computeVertexNormals();
        const deck = new THREE.Mesh(dg, deckMat); deck.name = 'daboDeck'; deck.receiveShadow = true; plaza.add(deck);
        // v3.15.3 — 밤 광장 석판의 누리끼리한 노란 기운을 줄이고 달빛에 은은한 화강암 톤으로(0.20 → 0.14)
      regNightMat(deckMat, { kind: 'daboPlaza', nightI: 0.14, nightCol: new THREE.Color(0xffe2c0) });
        dabRig.plazaDeck = deck;
      }

      // ── 5-2) 탑돌이 길 표시 띠 — 광장 바닥에 박은 검푸른 화강암 판석 고리 + 가는 금빛 경계 2줄 (탑돌이 반지름 tapdolR) ──
      {
        const bandMat = new THREE.MeshStandardMaterial({ color: 0x9aa09d, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        const band = new THREE.Mesh(new THREE.RingGeometry(D.tapdolR - 0.46, D.tapdolR + 0.46, 128, 1), bandMat);
        band.rotation.x = -Math.PI / 2; band.position.set(D.x, H + 0.012, D.z); band.receiveShadow = true; plaza.add(band);
        const lineMat = new THREE.MeshStandardMaterial({ color: 0xcdb27c, roughness: 0.78, metalness: 0.25, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
        [D.tapdolR - 0.52, D.tapdolR + 0.52].forEach((rr) => {
          const ring = new THREE.Mesh(new THREE.RingGeometry(rr - 0.045, rr + 0.045, 128, 1), lineMat);
          ring.rotation.x = -Math.PI / 2; ring.position.set(D.x, H + 0.014, D.z); plaza.add(ring);
        });
        regNightMat(bandMat, { kind: 'daboBand', nightI: 0.16, nightCol: new THREE.Color(0xbfd0e0) });
        regNightMat(lineMat, { kind: 'daboBandLine', nightI: 0.5, nightCol: new THREE.Color(0xffd890) });
      }

      // ── 5-3) 석축 옹벽 + 아래 절벽 바위 띠 — 통합 광장 경계를 따라 한 바퀴 (동쪽 절벽 마당 앞까지) ──
      {
        const K = 160;
        const ep = [], en = [];
        for (let i = 0; i < K; i++) {
          const th = (i / K) * Math.PI * 2;
          const p = daboEdgePoint(th, 0.04);
          const e = 0.06;
          const gx = daboPlazaSDF(p[0] + e, p[1]) - daboPlazaSDF(p[0] - e, p[1]);
          const gz = daboPlazaSDF(p[0], p[1] + e) - daboPlazaSDF(p[0], p[1] - e);
          const gl = Math.hypot(gx, gz) || 1;
          ep.push(p); en.push([gx / gl, gz / gl]);
        }
        const wPos = [], wUv = [], wIdx = [], sPos = [], sUv = [], sIdx = [];
        let arc = 0;
        for (let i = 0; i <= K; i++) {
          const j = i % K, p = ep[j], n = en[j];
          if (i > 0) { const q = ep[(i - 1) % K]; arc += Math.hypot(p[0] - q[0], p[1] - q[1]); }
          const u = arc / 1.8;
          wPos.push(p[0] + n[0] * 0.02, H + 0.03, p[1] + n[1] * 0.02, p[0] + n[0] * 0.02, H - 1.7, p[1] + n[1] * 0.02);
          wUv.push(u, 0, u, 1.05);
          sPos.push(p[0], H - 1.68, p[1], p[0] + n[0] * 1.9, H - 6.2, p[1] + n[1] * 1.9);
          sUv.push(u, 0, u + 0.6, 2.4);
          if (i < K) {
            const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
            wIdx.push(a, c, b, c, d, b);
            sIdx.push(a, c, b, c, d, b);
          }
        }
        const mkStrip = (pos, uv, idx, mat) => {
          const g2 = new THREE.BufferGeometry();
          g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          g2.setIndex(idx); g2.computeVertexNormals();
          const m = new THREE.Mesh(g2, mat); m.receiveShadow = true; plaza.add(m); return m;
        };
        mkStrip(wPos, wUv, wIdx, mStoneD);
        mkStrip(sPos, sUv, sIdx, mBoulderB);
      }

      // ── 5-4) 가장자리 낮은 돌담 (두 켜 + 갓돌) — 남서 오솔길 입구와 동쪽 제단 뒤 절벽면은 비운다 ──
      {
        const N = 240;
        const blocks = [], caps = [];
        const skip = (x, z) => {
          const ang = Math.atan2(z - D.z, x - D.x) * 180 / Math.PI;
          if (Math.abs(ang - D.gapS.ang) <= D.gapS.half) return true;        // 남서 오솔길 입구
          return x > D.court.east - 0.55;                                      // 동쪽 제단 뒤 절벽면 (바위가 선다)
        };
        for (let i = 0; i < N; i++) {
          const th = (i / N) * Math.PI * 2;
          const p = daboEdgePoint(th, -D.wallInset);
          if (skip(p[0], p[1])) continue;
          const p0 = daboEdgePoint(((i - 1) / N) * Math.PI * 2, -D.wallInset);
          const p1 = daboEdgePoint(((i + 1) / N) * Math.PI * 2, -D.wallInset);
          if (skip(p0[0], p0[1]) || skip(p1[0], p1[1])) continue;
          const tx = p1[0] - p0[0], tz = p1[1] - p0[1];
          const segLen = Math.hypot(tx, tz) / 2 * 1.04;
          const ry = Math.atan2(-tz, tx);
          blocks.push({ p: [p[0], H + 0.2, p[1]], s: [segLen, 0.4, D.wallT], r: [0, ry, 0] });
          blocks.push({ p: [p[0], H + 0.58, p[1]], s: [segLen, 0.36, D.wallT - 0.05], r: [0, ry, 0] });
          caps.push({ p: [p[0], H + 0.82, p[1]], s: [segLen + 0.02, 0.12, D.wallT + 0.12], r: [0, ry, 0] });
        }
        makeInst(UNIT_BOX, mStoneD, blocks, plaza);
        makeInst(UNIT_BOX, mStone, caps, plaza);
      }

      // ── 5-5) 광장 가장자리 석등 6기 (남서 입구 좌우 2기 + 광장 둘레 4기) ──
      D.lanterns.forEach(([lx, lz]) => {
        const sl = new THREE.Group(); sl.position.set(lx, H, lz); sl.scale.setScalar(1.28); plaza.add(sl);
        const add = (geo, mat, x, y, z, ry) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = true; sl.add(m); return m; };
        add(new THREE.BoxGeometry(0.86, 0.22, 0.86), mStoneD, 0, 0.11, 0); add(new THREE.BoxGeometry(0.62, 0.2, 0.62), mStone, 0, 0.32, 0);
        add(new THREE.CylinderGeometry(0.16, 0.2, 1.25, 8), mStone, 0, 1.03, 0); add(new THREE.BoxGeometry(0.62, 0.14, 0.62), mStoneD, 0, 1.72, 0);
        add(new THREE.BoxGeometry(0.4, 0.44, 0.4), stoneLampMat, 0, 2.0, 0);
        [-1, 1].forEach((s2) => { add(new THREE.BoxGeometry(0.08, 0.5, 0.08), mStoneD, s2 * 0.22, 2.0, 0.22); add(new THREE.BoxGeometry(0.08, 0.5, 0.08), mStoneD, s2 * 0.22, 2.0, -0.22); });
        add(new THREE.ConeGeometry(0.56, 0.42, 4), mStoneD, 0, 2.44, 0, Math.PI / 4);
        add(new THREE.SphereGeometry(0.1, 8, 6), mStoneD, 0, 2.72, 0);
      });
      /* ── 다보탑 (v3.15.2) — 대표님 누끼 사진(팔각 7층 석탑) 하이브리드 3D ──
         진짜 팔각 3D 기단·탑신 7층·옥개석 7층·상륜부 + 각 면에 사진에서 크롭한 부처 감실·신장상·모란문·연화문 부조 텍스처
         · 처마 끝 청동 풍경(InstancedMesh) · 금빛 보주(탑돌이·기원 파동 기준). 높이 10.8m · 기단 실루엣 반지름 ≈ 3.7m */
      const pg = new THREE.Group(); pg.name = 'dabotap'; pg.position.set(D.x, H, D.z); plaza.add(pg);     // 탑 내부 좌표는 광장 바닥(H) 기준
      const PK = 10.8 / 1934;                                  // 누끼 사진 px → m
      const pgY = (row) => (1934 - row) * PK;
      const pgAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
      const pgLoader = new THREE.TextureLoader();
      const OCT_COS = Math.cos(Math.PI / 8);                   // 0.92388 — 실루엣 반폭 = 외접원 반지름 × OCT_COS
      const pgOctR = (halfSil) => halfSil / OCT_COS;
      const PG_ST = [[1305, 595], [1131, 542], [976, 499], [831, 463], [696, 428], [580, 392], [464, 360]];   // 층별 [처마끝 row px, 처마 실루엣 폭 px] k=1(아래)..7(위)
      const pgInfo = { stories: 7, height: 10.8, orbY: 10.16, eaves: [], bells: 0, lions: 8, faces: 0, ok: true };

      const addBox = (w, h, d, x, y, z, mat, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; pg.add(m); return m; };
      const addCyl = (rt, rb, h, seg, x, y, z, mat, ry = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; pg.add(m); return m; };
      const octPrism = (R, y0, y1, mat, topR = null) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(topR == null ? R : topR, R, y1 - y0, 8, 1, false), mat);
        m.rotation.y = Math.PI / 8; m.position.y = (y0 + y1) / 2; m.castShadow = true; m.receiveShadow = true; pg.add(m); return m;
      };
      // 사진 부조 면 재질 — 팔각 8면에 repeat.x = 8 로 한 면당 한 장씩 반복
      const pgFaceMat = (name, nightI = 0.30) => {
        const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.02, emissive: 0x000000, emissiveIntensity: 0.0 });
        pgLoader.load(pgAsset(`assets/pagoda-v3152-${name}.webp?v=3.18.3`), (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
          tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.repeat.set(8, 1);
          mat.map = tex; mat.emissiveMap = tex; mat.needsUpdate = true;
        }, undefined, () => {});
        regNightMat(mat, { kind: 'pagodaFace', nightI, nightCol: new THREE.Color(0xffd9a4) });
        pgInfo.faces++;
        return mat;
      };
      // 옥개석 지붕 돌 타일 · 처마 아랫면 재질
      const pgRoofTopMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0.02, emissive: 0x000000, emissiveIntensity: 0.0, side: THREE.DoubleSide });
      pgLoader.load(pgAsset('assets/pagoda-v3152-roof.webp?v=3.18.3'), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
        tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(8, 1);
        pgRoofTopMat.map = tex; pgRoofTopMat.emissiveMap = tex; pgRoofTopMat.needsUpdate = true;
      }, undefined, () => {});
      regNightMat(pgRoofTopMat, { kind: 'pagodaRoof', nightI: 0.28, nightCol: new THREE.Color(0xffd8a0) });
      const mPgUnder = new THREE.MeshStandardMaterial({ map: texDaboGranite, color: 0x9a9282, roughness: 0.95, metalness: 0.02, side: THREE.DoubleSide });
      regNightMat(mPgUnder, { kind: 'pagodaEave', nightI: 0.18, nightCol: new THREE.Color(0xffd0a0) });
      const pgBells = [];

      // 팔각 옥개석 — 위로 볼록한 8면 경사 + 들린 처마 끝(모서리) + 처마 두께·아랫면 + 꼭짓점 풍경
      const pgBuildRoof = (Re, Rr, yEave, yRidge, lift, thick, bellS = 1) => {
        const NS = 4, NT = 3;
        const posT = [], uvT = [], idxT = [], posU = [], uvU = [], idxU = [];
        const ang = (k) => (k + 0.5) * Math.PI / 4;            // 꼭짓점 방향 (a=0 → +z)
        const eaveY = (s, jf) => yEave + lift * Math.pow(Math.abs(s), 1.7) + 0.012 * Math.sin(Math.PI * jf);
        for (let k = 0; k < 8; k++) {
          const a0 = ang(k), a1 = ang(k + 1);
          const baseT = posT.length / 3;
          for (let jt = 0; jt <= NT; jt++) for (let js = 0; js <= NS; js++) {
            const s = -1 + 2 * js / NS, t = jt / NT;            // s: 꼭짓점→꼭짓점, t: 0(마루)→1(처마)
            const rr = Rr + (Re - Rr) * t, a = a0 + (a1 - a0) * (js / NS);
            const yE = eaveY(s, js / NS);
            const y = yRidge + (yE - yRidge) * Math.pow(t, 1.12);
            posT.push(Math.sin(a) * rr, y, Math.cos(a) * rr);
            uvT.push((k + js / NS) / 8, 1 - t);
          }
          for (let jt = 0; jt < NT; jt++) for (let js = 0; js < NS; js++) {
            const a = baseT + jt * (NS + 1) + js, b = a + 1, c = a + (NS + 1), d = c + 1;
            idxT.push(a, c, b, b, c, d);
          }
          // 처마 두께(파시아) + 처마 아랫면
          const Rb = Re * 0.86, yIn = yEave + 0.03;
          const baseU = posU.length / 3;
          for (let js = 0; js <= NS; js++) {
            const s = -1 + 2 * js / NS, a = a0 + (a1 - a0) * (js / NS);
            const yE = eaveY(s, js / NS);
            posU.push(Math.sin(a) * Re, yE - thick, Math.cos(a) * Re); uvU.push(js / NS * 1.6, 0.05);      // 0: 바깥 아래
            posU.push(Math.sin(a) * Rb, yIn, Math.cos(a) * Rb); uvU.push(js / NS * 1.6, 0.55);             // 1: 안쪽 어깨
            posU.push(Math.sin(a) * Re, yE + 0.004, Math.cos(a) * Re); uvU.push(js / NS * 1.6, 0.30);      // 2: 바깥 위
          }
          for (let js = 0; js < NS; js++) {
            const o = baseU + js * 3, o2 = o + 3;
            idxU.push(o, o + 1, o2, o2, o + 1, o2 + 1);         // 아랫면
            idxU.push(o, o2, o + 2, o2, o2 + 2, o + 2);         // 처마 끝 파시아
          }
          // 꼭짓점 풍경 — 꼭짓점 a1 (8면에서 한 번씩)
          const rC = Re * 0.975;
          pgBells.push({ x: Math.sin(a1) * rC, y: eaveY(1, NS) - thick - 0.015, z: Math.cos(a1) * rC, s: bellS });
        }
        const mk = (pos, uv, idx, mat) => {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
          const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; pg.add(m); return m;
        };
        mk(posT, uvT, idxT, pgRoofTopMat);
        mk(posU, uvU, idxU, mPgUnder);
      };

      // ── ① 기단 — 지대석 · 하층 연화 몰딩 · 모란문 부조벽 · 난간 · 상층 신장상 부조벽 · 연화문 띠 ──
      octPrism(4.00, 0.0, 0.18, mGraniteD);                    // 지대석 (계단·석사자 받침)
      octPrism(3.50, 0.18, 0.30, mGranite);
      octPrism(pgOctR(2.56), 0.28, 0.48, pgFaceMat('lotus-low', 0.24), pgOctR(2.72));   // 하층 연꽃잎 몰딩
      octPrism(pgOctR(2.72), 0.46, 1.16, pgFaceMat('medallion', 0.28));                 // 하층 모란 당초문 부조벽
      octPrism(3.30, 1.14, 1.24, mGranite);                                             // 난간 하단 턱
      octPrism(3.26, 1.24, 1.45, mGraniteD);                                            // 난간 판넬 띠
      octPrism(3.36, 1.45, 1.56, mGranite, 3.30);                                       // 위 난간대
      {
        const postsB = [], buds = [];
        for (let k = 0; k < 8; k++) {
          const a = (k + 0.5) * Math.PI / 4;                   // 모서리 기둥 + 연꽃 봉오리
          const px = Math.sin(a) * 3.44, pz = Math.cos(a) * 3.44;
          postsB.push({ p: [px, 1.40, pz], s: [0.21, 0.52, 0.21], r: [0, a, 0] });
          buds.push({ p: [px, 1.70, pz], s: 0.125 });
          for (const off of [-0.24, 0.24]) {                   // 면 가운데 기둥 2기
            const a2 = k * Math.PI / 4 + off;
            const qx = Math.sin(a2) * 3.36, qz = Math.cos(a2) * 3.36;
            postsB.push({ p: [qx, 1.34, qz], s: [0.12, 0.40, 0.12], r: [0, a2, 0] });
            buds.push({ p: [qx, 1.57, qz], s: 0.07 });
          }
        }
        makeInst(UNIT_BOX, mGraniteD, postsB, pg);
        makeInst(UNIT_SPH, mGraniteD, buds, pg);
      }
      octPrism(pgOctR(1.64), 1.56, 2.10, pgFaceMat('guardian', 0.30));                   // 상층 신장상 부조벽
      octPrism(pgOctR(1.78), 2.06, 2.52, pgFaceMat('lotus-top', 0.26), pgOctR(1.60));    // 상층 연화문 띠

      // ── ② 탑신 7층 + 옥개석 7층 ──
      for (let k = 1; k <= 7; k++) {
        const [yTip, wEave] = PG_ST[k - 1];
        const Re = pgOctR((wEave / 2) * PK);
        const Rb = 0.71 * Re;
        const topPx = yTip + 12, botPx = k === 1 ? 1484 : PG_ST[k - 2][0] - 31;
        const yTop = pgY(topPx), yBot = pgY(botPx);
        octPrism(Rb, yBot, yTop, pgFaceMat(`face-${k}`, 0.30));
        const yEave = pgY(yTip), yRidge = pgY(yTip - 36);
        const Rr = k < 7 ? 0.71 * pgOctR((PG_ST[k][1] / 2) * PK) * 1.12 : 0.50;
        const lift = 0.045 + 0.05 * (Re / 1.8);
        pgBuildRoof(Re, Rr, yEave, yRidge, lift, 0.13, 0.80 + 0.20 * (Re / 1.8));
        pgInfo.eaves.push({ k, Re: +Re.toFixed(3), Rr: +Rr.toFixed(3), yEave: +yEave.toFixed(3), yRidge: +yRidge.toFixed(3) });
      }

      // ── ③ 상륜부 — 노반 · 복발(앙화) · 보륜 5륜 · 미니 천개 · 금빛 보주 · 화염 ──
      octPrism(0.42, pgY(410), pgY(368), mGraniteD);          // 노반
      {
        const pts = [[0.20, 8.72], [0.30, 8.80], [0.34, 8.88], [0.30, 8.97], [0.20, 9.02], [0.14, 9.06]].map(([r, y]) => new THREE.Vector2(r, y));
        const lat = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), mGranite); lat.castShadow = true; pg.add(lat);
      }
      addCyl(0.06, 0.06, 1.10, 8, 0, 9.42, 0, mGraniteD);       // 찰주
      [0.24, 0.235, 0.225, 0.21, 0.19].forEach((rr, i) => addCyl(rr, rr * 0.95, 0.055, 12, 0, 9.10 + i * 0.085, 0, mGraniteD));
      pgBuildRoof(0.44, 0.17, 9.64, 9.90, 0.05, 0.06, 0.42);    // 미니 팔각 천개
      {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mGold); orb.position.set(0, 10.16, 0); orb.castShadow = true; pg.add(orb); dabRig.orb = orb;
        const fl1 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 8), mGold); fl1.position.set(0, 10.40, 0); pg.add(fl1);
        const fl2 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 8), mGold); fl2.position.set(0, 10.52, 0); pg.add(fl2);
        addCyl(0.012, 0.016, 0.22, 6, 0, 10.68, 0, mGold);
        addCyl(0.07, 0.11, 0.08, 8, 0, 10.30, 0, mGold);        // 보주 받침
      }

      // ── ④ 옥개석 꼭짓점 청동 풍경 — InstancedMesh ──
      if (pgBells.length) {
        const bellGeo = new THREE.CylinderGeometry(0.042, 0.100, 0.235, 8, 1, false);
        bellGeo.translate(0, -0.1175, 0);
        const bellMat = new THREE.MeshStandardMaterial({ color: 0x7f9a92, roughness: 0.5, metalness: 0.55, emissive: 0x000000, emissiveIntensity: 0 });
        regNightMat(bellMat, { kind: 'pagodaBell', nightI: 0.22, nightCol: new THREE.Color(0xffcf88) });
        const inst = new THREE.InstancedMesh(bellGeo, bellMat, pgBells.length);
        pgBells.forEach((b, i) => {
          _p3.set(b.x, b.y, b.z); _q.set(0, 0, 0, 1); _s3.set(b.s, b.s, b.s);
          _m4.compose(_p3, _q, _s3); inst.setMatrixAt(i, _m4);
        });
        inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false; pg.add(inst);
        pgInfo.bells = pgBells.length;
      }

      // ── ⑤ 기단 여덟 모서리 석사자 8기 (좌식 · 갈기 · 앞다리) ──
      {
        const lionSph = [], lionBox = [];
        const B0 = 0.18;
        for (let k = 0; k < 8; k++) {
          const a = (k + 0.5) * Math.PI / 4;
          const lx = Math.sin(a) * 3.80, lz = Math.cos(a) * 3.80;
          const yaw = a, cs = Math.cos(yaw), sn = Math.sin(yaw);
          const tw = (dx, dz) => [lx + dx * cs + dz * sn, lz - dx * sn + dz * cs];
          let p = tw(0, 0);
          lionBox.push({ p: [p[0], B0 + 0.07, p[1]], s: [0.66, 0.14, 0.84], r: [0, yaw, 0] });
          p = tw(0, -0.04);
          lionSph.push({ p: [p[0], B0 + 0.44, p[1]], s: [0.32, 0.42, 0.46], r: [0.18, yaw, 0] });
          p = tw(0, 0.24);
          lionSph.push({ p: [p[0], B0 + 0.78, p[1]], s: [0.27, 0.27, 0.27], r: [0, yaw, 0] });
          p = tw(0, 0.14);
          lionSph.push({ p: [p[0], B0 + 0.65, p[1]], s: [0.33, 0.27, 0.27], r: [0, yaw, 0] });
          [-1, 1].forEach((sx) => {
            p = tw(sx * 0.18, 0.28);
            lionBox.push({ p: [p[0], B0 + 0.20, p[1]], s: [0.12, 0.40, 0.14], r: [0, yaw, 0] });
          });
        }
        makeInst(UNIT_SPH, mGraniteD, lionSph, pg);
        makeInst(UNIT_BOX, mGraniteD, lionBox, pg);
        pgInfo.lions = 8;
      }

      // ── ⑥ 사방 계단 (4면 · 5단) + 소맷돌 ──
      for (let sd = 0; sd < 4; sd++) {
        const a = sd * Math.PI / 2;                           // 0:+z(정면), 1:+x, 2:-z, 3:-x
        const cs = Math.cos(a), sn = Math.sin(a);
        for (let i = 0; i < 5; i++) {
          const topY = 1.14 * (i + 1) / 5;
          const rr = 3.66 - i * 0.20;
          const blk = new THREE.Mesh(new THREE.BoxGeometry(1.06, topY, 0.21), i % 2 ? mGranite : mGraniteD);
          blk.position.set(sn * rr, topY / 2, cs * rr); blk.rotation.y = a; blk.castShadow = true; blk.receiveShadow = true; pg.add(blk);
        }
        [-1, 1].forEach((sx) => {
          const ox = sx * 0.60;
          const sw2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.72, 1.26), mGraniteD);
          sw2.position.set(sn * 3.22 + cs * ox, 0.36, cs * 3.22 - sn * ox);
          sw2.rotation.y = a; sw2.castShadow = true; pg.add(sw2);
        });
      }
      dabRig.pagoda = pg;
      dabRig.pagodaInfo = pgInfo;
      // 터치 판정용 — 다보탑을 터치하면 탑 앞 기원 합장
      {
        const pgHit = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.8, 10.4, 12), lanternHitMat);
        pgHit.position.set(D.x, H + 5.2, D.z); pgHit.userData = { kind: 'dabotap', id: 'dabotap' }; plaza.add(pgHit); hitMeshes.push(pgHit);
      }

      // ── 야간 업라이팅 4방향 (빛 콘 + 바닥 빛 웅덩이 + 지중 투광등 — PointLight 0개) ──
      const beams = [];
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + i * Math.PI / 2;
        const bx = D.x + Math.cos(a) * 4.35, bz = D.z + Math.sin(a) * 4.35;
        // v3.15.2: 빛 콘을 탑에 바짝 붙여 지중등(바깥 3.3m)에서 상륜부 근처(0.5m · 8.4m 높이)로 기울게 세운다
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.85, 8.5, 10, 1, true), null);
        cone.position.set(D.x + Math.cos(a) * 1.90, H + 4.38, D.z + Math.sin(a) * 1.90);
        cone.rotation.set(0, 0, 0); cone.lookAt(D.x + Math.cos(a) * 0.5, H + 8.4, D.z + Math.sin(a) * 0.5); cone.rotateX(Math.PI / 2);
        beams.push({ a, bx, bz, cone });
      }
      const beamMat = new THREE.MeshBasicMaterial({ map: texDaboBeam, color: 0xffc87a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
      beams.forEach((b) => { b.cone.material = beamMat; b.cone.frustumCulled = false; b.cone.renderOrder = 3; plaza.add(b.cone); });
      dabRig.beamMat = beamMat;
      // 지중 투광등 하우징 (짙은 금속 + 발광 렌즈) — 인스턴스
      {
        const hItems = beams.map((b) => ({ p: [b.bx, H + 0.07, b.bz], s: [1, 1, 1], r: [0, -b.a, 0] }));
        makeInst(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.45, metalness: 0.8 }), hItems, plaza);
        const lMat = new THREE.MeshBasicMaterial({ color: 0x7a705e, toneMapped: false });
        makeInst(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 10), lMat, beams.map((b) => ({ p: [b.bx, H + 0.15, b.bz], s: [1, 1, 1] })), plaza);
        dabRig.padLens = lMat;
      }
      // 빛 웅덩이 (탑 아래 · 4방향 지중등 주변)
      {
        const pMat = new THREE.MeshBasicMaterial({ map: texDaboPool, color: 0xffb866, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), pMat);
        pool.rotation.x = -Math.PI / 2; pool.position.set(D.x, H + 0.03, D.z); pool.renderOrder = 2; plaza.add(pool);
        const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), pMat, 4);
        beams.forEach((b, i) => { _p3.set(b.bx * 0.94 + D.x * 0.06, H + 0.032, b.bz * 0.94 + D.z * 0.06); _q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); _s3.set(2.6, 2.6, 1); _m4.compose(_p3, _q, _s3); inst.setMatrixAt(i, _m4); });
        inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false; inst.renderOrder = 2; plaza.add(inst);
        dabRig.pools = pMat;
      }
      // 보주 빛망울 (기원 파동 때 밝아진다)
      const orbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      orbGlow.position.set(D.x, H + 10.16, D.z); orbGlow.scale.set(3.2, 3.2, 1); plaza.add(orbGlow);
      dabRig.orbGlow = orbGlow;
      // 보주 빛 파동 링 3개 (기원 때 위로 떠오른다)
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffe2a4, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        ring.rotation.x = Math.PI / 2; ring.visible = false; plaza.add(ring);
        dabRig.orbRings.push(ring);
      }
      // ── 금빛 나선 고리 2줄 (탑 주변을 천천히 감아 돈다 · 탑돌이 때 더 선명하게) ──
      const spiralG = new THREE.Group(); spiralG.position.set(D.x, 0, D.z); plaza.add(spiralG);
      [[0, 0xffd98a], [Math.PI, 0xffe9b8]].forEach(([ph, col]) => {
        const pts = [], TURNS = 2.1, SEG = 96, y0 = D.y + 3.6, y1 = D.y + 9.3, r0 = 2.9, r1 = 1.55;
        for (let i = 0; i <= SEG; i++) {
          const t = i / SEG, a = ph + t * TURNS * Math.PI * 2;
          const rr = r0 + (r1 - r0) * t;
          pts.push(new THREE.Vector3(Math.cos(a) * rr, y0 + (y1 - y0) * t + 0.28 * Math.sin(t * 9 + ph), Math.sin(a) * rr));
        }
        const g3 = new THREE.BufferGeometry().setFromPoints(pts);
        const lm = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
        const ln = new THREE.Line(g3, lm); spiralG.add(ln);
        dabRig.spiral.push(ln); dabRig.spiralMat.push(lm);
      });
      dabRig.spiralG = spiralG;
      // ── 공중에 떠 도는 연꽃 6송이 (스프라이트 · 탑돌이 때 더 밝고 높이 떠오른다) ──
      for (let i = 0; i < 6; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLotusFl, color: 0xffbe5e, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        sp.scale.set(1.35, 1.35, 1); plaza.add(sp);
        dabRig.lotusFl.push({ sp, a0: i * Math.PI / 3, r0: 2.5 + (i % 3) * 0.40, y0: D.y + 3.2 + (i % 3) * 1.7, spd: 0.16 + (i % 2) * 0.05, ph: i * 1.3, lift: 0 });
      }
      // 탑돌이 완주 금빛 고리
      for (let i = 0; i < 2; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(D.tapdolR, 0.07, 6, 72), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        ring.rotation.x = Math.PI / 2; ring.position.set(D.x, D.y + 0.25 + i * 0.5, D.z); ring.visible = false; plaza.add(ring);
        dabRig.lapRing.push(ring);
      }
    }

    /* ══════════ 6) 마애여래불 (v3.15.1 · 갓바위 스타일) — 거대 화강암 바위 군락 속 석조여래좌상(머리 위 납작한 보개석 갓) · 연꽃 좌대 · 광배 · 화강암 제단(향로 연기 · 촛불 2기 · 꽃 공양 화분) ══════════ */
    {
      const mx = MAAE.cx, mz = MAAE.cz;
      const court = new THREE.Group(); court.name = 'maaeCourt'; G.add(court);

      // ── 6-1) 제단 단 + 3단 계단 (통합 광장 참배 마당 동쪽 위 — 기존 좌표·높이 그대로) ──
      const terW = MAAE.terrace.x1 - MAAE.terrace.x0, terCx = (MAAE.terrace.x0 + MAAE.terrace.x1) / 2;
      const ter = new THREE.Mesh(new THREE.BoxGeometry(terW, MAAE.rise, MAAE.terrace.hz * 2), mGranite);
      ter.position.set(terCx, MAAE.y + MAAE.rise / 2, mz); ter.castShadow = true; ter.receiveShadow = true; court.add(ter);
      const stW = (MAAE.terrace.x0 - MAAE.steps.x0) / 3;
      for (let k = 0; k < 3; k++) {
        const top = MAAE.y + (MAAE.rise / 3) * (k + 1);
        const st = new THREE.Mesh(new THREE.BoxGeometry(stW + 0.02, (MAAE.rise / 3) * (k + 1), MAAE.steps.hz * 2), mGranite);
        st.position.set(MAAE.steps.x0 + stW * (k + 0.5), MAAE.y + ((MAAE.rise / 3) * (k + 1)) / 2, mz); st.castShadow = true; st.receiveShadow = true; court.add(st);
      }
      // 제단 앞 단 모서리 장식 돌 (단의 윤곽을 또렷하게)
      [-1, 1].forEach((sd) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.34), mGraniteD);
        curb.position.set(MAAE.terrace.x0 + 0.17, MAAE.y + 0.25, mz + sd * (MAAE.terrace.hz + 0.14)); curb.castShadow = true; court.add(curb);
      });

      // 제단 상 (석제단) — 상판 + 받침 + 앞 휘장돌
      const TT = T0 + 0.92;                            // 제단 상판 윗면
      const tb = MAAE.table;
      const tSlab = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.16, tb.hz * 2), mGranite); tSlab.position.set(tb.x, TT - 0.08, tb.z); tSlab.castShadow = true; court.add(tSlab);
      [-1, 1].forEach((sd) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.78, 0.3), mGraniteD); leg.position.set(tb.x, T0 + 0.39, tb.z + sd * (tb.hz - 0.42)); leg.castShadow = true; court.add(leg); });
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, tb.hz * 2 - 0.8), mGraniteD); apron.position.set(tb.x - 0.42, T0 + 0.5, tb.z); court.add(apron);
      const skirtB = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, tb.hz * 2 - 0.1), mGraniteD); skirtB.position.set(tb.x, T0 + 0.09, tb.z); court.add(skirtB);

      // 향로 (청동 3족 향로 · 향 3자루 · 향 연기)
      const inc = new THREE.Group(); inc.position.set(tb.x, TT, tb.z); court.add(inc);
      const bodyM = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mBronze); bodyM.scale.set(1, 0.82, 1); bodyM.position.y = 0.36; inc.add(bodyM);
      const rimM = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.08, 14), mBronze); rimM.position.y = 0.58; inc.add(rimM);
      [-1, 0, 1].forEach((k) => { const a = k * 2.09 + 0.5; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.26, 6), mBronze); l.position.set(Math.cos(a) * 0.2, 0.13, Math.sin(a) * 0.2); inc.add(l); });
      [-1, 1].forEach((sd) => { const hd = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12, Math.PI), mBronze); hd.position.set(sd * 0.3, 0.5, 0); hd.rotation.z = sd * -Math.PI / 2; inc.add(hd); });
      const lid = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 10), mBronze); lid.position.y = 0.74; inc.add(lid);
      const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mBronze); lidKnob.position.y = 0.88; inc.add(lidKnob);
      // 향 3자루 + 불붙은 끝(emissive)
      [-0.07, 0, 0.07].forEach((ox, i) => {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 5), new THREE.MeshStandardMaterial({ color: 0x6a3a22, roughness: 0.8 }));
        stick.position.set(ox, 0.62, 0.02 * i); stick.rotation.z = (i - 1) * 0.1; inc.add(stick);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff8a3a, toneMapped: false }));
        tip.position.set(ox - (i - 1) * 0.026, 0.885, 0.02 * i); inc.add(tip);
      });
      // v3.15.3 — 가산 합성(밤에 노랗게 빛나는 줄기) → 일반 합성의 연하고 반투명한 회백색 연기
      const smokeMat = new THREE.PointsMaterial({ map: texGlow, color: 0xf2f4f7, size: 0.8, sizeAttenuation: true, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.NormalBlending });
      {
        const N = 22, arr = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) { arr[i * 3] = tb.x; arr[i * 3 + 1] = TT + 0.9; arr[i * 3 + 2] = tb.z; }
        const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        const pts = new THREE.Points(g2, smokeMat); pts.frustumCulled = false; court.add(pts);
        dabRig.smoke = pts; dabRig.smokeMat = smokeMat;
        dabRig.smokeBase = { x: tb.x, y: TT + 0.9, z: tb.z };
      }
      // 촛불 2기 (청동 촛대 + 초 + 불꽃)
      [[tb.z - 0.86], [tb.z + 0.86]].forEach(([cz2], ci) => {
        const cg = new THREE.Group(); cg.position.set(tb.x, TT, cz2); court.add(cg);
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.05, 12), mBronze); dish.position.y = 0.03; cg.add(dish);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.16, 8), mBronze); stem.position.y = 0.12; cg.add(stem);
        const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.36, 10), mCandle); cd.position.y = 0.38; cg.add(cd);
        const fm = new THREE.MeshBasicMaterial({ color: 0xffcf7a, toneMapped: false, transparent: true, opacity: 0.95 });
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.17, 8), fm); fl.position.y = 0.66; cg.add(fl);
        const fl2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2c0, toneMapped: false, transparent: true, opacity: 0.9 })); fl2.position.y = 0.62; cg.add(fl2);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFlameGlow, color: 0xffcf8e, transparent: true, opacity: 0.40, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        gl.position.set(0, 0.66, 0); gl.scale.set(0.70, 0.70, 1); cg.add(gl);   // v3.15.3: 은은한 촛불 글로우(0.95 → 0.70m)
        dabRig.flameMats.push({ fl, fl2, gl, ph: ci * 1.7 });
      });
      // 공양 그릇 2기 (작은 청동 발우 + 흰 쌀 더미)
      [-1.15, 1.15].forEach((oz) => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.1, 12), mBronze); b.position.set(tb.x, TT + 0.05, tb.z + oz); court.add(b);
        const rice = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 6), new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.9 })); rice.scale.set(1, 0.5, 1); rice.position.set(tb.x, TT + 0.115, tb.z + oz); court.add(rice);
      });

      // ── 6-2) 꽃 공양 화분 3기 — 대표님 실사진 느낌의 소박한 꽃 공양 (붉은꽃 · 분홍꽃 · 노란 국화) ──
      {
        const blossoms = [];
        const potsDef = [
          { x: MAAE.pots[0][0], z: MAAE.pots[0][1], kind: 'clay', cols: [0xd7302c, 0xe8483c, 0xff7fa8, 0xc8242a, 0xe8483c] },
          { x: MAAE.pots[1][0], z: MAAE.pots[1][1], kind: 'clay', cols: [0xff7fa8, 0xf0568a, 0xd7302c, 0xffa6c4, 0xf0568a] },
          { x: MAAE.pots[2][0], z: MAAE.pots[2][1], kind: 'basin', cols: [0xf5c53a, 0xf2b21f, 0xffd85a, 0xf7ca48, 0xf2b21f] }
        ];
        potsDef.forEach((pd) => {
          const potG = new THREE.Group(); potG.position.set(pd.x, T0, pd.z); court.add(potG);
          const potH = pd.kind === 'basin' ? 0.32 : 0.42;
          const potMat = pd.kind === 'basin'
            ? new THREE.MeshStandardMaterial({ color: 0xf08fb0, roughness: 0.55 })
            : new THREE.MeshStandardMaterial({ color: 0xa9563a, roughness: 0.85 });
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(pd.kind === 'basin' ? 0.34 : 0.30, 0.21, potH, 14), potMat); pot.position.y = potH / 2; pot.castShadow = true; potG.add(pot);
          const rimP = new THREE.Mesh(new THREE.TorusGeometry(pd.kind === 'basin' ? 0.34 : 0.30, 0.035, 6, 16), potMat); rimP.rotation.x = Math.PI / 2; rimP.position.y = potH; potG.add(rimP);
          const leaf = new THREE.Mesh(UNIT_SPH, new THREE.MeshStandardMaterial({ color: 0x4a7f3c, roughness: 0.9 }));
          leaf.scale.set(pd.kind === 'basin' ? 0.40 : 0.36, 0.18, pd.kind === 'basin' ? 0.40 : 0.36); leaf.position.y = potH + 0.10; potG.add(leaf);
          const nB = pd.kind === 'basin' ? 18 : 15;
          for (let i = 0; i < nB; i++) {
            const a = i * 2.39996, rr = (pd.kind === 'basin' ? 0.28 : 0.24) * Math.sqrt((i + 0.5) / nB);
            const yy = potH + 0.17 + 0.15 * Math.cos((i / nB) * Math.PI * 1.15);
            blossoms.push({ p: [pd.x + Math.cos(a) * rr, T0 + yy, pd.z + Math.sin(a) * rr], s: 0.08 + (i % 3) * 0.014, c: pd.cols[i % pd.cols.length] });
          }
        });
        const bInst = makeInst(UNIT_SPH, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }), blossoms, court);
        if (bInst) { bInst.castShadow = false; }
      }

      // ── 6-3) 석굴 마애여래좌상 (v3.15.2) — 대표님 누끼 사진을 높이맵 입체 릴리프(앞면) + 화강암 바위 볼륨(뒷면)으로 닫은 3D 석굴 + 두툼한 화강암 암벽 셸 ──
      {
        const MG = {
          w: 8.761, h: 10.2, depthFront: 1.45, depthBack: 3.15,
          gx: -32.85, baseY: 10.5,                       // 실루엣 평면(world x) · 사진 밑변 높이
          haloU: 0.447, haloT: 0.46, haloR: 0.2232       // 사진 크롭 기준 광배(불꽃·연화 원형 부조) 중심·반지름 (H 대비)
        };
        const haloWY = MG.baseY + (1 - MG.haloT) * MG.h;
        const haloWZ = MAAE.cz + (MG.haloU - 0.5) * MG.w;
        MAAE.halo.x = -33.58; MAAE.halo.y = +haloWY.toFixed(3); MAAE.halo.z = +haloWZ.toFixed(3); MAAE.halo.r = +(MG.haloR * MG.h).toFixed(3);
        MAAE.buddha.x = -33.5; MAAE.buddha.z = +(MAAE.cz + (0.487 - 0.5) * MG.w).toFixed(2);
        const grotto = new THREE.Group(); grotto.name = 'maaeGrotto'; grotto.position.set(MG.gx, MG.baseY, MAAE.cz); grotto.rotation.y = -Math.PI / 2; court.add(grotto);
        const grottoInfo = { relief: false, front: null, back: null, haloRing: null, photo: false, normal: false, frontTris: 0, backTris: 0, haloZ: 0 };
        const grottoAsset = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
        const grottoLoader = new THREE.TextureLoader();

        // 야간·기원 때 사진 속 부처님·광배 영역만 따뜻하게 깨어나는 발광 마스크 (사진 UV와 1:1)
        const texGrottoEm = canvasTex(512, 596, (g, w, h) => {
          // v3.15.3 — 마스크를 대폭 낮춰(몸통 0.78→0.30 · 광배 0.92→0.58) 밤에도 조각 디테일(얼굴·미소·수인·옷주름)이 살아나게
          g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
          g.fillStyle = 'rgba(255,255,255,0.02)'; g.fillRect(0, 0, w, h);              // 은은한 바위 바탕 (달빛 틴트)
          // 부처님 몸 (얼굴 ~ 연화대좌) — 부드러운 세로 타원
          g.save(); g.translate(0.49 * w, 0.63 * h); g.scale(0.245 * w, 0.30 * h);
          const bg2 = g.createRadialGradient(0, 0, 0.05, 0, 0, 1);
          bg2.addColorStop(0, 'rgba(255,255,255,0.30)'); bg2.addColorStop(0.55, 'rgba(255,255,255,0.20)'); bg2.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = bg2; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
          // 광배 원반 (불꽃·연화 원형 부조) — 은은하게 가장 밝게
          const hx = MG.haloU * w, hy = MG.haloT * h, hr = MG.haloR * h * 1.05;
          const hg = g.createRadialGradient(hx, hy, hr * 0.06, hx, hy, hr * 1.42);
          hg.addColorStop(0, 'rgba(255,255,255,0.58)'); hg.addColorStop(0.42, 'rgba(255,255,255,0.46)');
          hg.addColorStop(0.66, 'rgba(255,255,255,0.30)'); hg.addColorStop(0.86, 'rgba(255,255,255,0.12)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = hg; g.beginPath(); g.arc(hx, hy, hr * 1.42, 0, Math.PI * 2); g.fill();
        });
        texGrottoEm.needsUpdate = true;

        // 앞면 재질 — 사진(투명 알파 매트 · 노멀맵 · 부처님/광배 발광 마스크)
        const photoMat = new THREE.MeshStandardMaterial({
          color: 0xffffff, roughness: 0.87, metalness: 0.02, envMapIntensity: 0.32,
          emissive: 0xffd6a2, emissiveMap: texGrottoEm, emissiveIntensity: 0.05,   // v3.15.3: 주황(0xffb45e) → 따뜻한 아이보리 금빛
          alphaTest: 0.46, alphaToCoverage: false, side: THREE.FrontSide
        });
        // 뒷면(화강암 바위 볼륨) 재질 — texDaboBoulder 타일 (uv 를 월드 미터로)
        const mGrottoBack = new THREE.MeshStandardMaterial({ map: texDaboBoulder, color: 0xb4ac9b, roughness: 0.96, metalness: 0.01, side: THREE.FrontSide });
        grottoLoader.load(grottoAsset('assets/maae-grotto-v3152.webp?v=3.18.3'), (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
          photoMat.map = tex; photoMat.needsUpdate = true; grottoInfo.photo = true;
        }, undefined, () => {});
        grottoLoader.load(grottoAsset('assets/maae-grotto-v3152-normal.webp?v=3.18.3'), (tex) => {
          tex.anisotropy = maxAniso; photoMat.normalMap = tex; photoMat.normalScale.set(1.05, 1.05); photoMat.needsUpdate = true; grottoInfo.normal = true;
        }, undefined, () => {});

        // 높이맵(R=앞면 깊이 · G=뒷면 두께 · B=돔 · A=마스크) → 닫힌 입체 메쉬 2장 (앞=사진 · 뒤=화강암 바위 볼륨)
        const buildGrottoRelief = (hm) => {
          const gw = hm.width, gh = hm.height, px = hm.data, n = gw * gh;
          const posF = new Float32Array(n * 3), posB = new Float32Array(n * 3), uvs = new Float32Array(n * 2), uvB = new Float32Array(n * 2);
          const al = new Float32Array(n);
          for (let j = 0; j < gh; j++) {
            const v = 1 - j / (gh - 1);
            for (let i = 0; i < gw; i++) {
              const k = j * gw + i, o = k * 4, u = i / (gw - 1);
              const x = (u - 0.5) * MG.w, y = v * MG.h;
              posF[k * 3] = x; posF[k * 3 + 1] = y; posF[k * 3 + 2] = (px[o] / 255) * MG.depthFront;
              posB[k * 3] = x; posB[k * 3 + 1] = y; posB[k * 3 + 2] = -(px[o + 1] / 255) * MG.depthBack - 0.03;
              uvs[k * 2] = u; uvs[k * 2 + 1] = v;
              uvB[k * 2] = x / 3.1 + 0.37; uvB[k * 2 + 1] = y / 3.1 + 0.11;
              al[k] = px[o + 3] / 255;
            }
          }
          const idxF = [], idxB = [];
          for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
            const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
            const mxA = Math.max(al[a], al[b], al[c], al[d]);
            if (mxA < 0.12) continue;
            idxF.push(a, c, b, b, c, d);                              // 앞면(+z) — 사진 (j 증가 = 아래쪽)
            if ((al[a] + al[b] + al[c] + al[d]) * 0.25 > 0.40) idxB.push(a, b, c, b, d, c);   // 뒷면(−z) — 바위 볼륨
          }
          const mk = (pos, idx, uvArr) => {
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
            g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
            return g;
          };
          return { front: mk(posF, idxF, uvs), back: mk(posB, idxB, uvB), idxF: idxF.length, idxB: idxB.length, hm };
        };

        // 금빛 광배 글로우 오버레이 — 사진 속 광배 원에 정확히 맞춘 원형 텍스처를 높이맵 위에 밀착시킨 곡면 메쉬
        const texGrottoHalo = canvasTex(512, 512, (g, w, h) => {
          const cx = w / 2, cy = h / 2, R = w / 2 - 2;
          g.clearRect(0, 0, w, h);
          const rg = g.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 0.94);
          rg.addColorStop(0, 'rgba(255,226,156,0.10)'); rg.addColorStop(0.6, 'rgba(255,206,120,0.13)');
          rg.addColorStop(0.86, 'rgba(255,190,92,0.10)'); rg.addColorStop(1, 'rgba(255,180,80,0)');
          g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R * 0.94, 0, Math.PI * 2); g.fill();
          // 24가닥 연화 광선
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            g.save(); g.translate(cx, cy); g.rotate(a);
            const gr = g.createLinearGradient(0, -R * 0.50, 0, -R * 0.93);
            gr.addColorStop(0, 'rgba(255,226,156,0)'); gr.addColorStop(0.5, 'rgba(255,222,144,0.55)'); gr.addColorStop(1, 'rgba(255,204,108,0)');
            g.fillStyle = gr; g.beginPath(); g.moveTo(-R * 0.032, -R * 0.50); g.lineTo(R * 0.032, -R * 0.50);
            g.lineTo(R * 0.072, -R * 0.93); g.lineTo(-R * 0.072, -R * 0.93); g.closePath(); g.fill(); g.restore();
          }
          // 금빛 고리 두 겹 + 가장자리 번짐
          g.strokeStyle = 'rgba(255,214,130,0.95)'; g.lineWidth = R * 0.038; g.beginPath(); g.arc(cx, cy, R * 0.94, 0, Math.PI * 2); g.stroke();
          g.strokeStyle = 'rgba(255,238,186,0.72)'; g.lineWidth = R * 0.016; g.beginPath(); g.arc(cx, cy, R * 0.80, 0, Math.PI * 2); g.stroke();
          g.strokeStyle = 'rgba(255,202,112,0.45)'; g.lineWidth = R * 0.012; g.beginPath(); g.arc(cx, cy, R * 0.60, 0, Math.PI * 2); g.stroke();
        });
        texGrottoHalo.needsUpdate = true;
        const haloRingMat = new THREE.MeshBasicMaterial({ map: texGrottoHalo, color: 0xffd488, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
        const haloRing = new THREE.Mesh(new THREE.BufferGeometry(), haloRingMat); haloRing.visible = false; haloRing.renderOrder = 4;
        const buildGrottoHalo = (hm) => {
          const gw = hm.width, gh = hm.height, px = hm.data;
          const rh = MAAE.halo.r / 0.94;                     // 오버레이 외곽 반지름 (캔버스 링 0.94R)
          const N = 22, pos = [], uvs = [], idx = [];
          const sampleF = (u, v) => {
            const i = Math.max(0, Math.min(gw - 1, Math.round(u * (gw - 1))));
            const j = Math.max(0, Math.min(gh - 1, Math.round((1 - v) * (gh - 1))));
            return px[(j * gw + i) * 4] / 255;
          };
          let zMax = 0;
          for (let jy = 0; jy <= N; jy++) for (let ix = 0; ix <= N; ix++) {
            const lx = (ix / N - 0.5) * 2 * rh, ly = (jy / N - 0.5) * 2 * rh;
            const u = (haloLocalX + lx) / MG.w + 0.5, v = (haloLocalY + ly) / MG.h;
            const fz = sampleF(u, v) * MG.depthFront;
            pos.push(lx, ly, fz + 0.06); uvs.push(ix / N, jy / N);
            if (ix > 0 && ix < N && jy > 0 && jy < N) zMax = Math.max(zMax, fz);
          }
          for (let jy = 0; jy < N; jy++) for (let ix = 0; ix < N; ix++) {
            const a = jy * (N + 1) + ix, b = a + 1, c = a + (N + 1), d = c + 1;
            idx.push(a, b, c, b, d, c);
          }
          const g3 = new THREE.BufferGeometry();
          g3.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g3.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
          g3.setIndex(idx); g3.computeVertexNormals();
          haloRing.geometry = g3;
          return zMax;
        };
        const haloLocalX = (MG.haloU - 0.5) * MG.w, haloLocalY = (1 - MG.haloT) * MG.h;
        grotto.add(haloRing);

        // 광배 뒤 은은한 빛 번짐 (가짜 업라이팅 · 스프라이트)
        const haloGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffd9a8, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        haloGlow.position.set(haloLocalX, haloLocalY, 0.5); haloGlow.scale.set(5.4, 5.4, 1); haloGlow.visible = false; grotto.add(haloGlow);

        // 높이맵 로드 전 임시 — 평면 사진 패널
        const flatG = new THREE.Mesh(new THREE.PlaneGeometry(MG.w, MG.h), photoMat);
        flatG.name = 'maaeFlatPhoto'; flatG.position.set(0, MG.h / 2, 0.02); grotto.add(flatG);

        const gHm = new Image();
        gHm.onload = () => {
          try {
            const cv = document.createElement('canvas');
            cv.width = gHm.naturalWidth || gHm.width; cv.height = gHm.naturalHeight || gHm.height;
            const g2 = cv.getContext('2d', { willReadFrequently: true });
            g2.drawImage(gHm, 0, 0);
            const R = buildGrottoRelief(g2.getImageData(0, 0, cv.width, cv.height));
            grotto.remove(flatG);
            const back = new THREE.Mesh(R.back, mGrottoBack); back.name = 'maaeGrottoBack'; back.castShadow = true; back.receiveShadow = true;
            const front = new THREE.Mesh(R.front, photoMat); front.name = 'maaeGrottoFront'; front.castShadow = true; front.receiveShadow = true;
            grotto.add(back, front);
            // 광배 글로우 오버레이를 릴리프 표면에 밀착
            const zMax = buildGrottoHalo(R.hm);
            haloRing.position.set(haloLocalX, haloLocalY, 0);
            haloRing.visible = true;
            haloGlow.position.set(haloLocalX, haloLocalY, zMax + 0.42);
            haloGlow.visible = true;
            grottoInfo.relief = true; grottoInfo.front = front; grottoInfo.back = back; grottoInfo.haloRing = haloRing;
            grottoInfo.frontTris = R.idxF / 3; grottoInfo.backTris = R.idxB / 3; grottoInfo.haloZ = +zMax.toFixed(2);
          } catch (e) { /* 실패 시 평면 사진 유지 */ }
        };
        gHm.onerror = () => {};
        gHm.src = grottoAsset('assets/maae-grotto-v3152-height.png?v=3.18.3');

        // 터치 판정용 — 석굴 부처님을 터치하면 기원 시트
        {
          const mHit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8.8, 7.6), lanternHitMat);
          mHit.position.set(-33.5, T0 + 4.4, MAAE.cz); mHit.userData = { kind: 'maae', id: 'maae' }; court.add(mHit); hitMeshes.push(mHit);
        }

        // ── 6-4) 화강암 암벽 셸 — 사진 바위 실루엣을 옆·뒤·위에서 감싸는 두툼한 3D 바위 (45°·뒷면에서 판자 티 방지) ──
        const mkBoulderGeo = (seed) => {
          const g = new THREE.SphereGeometry(1, 20, 14);
          const pa = g.attributes.position;
          for (let i = 0; i < pa.count; i++) {
            const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
            const n = 1 + 0.13 * Math.sin(2.3 * x + 1.9 * y + seed) * Math.cos(2.1 * z + seed * 1.7)
                        + 0.08 * Math.sin(3.9 * y + 3.1 * z + seed * 2.3)
                        + 0.05 * Math.sin(5.3 * x + 4.1 * y + seed * 0.6);
            pa.setXYZ(i, x * n, y * n * (y < 0 ? 0.9 : 1), z * n);
          }
          g.computeVertexNormals();
          return g;
        };
        const bGeos = [mkBoulderGeo(0.7), mkBoulderGeo(2.9), mkBoulderGeo(5.3)];
        const bMats = [mBoulder, mBoulderB, mBoulderMoss];
        // [x, y, z, sx, sy, sz, rotY, geoIdx, matIdx] — world 좌표 (x−: 정면/서쪽 · x+: 절벽 뒤/동쪽)
        const shellDefs = [
          // 뒤·왕관 바위 (석굴 뒤쪽 볼륨과 융합)
          [-29.7, 15.4, -48.2, 2.4, 3.3, 3.6, 0.4, 0, 0],
          [-29.3, 18.9, -49.5, 2.0, 1.9, 2.2, 1.1, 1, 1],
          [-29.4, 19.1, -46.7, 1.9, 1.8, 2.1, 2.0, 2, 0],
          [-29.9, 12.1, -51.6, 2.2, 2.6, 2.4, 0.7, 1, 0],
          [-29.8, 11.9, -44.9, 2.2, 2.6, 2.4, 0.2, 2, 0],
          // 남쪽(왼쪽) 옆구리 암벽
          [-31.7, 14.3, -53.5, 2.2, 3.0, 2.0, 0.9, 0, 1],
          [-31.4, 17.6, -52.6, 1.9, 2.0, 1.8, 1.5, 1, 0],
          [-32.2, 9.3, -53.1, 2.4, 3.5, 2.3, 0.5, 2, 0],
          [-31.2, 6.0, -54.6, 3.0, 4.1, 2.6, 2.2, 0, 1],
          // 북쪽(오른쪽) 옆구리 암벽
          [-31.7, 14.4, -43.0, 2.2, 3.1, 2.0, 1.7, 0, 0],
          [-31.4, 17.6, -43.9, 1.9, 2.0, 1.8, 0.8, 1, 1],
          [-32.2, 9.3, -43.4, 2.4, 3.5, 2.3, 2.2, 2, 0],
          [-31.2, 6.0, -41.8, 3.0, 4.1, 2.6, 0.4, 1, 0],
          // 아래 절벽 받침 (법당 단·광장 석판 아래쪽, 바다로 떨어지는 화강암 절벽)
          [-31.9, 7.8, -48.2, 2.6, 2.4, 4.2, 0.4, 0, 1],
          [-30.8, 4.6, -50.6, 3.0, 3.8, 3.4, 1.2, 1, 0],
          [-30.8, 4.6, -45.8, 3.0, 3.8, 3.4, 2.4, 2, 0],
          [-29.4, 3.8, -48.2, 3.4, 4.0, 4.6, 0.6, 0, 1],
          [-28.0, 6.5, -52.5, 2.8, 3.6, 3.2, 1.9, 1, 0],
          [-28.0, 6.5, -43.9, 2.8, 3.6, 3.2, 0.3, 2, 1]
        ];
        shellDefs.forEach(([x, y, z, sx, sy, sz, ry, gi, mi]) => {
          const m = new THREE.Mesh(bGeos[gi], bMats[mi]);
          m.position.set(x, y, z); m.scale.set(sx, sy, sz);
          m.rotation.set(0.14 * (((gi + mi) % 3) - 1), ry, 0.10 * (((gi * 2 + mi) % 3) - 1));
          m.castShadow = true; m.receiveShadow = true; court.add(m);
          // grotto 는 court(G) 소속 → world 좌표 배치를 위해 court 에 직접
        });
        // 바위 셸은 court(월드 그룹)에 직접 붙인다 (위 forEach 는 grotto.parent === court)
        // ── 하단 접지 — 석굴 바위 밑단을 제단 단(11.06m)·광장 석판(10.56m)에 빈틈없이 박는 화강암 기단 코어 + 앞 발치 바위 ──
        {
          const pg = new THREE.BoxGeometry(MG.w - 0.3, 1.7, 3.8);
          const uvA = pg.attributes.uv;
          for (let i = 0; i < uvA.count; i++) uvA.setXY(i, uvA.getX(i) * 2.6, uvA.getY(i) * 2.6);
          const core = new THREE.Mesh(pg, mGrottoBack);
          core.position.set(0, -0.65, -1.05); core.castShadow = true; core.receiveShadow = true; grotto.add(core);
          // 앞 발치 낮은 바위 3기 — 광장 석판 가장자리(−33.4 부근)와 바위 밑단 사이를 자연스럽게 이음
          [[-3.2, -0.06, 0.55, 1.7, 0.42, 0.72, 0.8, 1], [0.1, -0.02, 0.62, 1.9, 0.46, 0.78, 2.1, 0], [3.25, -0.06, 0.55, 1.7, 0.42, 0.72, 4.0, 2]].forEach(([lx, ly, lz, sx, sy, sz, ry, gi]) => {
            const m = new THREE.Mesh(bGeos[gi], bMats[gi]);
            m.position.set(lx, ly, lz); m.scale.set(sx, sy, sz); m.rotation.set(0, ry, 0);
            m.castShadow = true; m.receiveShadow = true; grotto.add(m);
          });
        }

        dabRig.haloMat = photoMat;                 // 사진 속 부처님·광배 발광 (기존 스냅샷 이름 유지)
        dabRig.haloGlow = haloGlow;
        dabRig.maaeBackMat = mGrottoBack;
        dabRig.maaePhotoMat = photoMat;
        dabRig.haloRingMat = haloRingMat;
        dabRig.haloRing = haloRing;
        dabRig.maaeInfo = grottoInfo;
      }
    }
    /* ══════════ 7) 오색 소원 리본 소나무 4그루 (바람에 살랑 · 터치하면 소원 안내) ══════════ */
    {
      const rcols = [0xe8483c, 0xff8fb0, 0xf7d046, 0x4fc3c9, 0x4a86e8, 0xf3ede0, 0x69c26a];
      D.ribbons.forEach((rb, ri) => {
        const tg = new THREE.Group(); tg.position.set(rb.x, 0, rb.z); tg.scale.setScalar(rb.s); G.add(tg);
        // 밑동 y — 산 지형(울타리·광장 밖) 높이를 따라
        tg.position.y = daboMeshHeight(rb.x, rb.z) - 0.25;
        // 구불구불한 소나무 줄기 (2단)
        const tr1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.1, 7), M.bark); tr1.position.set(0, 1.05, 0); tr1.rotation.z = 0.12; tg.add(tr1);
        const tr2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 1.7, 7), M.bark); tr2.position.set(-0.42, 2.7, 0.1); tr2.rotation.z = -0.32; tg.add(tr2);
        const tr3 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.3, 6), M.bark); tr3.position.set(0.3, 3.5, -0.1); tr3.rotation.z = 0.55; tg.add(tr3);
        // 구름처럼 납작한 잎 뭉치 (소나무 잎)
        const pads = [[-0.42, 4.1, 0.1, 1.55, 0.52, 1.3], [0.86, 3.9, -0.1, 1.05, 0.42, 0.95], [-1.25, 3.5, 0.2, 0.95, 0.4, 0.9], [0.15, 4.72, 0.05, 0.95, 0.4, 0.9], [-0.85, 4.55, -0.15, 0.72, 0.32, 0.7]];
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7a5a, roughness: 0.9, flatShading: true });
        pads.forEach(([px, py, pz, sx, sy, sz]) => { const m = new THREE.Mesh(UNIT_SPH, leafMat); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); m.castShadow = true; tg.add(m); });
        // 오색 소원 리본 · 목패 — 가지에 주렁주렁 매달려 바람에 살랑인다
        const sway = new THREE.Group(); sway.position.set(0, 3.9, 0); tg.add(sway);
        const ribGeo = new THREE.PlaneGeometry(0.16, 0.86);
        const ribMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide, emissive: 0x221a10, emissiveIntensity: 0.2 });
        const nR = 16;
        const rInst = new THREE.InstancedMesh(ribGeo, ribMat, nR);
        const rSeeds = [];
        for (let i = 0; i < nR; i++) {
          const a = (i / nR) * Math.PI * 2 + ri;
          const rr = 1.1 + (i % 4) * 0.28;
          const px = Math.cos(a) * rr, pz = Math.sin(a) * rr, py = -0.1 - (i % 5) * 0.16;
          rSeeds.push({ px, py, pz, ry: a + 0.4, ph: i * 0.9 + ri, len: 0.8 + (i % 3) * 0.2 });
          _col.set(rcols[i % rcols.length]); rInst.setColorAt(i, _col);
        }
        if (rInst.instanceColor) rInst.instanceColor.needsUpdate = true;
        rInst.frustumCulled = false; sway.add(rInst);
        // 목패 (작은 나무 패 6개)
        const tagMat = new THREE.MeshStandardMaterial({ color: 0xc89a5a, roughness: 0.8 });
        const tInst = new THREE.InstancedMesh(UNIT_BOX, tagMat, 6);
        for (let i = 0; i < 6; i++) { _p3.set(Math.cos(i * 1.05 + ri) * 1.5, -0.35 - (i % 3) * 0.2, Math.sin(i * 1.05 + ri) * 1.5); _q.set(0, 0, 0, 1); _s3.set(0.16, 0.26, 0.03); _m4.compose(_p3, _q, _s3); tInst.setMatrixAt(i, _m4); }
        tInst.instanceMatrix.needsUpdate = true; sway.add(tInst);
        tg.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
        dabRig.ribbons.push({ sway, inst: rInst, seeds: rSeeds, ri, ph: rb.ph });
        // 터치 판정용 (줄기+잎 전체를 덮는 원)
        const hit = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), lanternHitMat);
        hit.position.set(rb.x, tg.position.y + 3.2, rb.z); hit.scale.setScalar(rb.s * 0.95);
        hit.userData = { kind: 'ribbonpine', id: 'ribbon' + ri }; G.add(hit); hitMeshes.push(hit);
        dabRig.ribbonHits.push(hit);
      });
    }

    /* ══════════ 8) 야간 등록 — emissive 틴트(업라이팅) · 밤 분위기 ══════════ */
    regNightMat(mGranite, { kind: 'daboPagoda', nightI: 0.27, nightCol: new THREE.Color(0xffe0ba) });
    regNightMat(mGraniteD, { kind: 'daboPagodaD', nightI: 0.20, nightCol: new THREE.Color(0xffd9b0) });
    regNightMat(mGold, { kind: 'daboGold', nightI: 0.95, nightCol: new THREE.Color(0xffcf70) });
    regNightMat(mStone, { kind: 'daboStairs', nightI: 0.11, nightCol: new THREE.Color(0xffd8a8) });
    regNightMat(mStoneD, { kind: 'daboStairsD', nightI: 0.09, nightCol: new THREE.Color(0xffd0a0) });
    regNightMat(mWoodPost, { kind: 'daboPost', nightI: 0.20, nightCol: new THREE.Color(0xffc890) });
    regNightMat(mBronze, { kind: 'maaeBronze', nightI: 0.34, nightCol: new THREE.Color(0xffd09a) });
    regNightMat(mCandle, { kind: 'maaeCandle', nightI: 0.42, nightCol: new THREE.Color(0xffe8c6) });
    // v3.15.2 — 석굴 화강암 암벽 셸 · 바위 볼륨 (밤에는 달빛에 은은하게)
    regNightMat(mBoulder, { kind: 'maaeShell', nightI: 0.10, nightCol: new THREE.Color(0x9aa0b8) });
    regNightMat(mBoulderB, { kind: 'maaeShellB', nightI: 0.09, nightCol: new THREE.Color(0x939ab4) });
    regNightMat(mBoulderMoss, { kind: 'maaeShellC', nightI: 0.09, nightCol: new THREE.Color(0x8f98ac) });
    if (dabRig.maaeBackMat) regNightMat(dabRig.maaeBackMat, { kind: 'maaeBack', nightI: 0.09, nightCol: new THREE.Color(0x9aa0b8) });
    regNightMat(mRock, { kind: 'daboRock', nightI: 0.10, nightCol: new THREE.Color(0x8a90b0) });
    regNightMat(mRockDark, { kind: 'daboRockD', nightI: 0.06, nightCol: new THREE.Color(0x7a80a0) });
    regNightMat(mMoss, { kind: 'daboMoss', nightI: 0.09, nightCol: new THREE.Color(0x7f90a8) });
    regNightMat(dabRig.lanternDay.mat, { kind: 'daboLantern', nightI: 1.15, nightCol: new THREE.Color(0xffbe6a) });

    /* ── 이펙트 상태 + 조작 함수 ── */
    dabRig.maaePray = function () { dabRig.maaeT = 0; return true; };          // 기원 삼배 — 광배 금빛 점등 · 향 연기 · 보주 파동은 없음(마애불 전용)
    dabRig.maaePulse = function () { dabRig.maaeHot = 1; return true; };       // 삼배 한 번마다 광배가 더 밝게 물결
    dabRig.orbPulse = function () { dabRig.orbT = 0; return true; };           // 다보탑 앞 기원 — 보주에서 빛 파동 링 상승
    dabRig.tapdolLap = function (laps) {
      // 1·3·7바퀴 — 금빛 나선 고리 + 연꽃잎 상승
      dabRig.lapT = 0; dabRig.lapLap = laps;
      for (const lf of dabRig.lotusFl) lf.lift = 1;
      return true;
    };
    dabRig.setTapdol = function (on) { dabRig.tapOn = !!on; return dabRig.tapOn; };
  }
  nightLand.dabo = { beamMat: dabRig.beamMat, pools: dabRig.pools, padLens: dabRig.padLens, lanternGlow: dabRig.lanternGlow, lanternHalo: dabRig.lanternHalo, stepPool: dabRig.stepPool };

  /* ══════════ v3.15.3 — 들판(치유의 공원 잔디밭) 산책 동물 — 고양이 1 · 토끼 1 · 강아지 1 (정확히 총 3마리) ══════════
     대표님 요청 "들판에는 고양이 토끼 강아지 가 한마리씩 돌아다니게 보여줘, 너무많지않게"
     · 위치: 치유의 공원 둘레길(반지름 17.8m) 바깥의 탁 트인 잔디밭 — 연못 중심 반지름 19.7~27m 세 구역을 각자 산책
       (고양이 남동 · 토끼 남 · 강아지 북서) · 6점 순환로는 석등·정자·쉼터·나무·해안 절벽에서 최소 1.3m ~ 8m 여유
     · 새 PointLight 0개 · 그림자맵 대신 바닥 타원(가짜 그림자) · 정적 부위는 재질별로 합쳐 동물당 메시 10개 안팎 */
  const meadowRig = { frozen: false, list: [] };
  const meadowAnimals = meadowRig.list;
  {
    const S = new THREE.SphereGeometry(1, 12, 10);
    const CONE = new THREE.ConeGeometry(1, 1, 8);
    // 부드러운 바닥 그림자 텍스처 (검은 타원)
    const texBlob = canvasTex(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    const shadowMat = new THREE.MeshBasicMaterial({ map: texBlob, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false });
    const blobGeo = new THREE.CircleGeometry(1, 18);

    // 부위 조립 도구 (위치·회전·크기 지정 메시)
    const pt = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
      return m;
    };
    // 정적 부위를 재질별로 한 메시로 합친다 (드로우콜 절약)
    const mergeStatic = (parts) => {
      const byMat = new Map();
      for (const m of parts) { const a = byMat.get(m.material); if (a) a.push(m); else byMat.set(m.material, [m]); }
      const out = new THREE.Group();
      for (const [mat, arr] of byMat) {
        const pos = [], nor = [], idx = []; let off = 0;
        for (const m of arr) {
          m.updateMatrix();
          const g = m.geometry.clone(); g.applyMatrix4(m.matrix);
          const Pp = g.attributes.position.array, Nn = g.attributes.normal.array;
          for (let i = 0; i < Pp.length; i++) pos.push(Pp[i]);
          for (let i = 0; i < Nn.length; i++) nor.push(Nn[i]);
          if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) idx.push(I[i] + off); }
          else { const c = g.attributes.position.count; for (let i = 0; i < c; i++) idx.push(i + off); }
          off += g.attributes.position.count;
          g.dispose();
        }
        const bg = new THREE.BufferGeometry();
        bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        bg.setIndex(idx); bg.computeBoundingSphere();
        out.add(new THREE.Mesh(bg, mat));
      }
      return out;
    };
    const tube = (curvePts, radius, seg = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), seg, radius, 6, false);
    const legGeo = (rt, rb, h) => { const g = new THREE.CylinderGeometry(rt, rb, h, 8); g.translate(0, -h / 2, 0); return g; };

    const mkMat = (color, rough = 0.86) => new THREE.MeshStandardMaterial({ color, roughness: rough });
    const MAT = {
      catFur: mkMat(0xe8a45c), catStripe: mkMat(0xc27a34), catCream: mkMat(0xf8ead0), catPink: mkMat(0xf0a898), catEye: mkMat(0x2c2622, 0.35), catNose: mkMat(0xe9948a, 0.55),
      rbFur: mkMat(0xf3f0e9, 0.92), rbPink: mkMat(0xf0a6b4), rbEye: mkMat(0x2c2622, 0.35), rbNose: mkMat(0xec9aa6, 0.55),
      dogFur: mkMat(0xdba25c), dogCream: mkMat(0xf7ecd4), dogEar: mkMat(0xb97b3a), dogEye: mkMat(0x2c2622, 0.35), dogNose: mkMat(0x3a2c26, 0.5)
    };
    // 밤에도 은은히 보이게 (작은 달빛 틴트) — 낮에는 발광 0
    Object.values(MAT).forEach((m) => regNightMat(m, { kind: 'meadowAnimal', nightI: 0.16, nightCol: new THREE.Color(0xffe8cc) }));

    // ── 고양이 — 치즈 태비(주황 크림 + 진한 줄무늬 · 뾰족귀 · 살랑 꼬리) ──
    const buildCat = () => {
      const M = MAT;
      const grp = new THREE.Group(); grp.name = 'meadowCat';
      const body = new THREE.Group(); grp.add(body);
      body.add(mergeStatic([
        pt(S, M.catFur, 0, 0.235, -0.03, 0, 0, 0, 0.135, 0.135, 0.235),                 // 몸통
        pt(S, M.catStripe, 0, 0.24, -0.155, 0, 0, 0, 0.141, 0.141, 0.026),              // 등 줄무늬 1
        pt(S, M.catStripe, 0, 0.24, -0.065, 0, 0, 0, 0.143, 0.143, 0.026),              // 등 줄무늬 2
        pt(S, M.catStripe, 0, 0.24, 0.03, 0, 0, 0, 0.143, 0.143, 0.024),                // 등 줄무늬 3
        pt(S, M.catCream, 0, 0.215, 0.155, 0, 0, 0, 0.10, 0.10, 0.10),                  // 가슴 크림
        pt(S, M.catFur, 0, 0.40, 0.26, 0, 0, 0, 0.115, 0.105, 0.105),                   // 머리
        pt(S, M.catCream, 0, 0.372, 0.338, 0, 0, 0, 0.056, 0.044, 0.045),               // 입 주변 크림
        pt(CONE, M.catFur, -0.07, 0.488, 0.245, 0, 0, 0.26, 0.055, 0.10, 0.045),        // 왼 귀
        pt(CONE, M.catFur, 0.07, 0.488, 0.245, 0, 0, -0.26, 0.055, 0.10, 0.045),        // 오른 귀
        pt(CONE, M.catPink, -0.068, 0.482, 0.262, 0, 0, 0.26, 0.03, 0.062, 0.022),      // 귀 안쪽
        pt(CONE, M.catPink, 0.068, 0.482, 0.262, 0, 0, -0.26, 0.03, 0.062, 0.022),
        pt(S, M.catEye, -0.05, 0.415, 0.33, 0, 0, 0, 0.019, 0.021, 0.014),              // 눈
        pt(S, M.catEye, 0.05, 0.415, 0.33, 0, 0, 0, 0.019, 0.021, 0.014),
        pt(S, M.catNose, 0, 0.386, 0.374, 0, 0, 0, 0.015, 0.012, 0.012)                 // 코
      ]));
      const tailG = new THREE.Group(); tailG.position.set(0, 0.335, -0.235); body.add(tailG);
      tailG.add(new THREE.Mesh(tube([[0, 0, 0], [0, 0.06, -0.13], [0, 0.21, -0.18], [0, 0.33, -0.10], [0, 0.37, 0.02]], 0.026, 14), M.catFur));
      const legs = {
        fl: new THREE.Mesh(legGeo(0.034, 0.03, 0.172), M.catFur), fr: new THREE.Mesh(legGeo(0.034, 0.03, 0.172), M.catFur),
        hl: new THREE.Mesh(legGeo(0.038, 0.033, 0.172), M.catFur), hr: new THREE.Mesh(legGeo(0.038, 0.033, 0.172), M.catFur)
      };
      legs.fl.position.set(-0.072, 0.172, 0.135); legs.fr.position.set(0.072, 0.172, 0.135);
      legs.hl.position.set(-0.08, 0.172, -0.15); legs.hr.position.set(0.08, 0.172, -0.15);
      [legs.fl, legs.fr, legs.hl, legs.hr].forEach((l) => grp.add(l));
      return { grp, body, legs, tail: tailG, ears: null };
    };

    // ── 토끼 — 하얀 토끼(분홍 귀·코 · 긴 귀 쫑긋 · 폭신 꼬리) ──
    const buildRabbit = () => {
      const M = MAT;
      const grp = new THREE.Group(); grp.name = 'meadowRabbit';
      const body = new THREE.Group(); grp.add(body);
      body.add(mergeStatic([
        pt(S, M.rbFur, 0, 0.175, -0.02, 0, 0, 0, 0.118, 0.13, 0.175),                  // 몸통(둥근 엉덩이)
        pt(S, M.rbFur, 0, 0.295, 0.125, 0, 0, 0, 0.088, 0.086, 0.092),                 // 머리
        pt(S, M.rbFur, 0, 0.268, 0.195, 0, 0, 0, 0.045, 0.036, 0.04),                  // 입 주변
        pt(S, M.rbFur, 0, 0.215, -0.19, 0, 0, 0, 0.05, 0.05, 0.05),                    // 폭신 꼬리
        pt(S, M.rbEye, -0.045, 0.31, 0.192, 0, 0, 0, 0.015, 0.017, 0.012),             // 눈
        pt(S, M.rbEye, 0.045, 0.31, 0.192, 0, 0, 0, 0.015, 0.017, 0.012),
        pt(S, M.rbNose, 0, 0.288, 0.232, 0, 0, 0, 0.013, 0.011, 0.011),               // 코
        pt(S, M.rbFur, -0.05, 0.085, 0.115, 0.25, 0, 0, 0.026, 0.062, 0.028),           // 앞발
        pt(S, M.rbFur, 0.05, 0.085, 0.115, 0.25, 0, 0, 0.026, 0.062, 0.028)
      ]));
      const ears = [];
      [-1, 1].forEach((sd) => {
        const eg = new THREE.Group(); eg.position.set(sd * 0.038, 0.355, 0.115); body.add(eg);
        eg.add(mergeStatic([
          pt(S, M.rbFur, 0, 0.085, 0, 0, 0, 0, 0.031, 0.10, 0.02),
          pt(S, M.rbPink, 0, 0.085, 0.011, 0, 0, 0, 0.018, 0.078, 0.012)
        ]));
        eg.rotation.z = sd * -0.16; eg.rotation.x = -0.06;
        ears.push({ g: eg, baseZ: sd * -0.16, sd });
      });
      const legs = {
        hl: new THREE.Mesh(S, M.rbFur), hr: new THREE.Mesh(S, M.rbFur)
      };
      legs.hl.scale.set(0.042, 0.07, 0.088); legs.hr.scale.set(0.042, 0.07, 0.088);
      legs.hl.position.set(-0.088, 0.07, -0.055); legs.hr.position.set(0.088, 0.07, -0.055);
      grp.add(legs.hl, legs.hr);
      return { grp, body, legs, tail: null, ears };
    };

    // ── 강아지 — 진돗개·시바풍 황구(쫑긋 귀 · 말린 꼬리 · 크림 가슴) ──
    const buildDog = () => {
      const M = MAT;
      const grp = new THREE.Group(); grp.name = 'meadowDog';
      const body = new THREE.Group(); grp.add(body);
      body.add(mergeStatic([
        pt(S, M.dogFur, 0, 0.305, -0.02, 0, 0, 0, 0.13, 0.135, 0.245),                  // 몸통
        pt(S, M.dogCream, 0, 0.275, 0.15, 0, 0, 0, 0.10, 0.11, 0.12),                   // 가슴 크림
        pt(S, M.dogFur, 0, 0.47, 0.245, 0, 0, 0, 0.115, 0.108, 0.108),                  // 머리
        pt(S, M.dogCream, 0, 0.443, 0.345, 0, 0, 0, 0.056, 0.048, 0.075),               // 주둥이
        pt(S, M.dogNose, 0, 0.464, 0.416, 0, 0, 0, 0.021, 0.017, 0.015),               // 코
        pt(S, M.dogEye, -0.052, 0.493, 0.328, 0, 0, 0, 0.018, 0.02, 0.013),             // 눈
        pt(S, M.dogEye, 0.052, 0.493, 0.328, 0, 0, 0, 0.018, 0.02, 0.013),
        pt(CONE, M.dogEar, -0.088, 0.565, 0.225, -0.10, 0, 0.34, 0.052, 0.095, 0.036),   // 쫑긋 귀
        pt(CONE, M.dogEar, 0.088, 0.565, 0.225, -0.10, 0, -0.34, 0.052, 0.095, 0.036)
      ]));
      const tailG = new THREE.Group(); tailG.position.set(0, 0.385, -0.235); body.add(tailG);
      tailG.add(new THREE.Mesh(tube([[0, 0, 0], [0, 0.10, -0.075], [0, 0.19, -0.01], [0, 0.185, 0.085], [0, 0.145, 0.125]], 0.03, 12), M.dogFur));
      const legs = {
        fl: new THREE.Mesh(legGeo(0.04, 0.034, 0.215), M.dogFur), fr: new THREE.Mesh(legGeo(0.04, 0.034, 0.215), M.dogFur),
        hl: new THREE.Mesh(legGeo(0.044, 0.036, 0.215), M.dogFur), hr: new THREE.Mesh(legGeo(0.044, 0.036, 0.215), M.dogFur)
      };
      legs.fl.position.set(-0.075, 0.215, 0.145); legs.fr.position.set(0.075, 0.215, 0.145);
      legs.hl.position.set(-0.08, 0.215, -0.16); legs.hr.position.set(0.08, 0.215, -0.16);
      [legs.fl, legs.fr, legs.hl, legs.hr].forEach((l) => grp.add(l));
      return { grp, body, legs, tail: tailG, ears: null };
    };

    const DEFS = [
      { key: 'cat', ko: '고양이', build: buildCat, pts: [[-43.4, 15.6], [-44.4, 19.4], [-47.2, 21.6], [-49.4, 19.2], [-48.4, 16.6], [-46.4, 15.4]],
        speed: 0.62, cadence: 7.2, restAt: [1, 4], restDur: 3.8, hop: 0, shadow: [0.30, 0.44], seed: 0.7 },
      { key: 'rabbit', ko: '토끼', build: buildRabbit, pts: [[-65.6, 22.2], [-66.4, 25.4], [-69.2, 27.0], [-70.6, 25.0], [-69.9, 22.2], [-67.4, 21.3]],
        speed: 0.86, cadence: 9.4, restAt: [2, 5], restDur: 2.6, hop: 1, shadow: [0.22, 0.28], seed: 2.3 },
      { key: 'dog', ko: '강아지', build: buildDog, pts: [[-67.4, -17.6], [-68.0, -20.8], [-71.2, -22.4], [-73.8, -20.6], [-73.0, -17.2], [-70.3, -15.9]],
        speed: 0.80, cadence: 8.4, restAt: [0, 3], restDur: 3.2, hop: 0, shadow: [0.32, 0.46], seed: 4.1 }
    ];
    for (const D of DEFS) {
      const rig = D.build();
      root.add(rig.grp);
      const sh = new THREE.Mesh(blobGeo, shadowMat); sh.rotation.x = -Math.PI / 2; sh.scale.set(D.shadow[0], D.shadow[1], 1); sh.renderOrder = 1; root.add(sh);
      let meshCount = 0; rig.grp.traverse((o) => { if (o.isMesh) meshCount++; });
      const A = {
        key: D.key, ko: D.ko, pts: D.pts, speed: D.speed, cadence: D.cadence, restSet: new Set(D.restAt), restDur: D.restDur, hop: D.hop, seed: D.seed,
        rig, shadow: sh, shW: D.shadow[0], shL: D.shadow[1],
        x: D.pts[0][0], z: D.pts[0][1], rot: Math.atan2(D.pts[1][0] - D.pts[0][0], D.pts[1][1] - D.pts[0][1]),
        i: 1, wait: 0, phase: D.seed * 1.7, moveK: 0, sit: 0, meshCount
      };
      rig.grp.position.set(A.x, groundHeightAt(A.x, A.z), A.z); rig.grp.rotation.y = A.rot;
      sh.position.set(A.x, 0.025, A.z); sh.rotation.set(-Math.PI / 2, 0, A.rot);
      meadowAnimals.push(A);
    }
  }
  const _mAng = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  function updateMeadowAnimals(time, dt) {
    for (const A of meadowAnimals) {
      const R = A.rig;
      let walking = false;
      if (!meadowRig.frozen) {
        if (A.wait > 0) {
          A.wait -= dt;
          if (A.wait <= 0) A.i = (A.i + 1) % A.pts.length;
        } else {
          const tp = A.pts[A.i];
          const dx = tp[0] - A.x, dz = tp[1] - A.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.14) {
            if (A.restSet.has(A.i)) A.wait = A.restDur;
            else A.i = (A.i + 1) % A.pts.length;
          } else {
            const want = Math.atan2(dx, dz);
            A.rot += _mAng(want, A.rot) * Math.min(1, dt * 3.6);
            const st = Math.min(dist, A.speed * dt);
            A.x += (dx / dist) * st; A.z += (dz / dist) * st;
            A.phase += dt * A.cadence;
            walking = true;
          }
        }
      }
      A.moveK += ((walking ? 1 : 0) - A.moveK) * Math.min(1, dt * 7);
      A.sit += ((A.wait > 0 ? 1 : 0) - A.sit) * Math.min(1, dt * 4.5);
      const mk = A.moveK, sit = A.sit, seed = A.seed, ph = A.phase;
      const gy = groundHeightAt(A.x, A.z);
      const hopY = A.hop ? Math.abs(Math.sin(ph)) * 0.105 * mk : 0;
      R.grp.position.set(A.x, gy + hopY, A.z);
      R.grp.rotation.y = A.rot;
      const shk = A.hop ? 1 - 0.30 * Math.min(1, hopY / 0.105) : 1;
      A.shadow.position.set(A.x, gy + 0.025, A.z);
      A.shadow.rotation.set(-Math.PI / 2, 0, A.rot);
      A.shadow.scale.set(A.shW * shk, A.shL * shk, 1);
      if (A.key === 'rabbit') {
        // 토끼 — 퐁당퐁당 깡충뛰기 · 긴 귀가 따라 흔들리고, 멈추면 귀를 쫑긋하며 냄새를 맡는다
        const hop = Math.abs(Math.sin(ph));
        R.body.rotation.x = -0.15 * Math.sin(ph * 2) * mk + 0.03 * Math.sin(time * 5.5 + seed) * (1 - mk) + 0.10 * sit;
        R.body.position.y = 0.004 * Math.sin(time * 5 + seed) * (1 - mk) - 0.010 * sit;
        R.legs.hl.rotation.x = 0.55 * Math.sin(ph) * mk + 0.25 * sit;
        R.legs.hr.rotation.x = 0.55 * Math.sin(ph) * mk + 0.25 * sit;
        for (const E of R.ears) {
          const tw = Math.sin(time * 2.1 + seed + E.sd * 1.3) * 0.045 * (1 - mk);
          E.g.rotation.z = E.baseZ + tw + 0.04 * hop * mk * E.sd;
          E.g.rotation.x = -0.06 - 0.22 * hop * mk + 0.05 * Math.sin(ph * 2) * mk;
        }
      } else {
        // 고양이 · 강아지 — 네 발 걷기 · 멈추면(휴식) 앞다리 곧게 뒷다리 접고 앉는다
        const sw = Math.sin(ph) * mk * 0.55;
        const fold = 1 - 0.58 * sit;
        R.legs.fl.rotation.x = sw + 0.28 * sit;
        R.legs.fr.rotation.x = -sw + 0.28 * sit;
        R.legs.hl.rotation.x = -sw + 0.95 * sit;
        R.legs.hr.rotation.x = sw + 0.95 * sit;
        R.legs.hl.scale.y = fold; R.legs.hr.scale.y = fold;
        R.body.rotation.x = -0.40 * sit + 0.012 * Math.sin(ph * 2) * mk;
        R.body.position.y = 0.010 * Math.abs(Math.sin(ph)) * mk - 0.012 * sit;
        R.body.position.z = 0.02 * sit;
        if (R.tail) {
          if (A.key === 'dog') {
            // 강아지 — 신난 듯 말린 꼬리를 좌우로 부른다
            R.tail.rotation.y = Math.sin(time * 8.5 + seed) * (0.40 + 0.15 * sit);
            R.tail.rotation.z = Math.sin(time * 4.2 + seed) * 0.08;
          } else {
            // 고양이 — 꼬리를 천천히 살랑 · 앉으면 몸 옆으로 감는다
            R.tail.rotation.y = 1.15 * sit + Math.sin(time * 1.5 + seed) * 0.22 * (1 - 0.5 * sit);
            R.tail.rotation.z = Math.sin(time * 1.1 + seed * 1.3) * 0.10;
          }
        }
      }
    }
  }

  /* ══════════ v3.18.0 — 해상 돌다리 · 바다 광장 (야간 등록 · 공개 API · 업데이트) ══════════ */
  let updateSea = () => {};
  let seaApi = null;

  /* ══════════════════════════════════════════════════════════════════════
     v3.18.0 — 해상 돌다리 · 바다 광장 (일주문 너머 바다 방향)
     · 일주문 앞 돌마당(25.3~29.9) → 넓고 긴 화강암 해상 돌다리(29.9~74.0 · 폭 7.9m)
       → 바다 위 원형 석조 광장(중심 0,92 · 반지름 18.5m)
     · 중앙 해수관음대불 · 달마대사 동상 · 하얀 돌등대 (v3.18.3: 거북이 → 달마대사 · 대불 은은한 상향 조명)
     · 복채 점사각(왼쪽) · 소원 목패 난간 & 바다 복전함(오른쪽) · 파도 명상 데크(바다 끝)
     · 새 PointLight 0개 — emissive 재질 + 가산(additive) 빛 웅덩이/후광/빛줄기만 쓴다.
     ══════════════════════════════════════════════════════════════════════ */
  const seaRig = {
    mats: { stone: [], dark: [], cap: [], wood: [], lanternWin: [], fence: [], gold: [], jade: [], white: [], glass: [], misc: [] },
    glows: [],            // { mat, night, day } — applyNightLand 에서 밤에만 켜는 가산 광
    spin: null,           // 등대 회전 빛줄기 그룹
    spinSpeed: 0.32,
    pulse: 0,             // 달마대사 덕담 펄스
    buddhaPulse: 0,       // 해수관음대불 합장 기원 펄스 (금빛 후광 번짐)
    dharmaHalo: null, dharmaRingMat: null, buddhaHalo: null, lampGlow: null,
    upBeamMats: [],       // v3.18.3 — 대불 상향 투광 빔 재질(가산) · 밤/날씨 보정에 쓴다
    wetK: 0,              // v3.18.3 — 현재 기후(비·눈·안개) 정도 (updateWeather 에서 갱신)
    nightK: 0,            // v3.18.1 — 현재 밤 정도(0~1) · 후광 발광을 밤에만 켜기 위해 보관
    lampCore: null, lampDay: null, lampNight: null,
    info: {}
  };
  {
    const S = SEA, P = S.plaza, BR = S.bridge, AP = S.apron, DK = S.deck;
    const seaGroup = new THREE.Group();
    seaGroup.name = 'seaPlaza';
    root.add(seaGroup);
    seaRig.group = seaGroup;

    const assetUrl = (p) => { try { return new URL(p, document.baseURI).href; } catch (e) { return './' + p; } };
    const texLoader = new THREE.TextureLoader();
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });

    const pushMat = (kind, m) => { seaRig.mats[kind].push(m); return m; };
    const mkStone = (rx, ry, color = 0xe9e4d8) => {
      const t = texStone.clone(); t.needsUpdate = true;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = maxAniso;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.94, color });
    };
    const mkWood = (rx, ry, color = 0xffffff) => {
      const t = texWood.clone(); t.needsUpdate = true;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = maxAniso;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.84, color });
    };
    const stoneMat = pushMat('stone', mkStone(3.2, 18, 0xe4dfd2));    const apronMat = pushMat('stone', mkStone(3.2, 2.0, 0xe6e1d4));
    const plazaMat = pushMat('stone', mkStone(11, 11, 0xe9e4d7));
    const pierMat = pushMat('dark', mkStone(2.4, 6, 0xa9a08c));
    const stonePlain = pushMat('stone', new THREE.MeshStandardMaterial({ color: 0xc5bdaa, roughness: 0.95 }));
    const stoneCap = pushMat('cap', new THREE.MeshStandardMaterial({ color: 0xd8d1c0, roughness: 0.92 }));
    const stoneDark = pushMat('dark', new THREE.MeshStandardMaterial({ color: 0x958d7c, roughness: 0.95 }));
    const woodDeckMat = pushMat('wood', mkWood(3.4, 5.2, 0xd6b283));
    const woodRackMat = pushMat('wood', mkWood(1, 1, 0xb9885a));
    const woodPlaqueMat = pushMat('wood', mkWood(1, 1, 0xe2c08c));
    const woodPostMat = pushMat('wood', new THREE.MeshStandardMaterial({ color: 0x6b4526, roughness: 0.85 }));
    // 밤에 밝아지는 등불 창호(한지 느낌) — 낮에는 은은, 밤에는 환하게
    const lanternWinMat = pushMat('lanternWin', new THREE.MeshStandardMaterial({ color: 0xfff0cc, roughness: 0.55, emissive: 0xffb85e, emissiveIntensity: 0.42 }));
    const lanternRedMat = pushMat('lanternWin', new THREE.MeshStandardMaterial({ color: 0xffb9a0, roughness: 0.55, emissive: 0xff6a4a, emissiveIntensity: 0.42 }));
    const lanternBlueMat = pushMat('lanternWin', new THREE.MeshStandardMaterial({ color: 0xa9dcff, roughness: 0.55, emissive: 0x4f9cff, emissiveIntensity: 0.42 }));
    // 금동 · 청동 · 백옥
    const goldMat = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0xdaa64a, metalness: 0.82, roughness: 0.34, emissive: 0x4a2f08, emissiveIntensity: 0.30, envMapIntensity: 0.95 }));
    const goldLight = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0xf2cf80, metalness: 0.74, roughness: 0.30, emissive: 0x6a4710, emissiveIntensity: 0.34, envMapIntensity: 0.95 }));
    const goldDark = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0xa97c30, metalness: 0.78, roughness: 0.42, emissive: 0x33200a, emissiveIntensity: 0.26 }));
    const jadeMat = pushMat('jade', new THREE.MeshStandardMaterial({ color: 0xf1eee2, roughness: 0.46, metalness: 0.06, emissive: 0x2c2a24, emissiveIntensity: 0.16, envMapIntensity: 0.55 }));
    const jadeDark = pushMat('jade', new THREE.MeshStandardMaterial({ color: 0xd3cebc, roughness: 0.52, metalness: 0.05, emissive: 0x26241e, emissiveIntensity: 0.14 }));
    const whiteMat = pushMat('white', new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.88 }));
    const ironMat = pushMat('misc', new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.5, metalness: 0.7, emissive: 0x0a0c10, emissiveIntensity: 0.2 }));
    const tealMat = pushMat('misc', new THREE.MeshStandardMaterial({ color: 0x2f5d6b, roughness: 0.7 }));

    /* ── 가산(additive) 광 공용 텍스처 ── */
    const texSeaPool = canvasTex(128, 128, (c) => {
      const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,250,235,0.95)');
      gr.addColorStop(0.32, 'rgba(255,228,176,0.55)');
      gr.addColorStop(0.68, 'rgba(255,202,124,0.17)');
      gr.addColorStop(1, 'rgba(255,190,100,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    });
    const texSeaRing = canvasTex(256, 256, (c) => {
      const gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.52, 'rgba(255,255,255,0)');
      gr.addColorStop(0.66, 'rgba(255,238,196,0.42)');
      gr.addColorStop(0.80, 'rgba(255,244,214,0.95)');
      gr.addColorStop(0.91, 'rgba(255,216,152,0.30)');
      gr.addColorStop(1, 'rgba(255,214,150,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    });
    const texDeckLine = canvasTex(64, 256, (c) => {
      const gr = c.createLinearGradient(0, 0, 64, 0);
      gr.addColorStop(0, 'rgba(255,214,150,0)'); gr.addColorStop(0.5, 'rgba(255,236,200,0.95)'); gr.addColorStop(1, 'rgba(255,214,150,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 64, 256);
      const gv = c.createLinearGradient(0, 0, 0, 256);
      gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.12, 'rgba(0,0,0,0.0)'); gv.addColorStop(0.2, 'rgba(0,0,0,0.85)'); gv.addColorStop(0.8, 'rgba(0,0,0,0.85)'); gv.addColorStop(0.88, 'rgba(0,0,0,0)'); gv.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = gv; c.fillRect(0, 0, 64, 256);
      c.globalCompositeOperation = 'source-over';
    }, 1, 1);

    const addGlow = (mat, night, day = 0) => { mat.opacity = day; seaRig.glows.push({ mat, night, day }); return mat; };
    const poolMat = addGlow(new THREE.MeshBasicMaterial({ map: texSeaPool, color: 0xffc070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 0.5);
    const ringMat = addGlow(new THREE.MeshBasicMaterial({ map: texSeaRing, color: 0xffd28c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 0.72);
    const deckLineMat = addGlow(new THREE.MeshBasicMaterial({ map: texDeckLine, color: 0xffc67a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide }), 0.5);
    // 등불 빛망울 — Points 1콜 (다리 석등 · 광장 석등 · 초롱 · 등대 · 대불 후광)
    const lampPts = [];
    const addLampPt = (x, y, z) => lampPts.push(x, y, z);

    /* ── 소원 목패 글씨 텍스처 (개별 목패용) ── */
    const texWishBoard = (txt) => canvasTex(256, 320, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#e9c896'); bg.addColorStop(0.5, '#dcb47c'); bg.addColorStop(1, '#c99c62');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(110,70,30,0.5)'; g.lineWidth = 3;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 26 + i * 52); g.bezierCurveTo(80, 18 + i * 52, 170, 36 + i * 52, w, 26 + i * 52); g.stroke(); }
      g.strokeStyle = '#7a4a1c'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#3a1e08'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const chars = String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 14);
      // 두 줄로 나눠 크게
      const half = Math.ceil(chars.length / 2);
      const l1 = chars.slice(0, half), l2 = chars.slice(half);
      let size = 76;
      g.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`;
      while ((g.measureText(l1).width > w - 44 || g.measureText(l2).width > w - 44) && size > 22) { size -= 4; g.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`; }
      g.fillText(l1, w / 2, l2 ? h * 0.36 : h * 0.5);
      if (l2) g.fillText(l2, w / 2, h * 0.66);
    });

    /* ── 다리 중앙 연꽃 인레이 띠 텍스처 ── */
    const texBridgeStrip = canvasTex(128, 512, (g, w, h) => {
      g.fillStyle = '#8a8270'; g.fillRect(0, 0, w, h);
      const sh = g.createLinearGradient(0, 0, w, 0);
      sh.addColorStop(0, 'rgba(0,0,0,0.30)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.10)'); sh.addColorStop(1, 'rgba(0,0,0,0.30)');
      g.fillStyle = sh; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c79a4a'; g.fillRect(3, 0, 4, h); g.fillRect(w - 7, 0, 4, h);
      // 가운데 연꽃 문양
      g.save(); g.translate(w / 2, h / 2);
      g.strokeStyle = '#e7c47c'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 8; i++) {
        g.save(); g.rotate((i / 8) * Math.PI * 2);
        g.fillStyle = 'rgba(244,226,188,0.9)'; g.beginPath();
        g.moveTo(8, 0); g.bezierCurveTo(18, -12, 34, -9, 40, 0); g.bezierCurveTo(34, 9, 18, 12, 8, 0); g.fill();
        g.restore();
      }
      g.fillStyle = '#e7c47c'; g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill();
      g.restore();
      // 위아래 잔물결
      g.strokeStyle = 'rgba(231,196,124,0.75)'; g.lineWidth = 3;
      [18, h - 18].forEach((yy) => {
        g.beginPath();
        for (let x = 10; x <= w - 10; x += 2) { const y = yy + Math.sin(x * 0.22) * 4; if (x === 10) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
      });
    }, 1, 1);

    /* ── 중앙 해상 나침반 인레이 (연꽃 · 태극 · 팔괘 · 팔방 나침반) ── */
    const texSeaCompass = canvasTex(1024, 1024, (g, w, h) => {
      const cx = w / 2, cy = h / 2, R = w / 2 - 4;
      g.clearRect(0, 0, w, h);
      const bg = g.createRadialGradient(cx, cy, 20, cx, cy, R);
      bg.addColorStop(0, '#e7e0cf'); bg.addColorStop(0.7, '#d8cfba'); bg.addColorStop(1, '#c2b8a2');
      g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      // 바깥 테두리 짙은 석재 띠 + 금빛 선
      g.lineWidth = 30; g.strokeStyle = '#6f6656'; g.beginPath(); g.arc(cx, cy, R - 20, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 6; g.strokeStyle = '#c79a4a'; g.beginPath(); g.arc(cx, cy, R - 40, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(cx, cy, R - 64, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        g.fillStyle = '#e3b862'; g.beginPath(); g.arc(cx + Math.cos(a) * (R - 20), cy + Math.sin(a) * (R - 20), 5.5, 0, Math.PI * 2); g.fill();
      }
      // 연꽃잎 띠 (r 206~322)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        g.save(); g.translate(cx, cy); g.rotate(a);
        const pg = g.createLinearGradient(205, 0, 322, 0);
        pg.addColorStop(0, '#e6c6c0'); pg.addColorStop(0.6, '#f6e7e0'); pg.addColorStop(1, '#fff8f0');
        g.fillStyle = pg; g.strokeStyle = '#a8675a'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(205, 0);
        g.bezierCurveTo(235, -46, 292, -36, 322, 0);
        g.bezierCurveTo(292, 36, 235, 46, 205, 0);
        g.fill(); g.stroke();
        g.strokeStyle = 'rgba(168,103,90,0.5)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(212, 0); g.lineTo(302, 0); g.stroke();
        g.restore();
        g.save(); g.translate(cx, cy); g.rotate(a + Math.PI / 16);
        g.fillStyle = '#ead4cc'; g.strokeStyle = '#b07d6e'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(238, 0); g.bezierCurveTo(256, -27, 286, -21, 304, 0); g.bezierCurveTo(286, 21, 256, 27, 238, 0); g.fill(); g.stroke();
        g.restore();
      }
      // 팔괘 막대 (r 172~200)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        g.save(); g.translate(cx, cy); g.rotate(a);
        for (let k = 0; k < 3; k++) {
          const rr = 172 + k * 10; const broken = ((i * 5 + k * 3 + 1) >> 1) % 3 === 0;
          g.fillStyle = '#4e5a63';
          if (broken) { g.fillRect(rr, -25, 6, 21); g.fillRect(rr, 4, 6, 21); } else g.fillRect(rr, -25, 6, 50);
        }
        g.restore();
      }
      // 중심 태극
      const tr = 130;
      g.save(); g.beginPath(); g.arc(cx, cy, tr, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#c5412f'; g.fillRect(cx - tr, cy - tr, tr * 2, tr * 2);
      g.fillStyle = '#2d5f8c';
      g.beginPath(); g.arc(cx, cy, tr, 0, Math.PI); g.fill();
      g.beginPath(); g.arc(cx, cy - tr / 2, tr / 2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c5412f'; g.beginPath(); g.arc(cx, cy + tr / 2, tr / 2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2d5f8c'; g.beginPath(); g.arc(cx, cy - tr / 2, tr / 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c5412f'; g.beginPath(); g.arc(cx, cy + tr / 2, tr / 6, 0, Math.PI * 2); g.fill();
      g.restore();
      g.lineWidth = 8; g.strokeStyle = '#c79a4a'; g.beginPath(); g.arc(cx, cy, tr + 4, 0, Math.PI * 2); g.stroke();
      // 8방 나침반 별 (r 322~438)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const long = i % 2 === 0;
        const tip = long ? 438 : 394, base = 322, hw = long ? 24 : 16;
        g.save(); g.translate(cx, cy); g.rotate(a);
        g.fillStyle = long ? '#f6efd9' : '#e8e0cb'; g.strokeStyle = '#6e5a36'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(tip, 0); g.lineTo(base, hw); g.lineTo(base, 0); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = long ? '#3f6c86' : '#6c8794';
        g.beginPath(); g.moveTo(tip, 0); g.lineTo(base, -hw); g.lineTo(base, 0); g.closePath(); g.fill(); g.stroke();
        g.restore();
      }
      g.fillStyle = '#e3b862'; g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.fill();
    });
    texSeaCompass.anisotropy = maxAniso;
    seaRig.mats.compassMat = new THREE.MeshStandardMaterial({ map: texSeaCompass, roughness: 0.60, metalness: 0.06, emissive: 0x000000, emissiveMap: texSeaCompass, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

    /* ══════════ 공용 헬퍼: 바위 인스턴스 · 나무 안내판 (아래 블록 전체에서 쓴다) ══════════ */
    function ropeRepeatMat() { return pushMat('wood', new THREE.MeshStandardMaterial({ color: 0xc9b184, roughness: 0.9 })); }
    function makeSeaSign(parent, x, z, rotY, lines, baseY = 0, scale = 1) {
      const g = new THREE.Group(); g.position.set(x, baseY, z); g.rotation.y = rotY; g.scale.setScalar(scale);
      put(g, new THREE.BoxGeometry(0.13, 2.1, 0.13), woodPostMat, 0, 1.05, 0);
      lines.forEach((txt, i) => {
        const tex = canvasTex(512, 128, (c, w, h) => {
          c.fillStyle = '#f2dcaa'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#7a4a16'; c.lineWidth = 9; c.strokeRect(5, 5, w - 10, h - 10);
          c.fillStyle = '#3a2306'; c.textAlign = 'center'; c.textBaseline = 'middle';
          let size = 62; c.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`;
          while (c.measureText(txt).width > w - 46 && size > 22) { size -= 3; c.font = `900 ${size}px "TempleSerif", "Noto Serif KR", serif`; }
          c.fillText(txt, w / 2, h / 2 + 3);
        });
        const bm = pushMat('misc', new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, emissive: 0x000000, emissiveMap: tex, emissiveIntensity: 0 }));
        const board = put(g, new THREE.BoxGeometry(1.5, 0.36, 0.06), bm, 0, 1.86 - i * 0.42, 0.09);
        board.castShadow = true;
      });
      parent.add(g);
      return g;
    }

    /* ══════════ 1) 일주문 앞 돌마당 (다리 어귀) ══════════ */
    {
      const ap = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.4, AP.z1 - AP.z0), apronMat);
      ap.position.set(0, -0.2, (AP.z0 + AP.z1) / 2); ap.receiveShadow = true; seaGroup.add(ap);
      [-1, 1].forEach((sx) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, AP.z1 - AP.z0), stonePlain);
        curb.position.set(sx * 3.86, -0.02, (AP.z0 + AP.z1) / 2); curb.receiveShadow = true; seaGroup.add(curb);
      });
    }

    /* ══════════ 2) 해상 돌다리 — 상판 · 연꽃 인레이 · 난간 · 석등 · 교각 · 목패/자물쇠 ══════════ */
    const bridgeLen = BR.z1 - BR.z0, bridgeMidZ = (BR.z0 + BR.z1) / 2;
    {
      const deckM = new THREE.Mesh(new THREE.BoxGeometry(BR.outerHalf * 2, 0.5, bridgeLen), stoneMat);
      deckM.position.set(0, -0.25, bridgeMidZ); deckM.receiveShadow = true; seaGroup.add(deckM);
      // 중앙 연꽃 인레이 띠
      const stripTex = texBridgeStrip.clone(); stripTex.needsUpdate = true;
      stripTex.wrapS = stripTex.wrapT = THREE.RepeatWrapping; stripTex.repeat.set(1, bridgeLen / 5.0);
      const stripMat = pushMat('dark', new THREE.MeshStandardMaterial({ map: stripTex, roughness: 0.72, emissiveMap: stripTex, emissive: 0x000000, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      seaRig.mats.inlayMat = stripMat;
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.9, bridgeLen - 0.2), stripMat);
      strip.rotation.x = -Math.PI / 2; strip.position.set(0, 0.014, bridgeMidZ); seaGroup.add(strip);
      // 좌우 난간 벽 · 상단 캡 · 바닥 이음 턱
      [-1, 1].forEach((sx) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.82, bridgeLen), stonePlain);
        wall.position.set(sx * (BR.outerHalf - 0.275), 0.41, bridgeMidZ); wall.castShadow = true; wall.receiveShadow = true; seaGroup.add(wall);
        const trims = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.09, bridgeLen), stoneDark);
        trims.position.set(sx * (BR.outerHalf - 0.275), 0.045, bridgeMidZ); seaGroup.add(trims);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, bridgeLen), stoneCap);
        cap.position.set(sx * (BR.outerHalf - 0.27), 0.88, bridgeMidZ); seaGroup.add(cap);
      });
    }
    // 난간 기둥 10쌍 + 기둥 위 연꽃 봉오리
    const bPostZ = [];
    for (let i = 0; i <= 9; i++) bPostZ.push(BR.z0 + 0.2 + i * (bridgeLen - 0.4) / 9);
    {
      const posts = [];
      bPostZ.forEach((z) => [-1, 1].forEach((sx) => posts.push({ p: [sx * (BR.outerHalf - 0.275), 0.62, z] })));
      makeInst(new THREE.BoxGeometry(0.84, 1.24, 0.84), stonePlain, posts, seaGroup);
      makeInst(new THREE.ConeGeometry(0.66, 0.36, 4), stoneCap, posts.map((it) => ({ p: [it.p[0], 1.42, it.p[2]], r: [0, Math.PI / 4, 0] })), seaGroup);
      makeInst(new THREE.SphereGeometry(1, 10, 8), goldMat, posts.map((it) => ({ p: [it.p[0], 1.68, it.p[2]], s: [0.13, 0.17, 0.13] })), seaGroup);
    }
    // 다리 석등 10기 (기둥 위 · 2칸마다) — [x, y0, z]
    const bLanterns = [];
    [0, 2, 4, 6, 8].forEach((i) => [-1, 1].forEach((sx) => bLanterns.push([sx * (BR.outerHalf - 0.275), 1.60, bPostZ[i]])));
    const buildLanternParts = (list, y0Abs) => {
      // list: [x, y0, z] — 석등 부품을 인스턴스로 모아 그린다 (11개 파츠 = 인스턴스 콜 절약)
      const ped = [], band1 = [], band2 = [], win = [], roof = [], fin = [];
      list.forEach(([x, y0, z]) => {
        ped.push({ p: [x, y0 + 0.13, z], s: [1, 1, 1] });          // UNIT_CYL (r1) → 스케일은 별도 지오메트리로
        band1.push({ p: [x, y0 + 0.27, z] });
        band2.push({ p: [x, y0 + 0.755, z] });
        win.push({ p: [x, y0 + 0.51, z] });
        roof.push({ p: [x, y0 + 0.94, z], r: [0, Math.PI / 4, 0] });
        fin.push({ p: [x, y0 + 1.14, z] });
      });
      makeInst(new THREE.CylinderGeometry(0.17, 0.24, 0.26, 10), stonePlain, ped, seaGroup);
      makeInst(new THREE.BoxGeometry(0.54, 0.07, 0.54), stoneDark, band1, seaGroup);
      makeInst(new THREE.BoxGeometry(0.54, 0.07, 0.54), stoneDark, band2, seaGroup);
      makeInst(new THREE.BoxGeometry(0.43, 0.45, 0.43), lanternWinMat, win, seaGroup);
      makeInst(new THREE.ConeGeometry(0.64, 0.33, 4), stoneCap, roof, seaGroup);
      makeInst(new THREE.SphereGeometry(0.1, 10, 8), goldMat, fin, seaGroup);
    };
    buildLanternParts(bLanterns);
    bLanterns.forEach(([x, y0, z]) => addLampPt(x, y0 + 0.52, z));
    // 다리 교각 6기 — 바다 밑(SEA_Y)에서 상판까지
    {
      const bodies = [], caps = [], collars = [];
      for (let i = 0; i < 6; i++) {
        const z = BR.z0 + 4.6 + i * 6.96;
        bodies.push({ p: [0, (SEA_Y - 1.2 - 0.9) / 2, z], s: [5.2, (-0.9) - (SEA_Y - 1.2), 1.5] });
        caps.push({ p: [0, -0.70, z], s: [6.9, 0.42, 2.2] });
        collars.push({ p: [0, -1.15, z], s: [6.0, 0.5, 1.85] });
      }
      makeInst(UNIT_BOX, pierMat, bodies, seaGroup);
      makeInst(UNIT_BOX, stoneCap, caps, seaGroup);
      makeInst(UNIT_BOX, stoneDark, collars, seaGroup);
    }
    // 다리 난간 목패 · 자물쇠 장식 (인스턴스) — 클릭하면 소원 목패로 이어진다
    {
      const plaques = [], locks = [], lockSh = [];
      const innerX = BR.outerHalf - 0.56;      // 난간 안쪽 면
      for (let i = 0; i < 18; i++) {
        const z = BR.z0 + 1.9 + i * 2.42, sx = i % 2 ? 1 : -1;
        plaques.push({ p: [sx * innerX, 0.62 + (i % 3) * 0.05, z], r: [0, 0, (i % 5 - 2) * 0.03] });
      }
      for (let i = 0; i < 22; i++) {
        const z = BR.z0 + 1.4 + i * 1.95, sx = i % 2 ? -1 : 1;
        const y = 0.5 + (i % 3) * 0.12;
        locks.push({ p: [sx * (innerX + 0.02), y, z + 0.7], r: [0, 0, 0], c: i % 3 === 0 ? 0xd9b25a : (i % 3 === 1 ? 0xc98f8f : 0xb9c2c8) });
        lockSh.push({ p: [sx * (innerX + 0.01), y + 0.1, z + 0.7], r: [0, Math.PI / 2, 0], c: i % 3 === 0 ? 0xd9b25a : (i % 3 === 1 ? 0xc98f8f : 0xb9c2c8) });
      }
      makeInst(new THREE.BoxGeometry(0.05, 0.34, 0.26), woodPlaqueMat, plaques, seaGroup);
      makeInst(new THREE.BoxGeometry(0.06, 0.14, 0.12), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.35, emissive: 0x2a2410, emissiveIntensity: 0.2 }), locks, seaGroup);
      makeInst(new THREE.TorusGeometry(0.055, 0.017, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.35, emissive: 0x2a2410, emissiveIntensity: 0.2 }), lockSh, seaGroup);
      // 다리 난간 터치 판정 6개 (양쪽 3구간씩)
      [-1, 1].forEach((sx) => {
        [0, 1, 2].forEach((k) => {
          const z = BR.z0 + 2.0 + k * 14.0 + 6.5;
          const hit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 13.4), hitMat);
          hit.position.set(sx * (BR.outerHalf - 0.3), 0.66, z);
          hit.userData = { kind: 'wishplaque' };
          seaGroup.add(hit); hitMeshes.push(hit);
        });
      });
    }

    /* ══════════ 3) 바다 광장 — 바닥 원판 · 중앙 나침반 인레이 · 원형 난간 · 성채 드럼 ══════════ */
    {
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(P.r, P.r, 0.62, 96), plazaMat);
      floor.position.set(P.cx, -0.31, P.cz); floor.receiveShadow = true; seaGroup.add(floor);
      // 중앙 해상 나침반 인레이
      const compass = new THREE.Mesh(new THREE.CircleGeometry(6.6, 72), seaRig.mats.compassMat);
      compass.rotation.x = -Math.PI / 2; compass.position.set(P.cx, 0.018, P.cz); seaGroup.add(compass);
      // 바깥 테두리 띠 (짙은 석재 테두리 돌)
      const rimBand = new THREE.Mesh(new THREE.RingGeometry(P.r - 0.62, P.r, 96), stoneDark);
      rimBand.rotation.x = -Math.PI / 2; rimBand.position.set(P.cx, 0.012, P.cz); seaGroup.add(rimBand);
      // 바다 속 성채 드럼 (광장을 받치는 원형 석조 벽체) + 버트레스 12기
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(P.r - 0.9, P.r - 0.1, 12.6, 48, 1, true), pierMat);
      drum.position.set(P.cx, -0.62 - 6.3, P.cz); seaGroup.add(drum);
      const ribs = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.13;
        ribs.push({ p: [P.cx + Math.cos(a) * (P.r - 0.62), -6.8, P.cz + Math.sin(a) * (P.r - 0.62)], r: [0, Math.PI / 2 - a, 0], s: [1.15, 11.6, 1.7] });
      }
      makeInst(UNIT_BOX, pierMat, ribs, seaGroup);
    }
    // 원형 돌난간 — 기둥·상단 레일 (다리 어귀 · 등대 곶 어귀 · 데크 어귀는 비운다)
    {
      const gaps = [
        { a: -Math.PI / 2, hw: 0.235 },                 // 다리 어귀 (남쪽)
        { a: 0.173, hw: 0.205 },                        // 하얀 돌등대 곶 어귀 (동쪽)
        { a: 2.086, hw: 0.235 }                         // 파도 명상 데크 어귀 (북서)
      ];
      const inGap = (a) => {
        let d = a;
        for (const gp of gaps) {
          let dd = d - gp.a;
          while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2;
          if (Math.abs(dd) < gp.hw) return true;
        }
        return false;
      };
      const N = 48, posts = [], rails = [], caps = [];
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2;
        const a2 = ((k + 1) / N) * Math.PI * 2;
        if (inGap(a)) continue;
        posts.push({ p: [P.cx + Math.cos(a) * P.rimR, 0.5, P.cz + Math.sin(a) * P.rimR] });
        caps.push({ p: [P.cx + Math.cos(a) * P.rimR, 1.06, P.cz + Math.sin(a) * P.rimR], r: [0, Math.PI / 4, 0] });
        if (!inGap(a2) && !inGap((a + a2) / 2)) {
          const am = (a + a2) / 2, chord = 2 * P.rimR * Math.sin(Math.PI / N);
          rails.push({ p: [P.cx + Math.cos(am) * P.rimR, 0.9, P.cz + Math.sin(am) * P.rimR], r: [0, -am, 0], s: [0.2, 0.16, chord + 0.05] });
        }
      }
      makeInst(new THREE.BoxGeometry(0.36, 1.0, 0.36), stonePlain, posts, seaGroup);
      makeInst(new THREE.ConeGeometry(0.3, 0.24, 4), stoneCap, caps, seaGroup);
      makeInst(UNIT_BOX, stoneCap, rails, seaGroup);
    }

    /* ────────── v3.18.1 공용 헬퍼: 사진 입체 릴리프(높이맵) · 3면 황금 입상(각도 전환 레이어) ────────── */
    const buildSeaRelief = (st, hm) => {
      const gw = hm.width, gh = hm.height, px = hm.data, n = gw * gh;
      const posF = new Float32Array(n * 3), posB = new Float32Array(n * 3), uvs = new Float32Array(n * 2), al = new Float32Array(n);
      for (let j = 0; j < gh; j++) {
        const v = 1 - j / (gh - 1);
        for (let i = 0; i < gw; i++) {
          const k = j * gw + i, o = k * 4, u = i / (gw - 1);
          const x = (u - 0.5) * st.w, y = v * st.h;
          posF[k * 3] = x; posF[k * 3 + 1] = y; posF[k * 3 + 2] = (px[o] / 255) * st.df;
          posB[k * 3] = x; posB[k * 3 + 1] = y; posB[k * 3 + 2] = -(px[o + 1] / 255) * st.db - 0.02;
          uvs[k * 2] = u; uvs[k * 2 + 1] = v; al[k] = px[o + 3] / 255;
        }
      }
      const idxF = [], idxB = [];
      for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
        const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
        if (Math.max(al[a], al[b], al[c], al[d]) < 0.08) continue;
        idxF.push(a, c, b, b, c, d);
        if ((al[a] + al[b] + al[c] + al[d]) * 0.25 > 0.32) idxB.push(a, b, c, b, d, c);
      }
      const mk = (pos, idx) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
        return g;
      };
      return { front: mk(posF, idxF), back: mk(posB, idxB), frontTris: idxF.length / 3, backTris: idxB.length / 3 };
    };
    const buildSeaPhotoRelief = (opt) => {
      // opt: { key, ext, name, w, h, df, db, tx, ty, tz, ry, backMat, parent, emissiveI }
      const photoMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.44, metalness: 0.30, envMapIntensity: 0.65,
        emissive: 0xffffff, emissiveIntensity: opt.emissiveI != null ? opt.emissiveI : 0.16,
        alphaTest: 0.44, alphaToCoverage: false, side: THREE.FrontSide
      });
      const loader = new THREE.TextureLoader();
      loader.load(assetUrl(`assets/${opt.key}.${opt.ext || 'webp'}?v=3.18.3`), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
        photoMat.map = tex; photoMat.emissiveMap = tex; photoMat.needsUpdate = true;
      }, undefined, () => {});
      loader.load(assetUrl(`assets/${opt.key}-normal.webp?v=3.18.3`), (tex) => {
        tex.anisotropy = maxAniso; photoMat.normalMap = tex; photoMat.normalScale.set(1.0, 1.0); photoMat.needsUpdate = true;
      }, undefined, () => {});
      const g = new THREE.Group(); g.name = opt.name; g.position.set(opt.tx || 0, opt.ty || 0, opt.tz || 0);
      if (opt.ry) g.rotation.y = opt.ry;
      (opt.parent || seaGroup).add(g);
      const flat = new THREE.Mesh(new THREE.PlaneGeometry(opt.w, opt.h), photoMat);
      flat.position.set(0, opt.h / 2, 0.001); g.add(flat);
      const info = { group: g, photoMat, relief: false, frontTris: 0, backTris: 0 };
      const img = new Image();
      img.onload = () => {
        try {
          const cv = document.createElement('canvas'); cv.width = img.naturalWidth || img.width; cv.height = img.naturalHeight || img.height;
          const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(img, 0, 0);
          const geo = buildSeaRelief({ w: opt.w, h: opt.h, df: opt.df, db: opt.db }, c2.getImageData(0, 0, cv.width, cv.height));
          g.remove(flat);
          const back = new THREE.Mesh(geo.back, opt.backMat); back.name = opt.name + 'Back'; back.castShadow = true;
          const front = new THREE.Mesh(geo.front, photoMat); front.name = opt.name + 'Front';
          g.add(back, front);
          info.relief = true; info.frontTris = geo.frontTris; info.backTris = geo.backTris;
        } catch (e) { /* 실패 시 평면 사진 유지 */ }
      };
      img.onerror = () => {};
      img.src = assetUrl(`assets/${opt.key}-height.png?v=3.18.3`);
      return info;
    };
    const goldBackMat = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0xb98a3c, roughness: 0.46, metalness: 0.62, emissive: 0x3a2808, emissiveIntensity: 0.40, side: THREE.DoubleSide, envMapIntensity: 0.8 }));
    /* v3.18.3 — 달마대사 단일 고정 조각상(물체 3D 셸) — 빌보드·카메라 회전·각도 전환 없음.
       · 하나의 높이맵(assets/sea-dharma-height.png)에서 앞면 릴리프(+z) · 청동 뒷면(−z) · 실루엣 옆면 띠(rim)를 만들어
         정면·사선·측면·후면 어디서 봐도 한 덩어리 입체로 이어진다(패널 교차·겹침 없음 · watertight)
       · R=f 앞면 높이 · G=g 뒷면 높이 · B=dome · A=alpha → 앞면 z = rim + f·df · 뒷면 z = −rim − g·db */
    const buildDharmaShellGeo = (st, hm) => {
      const gw = hm.width, gh = hm.height, px = hm.data;
      const posF = new Float32Array(gw * gh * 3), posB = new Float32Array(gw * gh * 3), uvs = new Float32Array(gw * gh * 2), al = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) {
        const v = 1 - j / (gh - 1), y = v * st.h;
        for (let i = 0; i < gw; i++) {
          const k = j * gw + i, o = k * 4, u = i / (gw - 1), x = (u - 0.5) * st.w;
          posF[k * 3] = x; posF[k * 3 + 1] = y; posF[k * 3 + 2] = st.rim + (px[o] / 255) * st.df;
          posB[k * 3] = x; posB[k * 3 + 1] = y; posB[k * 3 + 2] = -st.rim - (px[o + 1] / 255) * st.db;
          uvs[k * 2] = u; uvs[k * 2 + 1] = v; al[k] = px[o + 3] / 255;
        }
      }
      const cw = gw - 1, ch = gh - 1;
      const inside = new Uint8Array(cw * ch);
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
        if (Math.max(al[a], al[b], al[c], al[d]) >= 0.16) inside[j * cw + i] = 1;
      }
      const inCell = (j, i) => (i >= 0 && i < cw && j >= 0 && j < ch) ? inside[j * cw + i] : 0;
      const idxF = [], idxB = [], rimPos = [];
      const addRim = (k0, k1) => {
        const k0f = k0 * 3, k1f = k1 * 3;
        rimPos.push(
          posF[k0f], posF[k0f + 1], posF[k0f + 2], posF[k1f], posF[k1f + 1], posF[k1f + 2], posB[k1f], posB[k1f + 1], posB[k1f + 2],
          posF[k0f], posF[k0f + 1], posF[k0f + 2], posB[k1f], posB[k1f + 1], posB[k1f + 2], posB[k0f], posB[k0f + 1], posB[k0f + 2]
        );
      };
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        if (!inside[j * cw + i]) continue;
        const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
        idxF.push(a, c, b, b, c, d);
        idxB.push(a, b, c, b, d, c);
        if (!inCell(j - 1, i)) addRim(a, b);   // 위 변
        if (!inCell(j, i + 1)) addRim(b, d);   // 오른 변
        if (!inCell(j + 1, i)) addRim(d, c);   // 아래 변
        if (!inCell(j, i - 1)) addRim(c, a);   // 왼 변
      }
      const mkIdx = (pos, idx) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
        return g;
      };
      const rimGeo = new THREE.BufferGeometry();
      rimGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rimPos), 3));
      rimGeo.computeVertexNormals(); rimGeo.computeBoundingSphere();
      return { front: mkIdx(posF, idxF), back: mkIdx(posB, idxB), rim: rimGeo, frontTris: idxF.length / 3, backTris: idxB.length / 3, rimTris: rimPos.length / 9 };
    };
    const buildSeaDharmaShell = (opt) => {
      // opt: { key, name, w, h, df, db, rim, parent, tx, ty, tz, backMat, rimMat, emissiveI }
      const photoMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, roughness: 0.48, metalness: 0.34, envMapIntensity: 0.72,
        emissive: 0xffffff, emissiveIntensity: opt.emissiveI != null ? opt.emissiveI : 0.14,
        alphaTest: 0.42, alphaToCoverage: false, side: THREE.FrontSide
      });
      const loader = new THREE.TextureLoader();
      loader.load(assetUrl(`assets/${opt.key}.png?v=3.18.3`), (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
        photoMat.map = tex; photoMat.emissiveMap = tex; photoMat.needsUpdate = true;
      }, undefined, () => {});
      loader.load(assetUrl(`assets/${opt.key}-normal.webp?v=3.18.3`), (tex) => {
        tex.anisotropy = maxAniso; photoMat.normalMap = tex; photoMat.normalScale.set(1.05, 1.05); photoMat.needsUpdate = true;
      }, undefined, () => {});
      const g = new THREE.Group(); g.name = opt.name; g.position.set(opt.tx || 0, opt.ty || 0, opt.tz || 0);
      (opt.parent || seaGroup).add(g);
      const flat = new THREE.Mesh(new THREE.PlaneGeometry(opt.w, opt.h), photoMat);
      flat.position.set(0, opt.h / 2, 0.002); g.add(flat);
      const info = { group: g, photoMat, relief: false, shell: false, frontTris: 0, backTris: 0, rimTris: 0, w: opt.w, h: opt.h };
      const img = new Image();
      img.onload = () => {
        try {
          const cv = document.createElement('canvas'); cv.width = img.naturalWidth || img.width; cv.height = img.naturalHeight || img.height;
          const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(img, 0, 0);
          const geo = buildDharmaShellGeo({ w: opt.w, h: opt.h, df: opt.df, db: opt.db, rim: opt.rim }, c2.getImageData(0, 0, cv.width, cv.height));
          g.remove(flat);
          const back = new THREE.Mesh(geo.back, opt.backMat); back.name = opt.name + 'Back'; back.castShadow = true;
          const rim = new THREE.Mesh(geo.rim, opt.rimMat); rim.name = opt.name + 'Rim'; rim.castShadow = true;
          const front = new THREE.Mesh(geo.front, photoMat); front.name = opt.name + 'Front';
          g.add(back, rim, front);
          info.relief = true; info.shell = true;
          info.frontTris = geo.frontTris; info.backTris = geo.backTris; info.rimTris = geo.rimTris;
        } catch (e) { /* 실패 시 평면 사진 유지 */ }
      };
      img.onerror = () => {};
      img.src = assetUrl(`assets/${opt.key}-height.png?v=3.18.3`);
      return info;
    };

    /* ══════════ 4) 중앙 랜드마크 — 해수관음대불 (v3.18.1 대표님 첨부 황금 입상 불상 · 높이맵 3D 입체 릴리프 · 금동 연화대좌 · 절제된 후광) ══════════ */
    const buddhaGroup = new THREE.Group();
    buddhaGroup.name = 'seaGuanyinBuddha';
    buddhaGroup.position.set(S.buddha.x, 0, S.buddha.z);
    buddhaGroup.rotation.y = S.buddha.yaw;       // 로컬 +z(정면) → 세계 −z (다리 쪽)
    seaGroup.add(buddhaGroup);
    {
      const G = buddhaGroup;
      // 3단 팔각 석조 기단
      const tiers = [[5.2, 5.0, 0.30, 0.15], [4.5, 4.35, 0.28, 0.44], [3.95, 3.85, 0.30, 0.73]];
      tiers.forEach(([rB, rT, h, y], i) => {
        const m = put(G, new THREE.CylinderGeometry(rT, rB, h, 8), i === 2 ? stoneCap : stonePlain, 0, y, 0);
        m.rotation.y = Math.PI / 8;
      });
      // 기단 위 연꽃잎 장식 띠 (24장) — v3.18.1 금동으로 통일
      const petalSp = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        petalSp.push({ p: [Math.cos(a) * 3.8, 0.93, Math.sin(a) * 3.8], r: [0.2, -a + Math.PI / 2, 0], s: [0.62, 0.34, 0.2] });
      }
      makeInst(new THREE.SphereGeometry(0.5, 10, 8), goldDark, petalSp, G);
      // ── 금동 연화대좌 ── (3겹 연꽃잎 + 좌대 몸통 · v3.18.1 백옥 → 금동 · 황금 불상에 맞춰 지름을 다듬음)
      const LY = 0.88;      // 기단 윗면
      {
        const p = [];
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2;
          p.push({ p: [Math.cos(a) * 2.58, LY + 0.34, Math.sin(a) * 2.58], r: [0, -a + Math.PI / 2, 0.66], s: [0.72, 1.0, 0.40] });
        }
        makeInst(new THREE.ConeGeometry(0.5, 1, 6), goldDark, p, G);
      }
      put(G, new THREE.CylinderGeometry(2.19, 2.38, 0.95, 40), goldMat, 0, LY + 0.92, 0);
      const band1 = put(G, new THREE.TorusGeometry(2.26, 0.08, 10, 48), goldLight, 0, LY + 0.95, 0); band1.rotation.x = Math.PI / 2;
      const band2 = put(G, new THREE.TorusGeometry(2.12, 0.055, 8, 48), goldLight, 0, LY + 1.38, 0); band2.rotation.x = Math.PI / 2;
      {
        const p = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 + 0.13;
          p.push({ p: [Math.cos(a) * 2.03, LY + 1.52, Math.sin(a) * 2.03], r: [0, -a + Math.PI / 2, -0.42], s: [0.58, 0.84, 0.32] });
        }
        makeInst(new THREE.ConeGeometry(0.5, 1, 6), goldLight, p, G);
      }
      put(G, new THREE.CylinderGeometry(1.91, 2.05, 0.34, 40), goldDark, 0, LY + 2.02, 0);
      const band3 = put(G, new THREE.TorusGeometry(1.93, 0.07, 8, 48), goldLight, 0, LY + 2.2, 0); band3.rotation.x = Math.PI / 2;
      const SEAT = LY + 2.19;         // 금동 연화대좌 윗면 높이 (≈ 3.07)

      // ── 황금 입상 불상 (대표님 첨부 · 높이맵 3D 입체 릴리프: 앞면 실사 + 뒤쪽 금동 배면 볼륨) ──
      const BH = 9.5;                        // 불상 높이(광배 끝~연화대좌 바닥) · 원본 bbox 비율 H/W = 3.0464
      const BW = BH / 3.0464;                // ≈ 3.118
      const BHaloY = BH * 0.855;             // 원본에서 광배 중심은 바닥부터 85.5%
      const BHaloR = BH * 0.135;             // 광배 반지름 ≈ 1.215
      const B = new THREE.Group(); B.name = 'goldBuddhaBody'; B.position.set(0, SEAT, 0.14); G.add(B);
      const buddhaInfo = buildSeaPhotoRelief({
        key: 'sea-buddha-gold', ext: 'png', name: 'seaBuddhaGold', w: BW, h: BH, df: 0.78, db: 0.95,
        tx: 0, ty: 0.02, tz: 0, ry: 0, backMat: goldBackMat, parent: B, emissiveI: 0.15
      });
      regNightMat(buddhaInfo.photoMat, { kind: 'seaGoldPhoto', nightI: 0.34, nightCol: new THREE.Color(0xffbe68) });
      seaRig.info.buddha = buddhaInfo;
      // 3D 금동 두광 테두리 — 투조 광배를 감싸는 입체 링 + 화염 광선 + 뒤판 (측면·사선에서도 두께가 살아난다)
      const halo3RingMat = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0xd9a54a, metalness: 0.80, roughness: 0.34, emissive: 0x3c2408, emissiveIntensity: 0.26, envMapIntensity: 0.9 }));
      regNightMat(halo3RingMat, { kind: 'seaGold', nightI: 0.38, nightCol: new THREE.Color(0xffc470) });
      const halo3RaysMat = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0xf0cc7e, metalness: 0.76, roughness: 0.30, emissive: 0x4a2f08, emissiveIntensity: 0.28, envMapIntensity: 0.9 }));
      regNightMat(halo3RaysMat, { kind: 'seaGold', nightI: 0.44, nightCol: new THREE.Color(0xffce7a) });
      {
        const hy = SEAT + 0.02 + BHaloY;
        const hz = -0.20;                      // 사진 광배 뒤 · 도톰한 입체 프레임
        const ringO = put(G, new THREE.TorusGeometry(BHaloR + 0.12, 0.085, 10, 72), halo3RingMat, 0, hy, hz);
        ringO.name = 'buddhaHaloFrame';
        put(G, new THREE.TorusGeometry(BHaloR - 0.08, 0.045, 8, 64), halo3RaysMat, 0, hy, hz - 0.04);
        const rays = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 + Math.PI / 24;
          const long = i % 2 === 0;
          const rr = BHaloR + 0.22 + (long ? 0.16 : 0.08);
          rays.push({ p: [Math.cos(a) * rr, hy + Math.sin(a) * rr, hz - 0.02], r: [0, 0, a - Math.PI / 2], s: [long ? 0.15 : 0.10, long ? 0.46 : 0.30, 0.07] });
        }
        makeInst(new THREE.ConeGeometry(1, 1, 5), halo3RaysMat, rays, G);
        const backDisc = put(G, new THREE.CylinderGeometry(BHaloR + 0.16, BHaloR + 0.16, 0.08, 48), halo3RingMat, 0, hy, hz - 0.10);
        backDisc.rotation.x = Math.PI / 2; backDisc.name = 'buddhaHaloBackDisc';
      }
      // 대불 등 뒤 은은한 금빛 후광 스프라이트 — v3.18.1: 밤·눈 모드에서 얼굴이 하얗게 날아가지 않도록 세기·크기 대폭 절제
      const bHaloMat = new THREE.MeshBasicMaterial({ map: texGlow, color: 0xffb45e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      addGlow(bHaloMat, 0.15, 0.0);
      const bHalo = new THREE.Sprite(bHaloMat); bHalo.position.set(0, SEAT + BH * 0.56, -1.35); bHalo.scale.set(12, 12, 1); G.add(bHalo);
      bHalo.name = 'buddhaBackHalo';
      seaRig.buddhaHalo = bHalo;
      // 광배 투조 구멍 사이로만 비쳐 보이는 은은한 금빛 — 사진 뒤에 있어 얼굴·옷주름을 덮지 않는다
      const haloGlowMat = new THREE.MeshBasicMaterial({ map: texGlow, color: 0xffb352, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      addGlow(haloGlowMat, 0.22, 0.0);
      const haloGlow = new THREE.Mesh(new THREE.CircleGeometry(BHaloR * 0.94, 48), haloGlowMat);
      haloGlow.position.set(0, SEAT + 0.02 + BHaloY, 0.05); haloGlow.name = 'buddhaHaloGlow'; G.add(haloGlow);
      // 좌대 업라이트 빛 고리 · 기단 앞쪽 빛 웅덩이
      const baseRing = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 13.5), ringMat);
      baseRing.rotation.x = -Math.PI / 2; baseRing.position.set(0, 0.035, 0); G.add(baseRing);
      const frontPool = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), poolMat);
      frontPool.rotation.x = -Math.PI / 2; frontPool.position.set(0, 0.032, 6.0); G.add(frontPool);

      /* ── v3.18.3 — 은은한 금빛 상향 투광(업라이트) — 새 PointLight 0개(23 유지 · shadowMap.autoUpdate=false 그대로) ──
         · 대좌 앞 둘레 소형 청동 투광등 4기(석조 받침 + 청동 몸체 + 금빛 렌즈)
         · 렌즈에서 대불 몸통·얼굴 쪽으로 부드럽게 퍼지는 가산 빛 원뿔(AdditiveBlending · depthWrite:false)
           — 낮엔 거의 꺼지고, applyNightLand(k) 로 밤·안개·비·눈에서 은은하게 켜진다 */
      {
        const UP_TILT = 0.72;                 // 렌즈 기울기(수직에서 대불 안쪽으로)
        const UP_HG_Y = 0.20, UP_LEN = 0.36;  // 기구 몸체 높이 · 렌즈까지 길이
        const housingMat = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: 0.72, roughness: 0.42, emissive: 0x2c1c08, emissiveIntensity: 0.26, envMapIntensity: 0.8 }));
        regNightMat(housingMat, { kind: 'seaUplight', nightI: 0.42, nightCol: new THREE.Color(0xffc878) });
        const upLensMat = addGlow(new THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 0.95, 0.30);
        const upLensGlowMat = addGlow(new THREE.SpriteMaterial({ map: texGlow, color: 0xffc878, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 0.50, 0.0);
        const upPoolMat = addGlow(new THREE.MeshBasicMaterial({ map: texSeaPool, color: 0xffc070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 0.34, 0.0);
        // 가산 빛 원뿔 — 부드러운 셰이더: 원뿔 실루엣 가장자리는 0 으로 사그라들고(edge), 꼭짓점(렌즈)에서 위로 갈수록 은은해진다(along)
        const upBeamUniforms = { uColor: { value: new THREE.Color(0xffc978) }, uOpacity: { value: 0 } };
        const upBeamMat = new THREE.ShaderMaterial({
          uniforms: upBeamUniforms,
          vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vT; void main(){ vT = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
          fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec3 vN; varying vec3 vV; varying float vT; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float edge = smoothstep(0.02, 0.78, f); float along = mix(1.0, 0.24, pow(vT, 1.15)); float a = edge * edge * along * uOpacity; gl_FragColor = vec4(uColor * a, a); }',
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false
        });
        // applyNightLand(k) 가 opacity 를 호출하면 셰이더 uniform 으로 전달되게 프록시를 등록
        seaRig.glows.push({ mat: { set opacity(v) { upBeamUniforms.uOpacity.value = v; } }, night: 0.22, day: 0.0 });
        seaRig.upBeamMats.push({ get opacity() { return upBeamUniforms.uOpacity.value; }, set opacity(v) { upBeamUniforms.uOpacity.value = v; }, userData: { baseOp: 0.22 } });
        // 대불 몸통 아래쪽을 감싸 올리는 은은한 금빛 워시 (가산 스프라이트 · 낮 0.02 → 밤 0.13)
        const upWashMat = addGlow(new THREE.SpriteMaterial({ map: texGlow, color: 0xffb45c, transparent: true, opacity: 0.02, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 0.13, 0.02);
        const upWash = new THREE.Sprite(upWashMat); upWash.position.set(0, SEAT + 2.6, 0.85); upWash.scale.set(5.6, 6.8, 1); upWash.name = 'buddhaUplightWash'; G.add(upWash);
        const lampGeoBase = new THREE.CylinderGeometry(0.30, 0.36, 0.14, 10);
        const lampGeoCollar = new THREE.CylinderGeometry(0.22, 0.26, 0.08, 12);
        const lampGeoBody = new THREE.CylinderGeometry(0.15, 0.19, 0.34, 12);
        const lampGeoLens = new THREE.CircleGeometry(0.125, 14);
        const upBeamGeo = (len, rTop) => {
          const radial = 20, hSeg = 10, pos = [], uvs = [], idx = [];
          for (let j = 0; j <= hSeg; j++) {
            const t = j / hSeg, rr = 0.10 + (rTop - 0.10) * Math.pow(t, 1.12), y = len * t;
            for (let i = 0; i <= radial; i++) {
              const a = (i / radial) * Math.PI * 2;
              pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
              uvs.push(i / radial, t);
            }
          }
          const row = radial + 1;
          for (let j = 0; j < hSeg; j++) for (let i = 0; i < radial; i++) {
            const a = j * row + i, b2 = a + 1, c = a + row, d = b2 + row;
            idx.push(a, c, b2, b2, c, d);
          }
          const g2 = new THREE.BufferGeometry();
          g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g2.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
          g2.setIndex(idx); g2.computeVertexNormals(); g2.computeBoundingSphere();
          return g2;
        };
        const mkUpBeam = (from, tgt, rTop) => {
          const dir = new THREE.Vector3().subVectors(tgt, from);
          const len = dir.length(); dir.normalize();
          const m = new THREE.Mesh(upBeamGeo(len, rTop), upBeamMat);
          m.position.copy(from);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          m.frustumCulled = false; m.name = 'buddhaUplightBeam';
          G.add(m);
        };
        S.buddhaLamps.forEach((lp) => {
          const lg = new THREE.Group();
          lg.position.set(lp.lx, 0, lp.lz);
          lg.rotation.y = Math.atan2(-lp.lx, -lp.lz);      // 로컬 +z → 대불 중심(안쪽)
          lg.name = 'buddhaUplightFixture';
          G.add(lg);
          put(lg, lampGeoBase, stoneDark, 0, 0.07, 0);
          put(lg, lampGeoCollar, goldDark, 0, 0.17, 0);
          const hg = new THREE.Group(); hg.position.set(0, UP_HG_Y, 0); hg.rotation.x = UP_TILT; lg.add(hg);
          put(hg, lampGeoBody, housingMat, 0, 0.17, 0);
          const ring = put(hg, new THREE.TorusGeometry(0.155, 0.025, 8, 16), goldLight, 0, 0.335, 0); ring.rotation.x = Math.PI / 2;
          const lens = new THREE.Mesh(lampGeoLens, upLensMat); lens.rotation.x = -Math.PI / 2; lens.position.set(0, 0.346, 0); hg.add(lens);
          const sp = new THREE.Sprite(upLensGlowMat); sp.position.set(0, 0.38, 0); sp.scale.set(1.5, 1.5, 1); hg.add(sp);
          const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), upPoolMat);
          pool.rotation.x = -Math.PI / 2; pool.position.set(lp.lx, 0.026, lp.lz); G.add(pool);
          // 렌즈 위치(대불 그룹 로컬) → 빔 시작점
          const st = Math.sin(UP_TILT), ct = Math.cos(UP_TILT);
          const ly = UP_HG_Y + UP_LEN * ct, lz2 = UP_LEN * st;
          const ry = Math.atan2(-lp.lx, -lp.lz);
          const from = new THREE.Vector3(lp.lx + lz2 * Math.sin(ry), ly, lp.lz + lz2 * Math.cos(ry));
          const tgt = new THREE.Vector3(lp.lx * 0.22, 8.1, 0.12);
          mkUpBeam(from, tgt, 1.75);
        });
      }
      // 이름 석비 (대불 앞 오른쪽) — 그대로 유지
      {
        const st = new THREE.Group(); st.position.set(3.0, 0, 5.6); G.add(st);
        put(st, new THREE.BoxGeometry(1.7, 0.34, 0.6), stonePlain, 0, 0.17, 0);
        put(st, new THREE.BoxGeometry(1.35, 1.5, 0.24), stoneCap, 0, 1.05, 0);
        const tex = canvasTex(512, 560, (g, w, h) => {
          g.fillStyle = '#dcd5c4'; g.fillRect(0, 0, w, h);
          g.strokeStyle = '#8a7a5a'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
          g.fillStyle = '#2c2a26'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.font = '900 108px "TempleSerif", "Noto Serif KR", serif';
          g.fillText('해수관음', w / 2, 130);
          g.fillText('대불', w / 2, 260);
          g.font = '600 40px "TempleSerif", "Noto Serif KR", serif';
          g.fillText('바다를 등지고 서신', w / 2, 370);
          g.fillText('자비의 대불', w / 2, 424);
          g.font = '600 32px serif';
          g.fillStyle = '#6a6458'; g.fillText('해상 광장 · v3.18.1', w / 2, 500);
        });
        const face = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.38), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, emissive: 0x000000, emissiveMap: tex, emissiveIntensity: 0 }));
        pushMat('misc', face.material);
        face.position.set(0, 1.06, 0.125); st.add(face);
      }
      // 대불 터치 판정 (다리 쪽에서 바라보면 탭 가능) — 기존 그대로
      const hit = new THREE.Mesh(new THREE.BoxGeometry(8.6, 15, 7.6), hitMat);
      hit.position.set(0, 8.5, 0); hit.userData = { kind: 'seabuddha' }; G.add(hit); hitMeshes.push(hit);
    }

    /* ══════════ 5) 달마대사 동상 — v3.18.3 청동 좌상 단일 3D 셸(앞면 실사 릴리프 + 청동 뒷면 + 옆면 두께) · 월드 고정 조각상 + 3D 팔각 금동 좌대 ══════════ */
    const dharmaBackMat = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0x7c6544, roughness: 0.50, metalness: 0.55, emissive: 0x2a1c0a, emissiveIntensity: 0.30, side: THREE.DoubleSide, envMapIntensity: 0.7 }));
    regNightMat(dharmaBackMat, { kind: 'seaDharmaBack', nightI: 0.28, nightCol: new THREE.Color(0xffc27a) });
    const dharmaRimMat = pushMat('gold', new THREE.MeshStandardMaterial({ color: 0x6a5636, roughness: 0.46, metalness: 0.60, emissive: 0x261a0c, emissiveIntensity: 0.28, side: THREE.DoubleSide, envMapIntensity: 0.7 }));
    regNightMat(dharmaRimMat, { kind: 'seaDharmaRim', nightI: 0.26, nightCol: new THREE.Color(0xffbe74) });
    const dharmaGroup = new THREE.Group();
    dharmaGroup.name = 'seaDharmaStatue';
    dharmaGroup.position.set(S.dharma.x, 0, S.dharma.z);
    dharmaGroup.rotation.y = S.dharma.yaw;
    seaGroup.add(dharmaGroup);
    {
      const G = dharmaGroup;
      // 2단 팔각 돌 좌대
      const p1 = put(G, new THREE.CylinderGeometry(2.95, 3.2, 0.36, 8), stonePlain, 0, 0.18, 0); p1.rotation.y = Math.PI / 8;
      const p2 = put(G, new THREE.CylinderGeometry(2.45, 2.7, 0.34, 8), stoneCap, 0, 0.52, 0); p2.rotation.y = Math.PI / 8;
      const pRing = put(G, new THREE.TorusGeometry(2.5, 0.06, 8, 40), goldMat, 0, 0.70, 0); pRing.rotation.x = Math.PI / 2;
      // 좌대 둘레 연꽃잎 16장 (금동)
      {
        const sp = [];
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + Math.PI / 16;      // v3.18.1: 정면 명판 자리는 비워 둔다
          if (Math.sin(a) > 0.9) continue;                       // 정면(+z) 연꽃잎 2장은 명판에 가리지 않게 생략
          sp.push({ p: [Math.cos(a) * 2.86, 0.36, Math.sin(a) * 2.86], r: [0, -a + Math.PI / 2, 0.55], s: [0.5, 0.7, 0.28] });
        }
        makeInst(new THREE.ConeGeometry(0.5, 1, 6), goldDark, sp, G);
      }
      // 3D 팔각 황금 받침대 (돌 좌대 위 금동 단차)
      const g1 = put(G, new THREE.CylinderGeometry(2.42, 2.62, 0.24, 8), goldDark, 0, 0.82, 0); g1.rotation.y = Math.PI / 8;
      const g2 = put(G, new THREE.CylinderGeometry(2.14, 2.30, 0.16, 8), goldMat, 0, 0.99, 0); g2.rotation.y = Math.PI / 8;
      const gBand = put(G, new THREE.TorusGeometry(2.36, 0.055, 8, 8), goldLight, 0, 0.94, 0); gBand.rotation.x = Math.PI / 2; gBand.rotation.z = Math.PI / 8;
      const TOP = 1.07;        // 3D 황금 받침대 윗면
      // ── v3.18.3 달마대사 — 청동 좌상 단일 3D 셸 · 월드에 고정(빌보드·카메라 회전 없음) ──
      //    앞면(+z) 실사 릴리프 + 청동 뒷면(−z) + 실루엣 옆면 띠가 한 덩어리로 이어져 어느 각도에도 납작하거나 찢어지지 않는다
      const DH_H = 3.15;                    // 조각상 높이 (대좌 윗면 ~ 정수리)
      const DH_W = DH_H * 0.686;            // 대표님 첨부 컷아웃 비율 W/H = 0.686
      const dharmaInfo = buildSeaDharmaShell({
        key: 'sea-dharma', name: 'seaDharmaShell', parent: G,
        tx: 0, ty: TOP + 0.01, tz: 0.0, w: DH_W, h: DH_H, df: 0.42, db: 0.44, rim: 0.13,
        backMat: dharmaBackMat, rimMat: dharmaRimMat, emissiveI: 0.14
      });
      regNightMat(dharmaInfo.photoMat, { kind: 'seaGoldPhoto', nightI: 0.24, nightCol: new THREE.Color(0xffc87e) });
      // 이름 표판 — 좌대 앞 전용 명판 받침 (앞 장식이 가리지 않게 비워 둔 자리)
      {
        const tex = canvasTex(512, 128, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe8a4'); gr.addColorStop(1, '#d29a3a');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          g.strokeStyle = '#7a4a12'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
          g.fillStyle = '#241203'; g.textAlign = 'center'; g.textBaseline = 'middle';
          // 글자가 판 밖으로 잘리지 않게 폭에 맞춰 글씨 크기를 줄인다
          const label = '달마대사';
          let fs = 88; g.font = `900 ${fs}px "TempleSerif", "Noto Serif KR", serif`;
          while (g.measureText(label).width > w - 64 && fs > 24) { fs -= 2; g.font = `900 ${fs}px "TempleSerif", "Noto Serif KR", serif`; }
          g.fillText(label, w / 2, h / 2 + 4);
        });
        const pm = pushMat('misc', new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.3, emissive: 0x000000, emissiveMap: tex, emissiveIntensity: 0 }));
        put(G, new THREE.BoxGeometry(0.11, 0.58, 0.11), woodPostMat, -0.72, 0.29, 3.03);
        put(G, new THREE.BoxGeometry(0.11, 0.58, 0.11), woodPostMat, 0.72, 0.29, 3.03);
        const plq = put(G, new THREE.BoxGeometry(1.84, 0.48, 0.08), pm, 0, 0.65, 3.08); plq.rotation.x = -0.30;
        plq.name = 'dharmaNamePlaque';
      }
      // 밤 금빛 하이라이트 — 좌대 둘레 빛 고리 + 은은한 후광 (덕담 때 펄스)
      const tRing = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 9.2), ringMat);
      tRing.rotation.x = -Math.PI / 2; tRing.position.set(0, 0.03, 0); G.add(tRing);
      const tPool = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6.4), poolMat);
      tPool.rotation.x = -Math.PI / 2; tPool.position.set(0, 0.028, 0.6); G.add(tPool);
      const tHaloMat = new THREE.MeshBasicMaterial({ map: texGlow, color: 0xffd27a, transparent: true, opacity: 0.02, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const tHalo = new THREE.Sprite(tHaloMat); tHalo.position.set(0, TOP + 1.65, 0.1); tHalo.scale.set(6.2, 6.2, 1); G.add(tHalo);
      tHalo.name = 'dharmaHalo';
      seaRig.dharmaHalo = tHalo;
      // 터치 판정 — 대좌 + 조각상 전체
      const hit = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.9, 3.4), hitMat);
      hit.position.set(0, 2.05, 0.1); hit.userData = { kind: 'seadharma' }; G.add(hit); hitMeshes.push(hit);
      seaRig.info.dharma = dharmaInfo;
    }

    /* ══════════ 6) (v3.18.2) 여의주를 든 용 동상 제거 · (v3.18.3) 황금 거북이 → 달마대사 동상으로 교체 ══════════ */

    /* ══════════ 7) 대표님 첨부 상징물 ② 하얀 돌등대 — 진짜 3D 건축물 (테이퍼 석조 탑 · 오두막 · 난간 · 등실 · 프레넬 렌즈 · 회전 빛줄기 · 돌 곶) ══════════ */
    const LH = S.lighthouse;
    const lhGroup = new THREE.Group();
    lhGroup.name = 'seaStoneLighthouse';
    lhGroup.position.set(LH.x, 0, LH.z);
    lhGroup.rotation.y = LH.yaw;          // 로컬 +z(현관·오두막 정면) → 광장 쪽
    seaGroup.add(lhGroup);
    {
      const G = lhGroup;
      // ── v3.18.2 등대 곶 — 시야·표지판을 가리던 갈색 바위 군락 제거 · 깔끔한 원형 석조 곶 마당(석조 받침 + 테두리 띠) ──
      {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.3, 0.4, 40), stoneCap);
        pad.position.set(LH.x, -0.19, LH.z); pad.receiveShadow = true; seaGroup.add(pad);
        // 곶 가장자리 마감 띠 (짙은 석재 테두리) — 광장 바닥과 자연스럽게 잇는 낮은 턱
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.13, 4.13, 0.09, 48, 1, true), stoneDark);
        rim.position.set(LH.x, 0.015, LH.z); seaGroup.add(rim);
        // 바다 밑 성채 드럼과 같은 석조 마름돌 받침 (바위 대신 곧은 석조 기단 — 공중에 뜨거나 비어 보이지 않게)
        const padBase = new THREE.Mesh(new THREE.CylinderGeometry(4.04, 4.95, 12.2, 32), pierMat);
        padBase.position.set(LH.x, -0.4 - 6.1, LH.z); seaGroup.add(padBase);
        const padCollar = new THREE.Mesh(new THREE.CylinderGeometry(4.36, 4.46, 0.46, 40), stoneDark);
        padCollar.position.set(LH.x, -0.56, LH.z); seaGroup.add(padCollar);
      }
      // ── 등대 탑 (테이퍼 원통 · 흰 석조 벽 사진 텍스처) ──
      {
        const wallTex = texLoader.load(assetUrl('assets/sea-lighthouse-wall.webp?v=3.18.3'), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 3.1); });
        const wallMat = pushMat('white', new THREE.MeshStandardMaterial({ map: wallTex, color: 0xfbfaf6, roughness: 0.88, emissive: 0x000000, emissiveMap: wallTex, emissiveIntensity: 0 }));
        seaRig.mats.lhWall = wallMat;
        const whiteP = pushMat('white', new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.9 }));
        put(G, new THREE.CylinderGeometry(1.9, 2.08, 0.42, 24), whiteP, 0, 0.21, 0);
        const shaft = put(G, new THREE.CylinderGeometry(1.16, 1.72, 8.55, 28, 1, true), wallMat, 0, 0.42 + 8.55 / 2, 0);
        shaft.name = 'lighthouseShaft';
        // 탑 아래 도장 띠 (회색 받침)
        put(G, new THREE.CylinderGeometry(1.74, 1.8, 0.34, 24), stoneCap, 0, 0.58, 0);
        // 창문 2개 (짙은 청록 차양 판 + 창살 + 꽃상자 · 밤에 노란 불빛)
        const winGlass = pushMat('glass', new THREE.MeshStandardMaterial({ color: 0xfff3d4, roughness: 0.3, metalness: 0.1, emissive: 0xffbe66, emissiveIntensity: 0.5 }));
        seaRig.mats.winGlass = winGlass;
        const rAt = (y) => 1.72 - (1.72 - 1.16) * ((y - 0.42) / 8.55);
        [[2.95, 0.52], [5.55, -0.42]].forEach(([wy, ang]) => {
          const rr = rAt(wy) - 0.02;
          const wg = new THREE.Group(); wg.position.set(Math.sin(ang) * rr, wy, Math.cos(ang) * rr); wg.rotation.y = ang; G.add(wg);
          put(wg, new THREE.BoxGeometry(0.66, 0.94, 0.12), ironMat, 0, 0, 0);
          put(wg, new THREE.BoxGeometry(0.46, 0.74, 0.06), winGlass, 0, 0, 0.055);
          put(wg, new THREE.BoxGeometry(0.035, 0.74, 0.07), ironMat, 0, 0, 0.07);
          put(wg, new THREE.BoxGeometry(0.46, 0.035, 0.07), ironMat, 0, 0.05, 0.07);
          [-1, 1].forEach((sx) => put(wg, new THREE.BoxGeometry(0.24, 0.92, 0.05), tealMat, sx * 0.47, 0, 0.03));
          put(wg, new THREE.BoxGeometry(0.94, 0.07, 0.2), whiteP, 0, -0.5, 0.08);
          put(wg, new THREE.BoxGeometry(0.78, 0.16, 0.18), woodPostMat, 0, -0.62, 0.12);
          const blooms = [];
          for (let k = 0; k < 5; k++) blooms.push({ p: [(-0.3 + k * 0.15), -0.52, 0.14], s: 0.07, c: k % 2 ? 0xff8fb0 : 0xfff0f4 });
          makeInst(new THREE.SphereGeometry(1, 8, 6), pushMat('misc', new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 })), blooms, wg);
        });
        // ── 전망 발코니 (y 8.97) — 부채꼴 받침 + 난간 ──
        const GY = 0.42 + 8.55;      // 8.97
        put(G, new THREE.CylinderGeometry(1.95, 1.3, 0.42, 24), whiteP, 0, GY + 0.02, 0);
        const deckRing = put(G, new THREE.CylinderGeometry(2.08, 2.08, 0.18, 32), stoneCap, 0, GY + 0.32, 0);
        {
          const corb = [];
          for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; corb.push({ p: [Math.cos(a) * 1.5, GY + 0.14, Math.sin(a) * 1.5], r: [0, -a, 0] }); }
          makeInst(new THREE.BoxGeometry(0.16, 0.2, 0.62), whiteP, corb, G);
        }
        const RY = GY + 0.41;        // 난간 바닥
        const railPosts = [];
        for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; railPosts.push({ p: [Math.cos(a) * 2.0, RY + 0.52, Math.sin(a) * 2.0] }); }
        makeInst(new THREE.CylinderGeometry(0.035, 0.035, 1.04, 6), ironMat, railPosts, G);
        const railTop = put(G, new THREE.TorusGeometry(2.0, 0.045, 6, 40), ironMat, 0, RY + 1.04, 0); railTop.rotation.x = Math.PI / 2;
        const railMid = put(G, new THREE.TorusGeometry(2.0, 0.028, 6, 40), ironMat, 0, RY + 0.58, 0); railMid.rotation.x = Math.PI / 2;
        // ── 등실 (유리방 + 철제 창틀 + 프레넬 렌즈 + 램프) ──
        const LY2 = RY + 0.08;       // 9.46
        put(G, new THREE.CylinderGeometry(1.5, 1.58, 0.3, 24), ironMat, 0, LY2 + 0.05, 0);
        const glassMat = pushMat('glass', new THREE.MeshStandardMaterial({ color: 0xd8ecf5, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.36, emissive: 0xffe2a8, emissiveIntensity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
        seaRig.mats.lhGlass = glassMat;
        const glass = put(G, new THREE.CylinderGeometry(1.3, 1.34, 1.78, 24, 1, true), glassMat, 0, LY2 + 0.2 + 0.89, 0);
        glass.name = 'lighthouseLanternGlass';
        {
          const bars = [];
          for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; bars.push({ p: [Math.cos(a) * 1.34, LY2 + 1.09, Math.sin(a) * 1.34] }); }
          makeInst(new THREE.BoxGeometry(0.075, 1.82, 0.075), ironMat, bars, G);
        }
        const lgTop = put(G, new THREE.TorusGeometry(1.33, 0.06, 6, 30), ironMat, 0, LY2 + 1.99, 0); lgTop.rotation.x = Math.PI / 2;
        const lgBot = put(G, new THREE.TorusGeometry(1.34, 0.07, 6, 30), ironMat, 0, LY2 + 0.2, 0); lgBot.rotation.x = Math.PI / 2;
        // 프레넬 렌즈 (층층 굴절 고리 — LatheGeometry) · 밤에 환하게
        const LAMP_Y = LY2 + 1.05;
        {
          const prof = [];
          for (let i = 0; i <= 16; i++) {
            const t = i / 16, y = -0.68 + t * 1.42;
            const bulge = Math.sin(t * Math.PI);
            const ridge = (i % 2 === 0) ? 0.62 : 0.74;
            prof.push(new THREE.Vector2(0.4 + bulge * ridge * 0.62, y));
          }
          const lensMat = pushMat('glass', new THREE.MeshStandardMaterial({ color: 0xfff2cc, roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.94, emissive: 0xffcf78, emissiveIntensity: 0.55 }));
          seaRig.mats.lens = lensMat;
          const lens = put(G, new THREE.LatheGeometry(prof, 24), lensMat, 0, LAMP_Y, 0);
          lens.name = 'fresnelLens';
        }
        const lampCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff3d0, toneMapped: false });
        seaRig.lampCore = lampCoreMat; seaRig.lampDay = new THREE.Color(0xfff3d0); seaRig.lampNight = new THREE.Color(0xffffff);
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), lampCoreMat); core.position.set(0, LAMP_Y, 0); G.add(core);
        const lampGlowMat = addGlow(new THREE.SpriteMaterial({ map: texGlow, color: 0xffe2a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), 0.95, 0.14);
        const lampGlow = new THREE.Sprite(lampGlowMat); lampGlow.position.set(0, LAMP_Y, 0); lampGlow.scale.set(7.5, 7.5, 1); G.add(lampGlow);
        seaRig.lampGlow = lampGlow;
        // ── 돔 지붕 (붉은 구리빛) + 풍향계 ──
        {
          const pts = [[1.62, 0], [1.56, 0.2], [1.28, 0.6], [0.82, 0.92], [0.36, 1.1], [0.02, 1.16]].map(([r, y]) => new THREE.Vector2(r, y));
          const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), pushMat('misc', new THREE.MeshStandardMaterial({ color: 0x7a4030, roughness: 0.55, metalness: 0.45, emissive: 0x1e0c08, emissiveIntensity: 0.2, side: THREE.DoubleSide })));
          dome.position.y = LY2 + 2.0; dome.castShadow = true; G.add(dome);
          const dr = put(G, new THREE.TorusGeometry(1.62, 0.08, 8, 30), ironMat, 0, LY2 + 2.0, 0); dr.rotation.x = Math.PI / 2;
        }
        const TOPY = LY2 + 2.0 + 1.16;
        put(G, new THREE.CylinderGeometry(0.035, 0.045, 0.7, 8), ironMat, 0, TOPY + 0.3, 0);
        put(G, new THREE.SphereGeometry(0.12, 12, 10), goldMat, 0, TOPY + 0.04, 0);
        // 풍향계 (십자 화살 + 깃)
        {
          const v = new THREE.Group(); v.position.set(0, TOPY + 0.62, 0); G.add(v);
          put(v, new THREE.CylinderGeometry(0.022, 0.022, 1.3, 6), ironMat, 0, 0, 0).rotation.z = Math.PI / 2;
          put(v, new THREE.ConeGeometry(0.08, 0.26, 6), ironMat, 0.72, 0, 0).rotation.z = -Math.PI / 2;
          put(v, new THREE.BoxGeometry(0.3, 0.12, 0.02), ironMat, -0.55, 0, 0);
          put(v, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), ironMat, 0, 0.24, 0);
        }
        // ── 회전 빛줄기 (밤에만 · 가산 콘 2개 · 새 라이트 0개) ──
        {
          const beamGeo = new THREE.ConeGeometry(3.0, 34, 16, 1, true);
          beamGeo.translate(0, -17, 0); beamGeo.rotateZ(Math.PI / 2);        // 꼭짓점 = 원점 · +x 로 뻗는다
          // 정점 컬러: 꼭짓점 밝음 → 먼 끝 사라짐 (가산 블렌딩에서 검정 = 투명)
          const pos = beamGeo.attributes.position, col = new Float32Array(pos.count * 3);
          for (let i = 0; i < pos.count; i++) {
            const t = Math.min(1, Math.abs(pos.getX(i)) / 34);
            const b = Math.pow(1 - t, 1.35) * 0.9 + 0.1;
            col[i * 3] = b; col[i * 3 + 1] = b * 0.92; col[i * 3 + 2] = b * 0.76;
          }
          beamGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
          const beamMat = addGlow(new THREE.MeshBasicMaterial({ color: 0xffe7b4, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }), 0.32);
          const spin = new THREE.Group(); spin.position.set(0, LAMP_Y, 0); G.add(spin);
          const b1 = new THREE.Mesh(beamGeo, beamMat); b1.frustumCulled = false; spin.add(b1);
          const b2 = new THREE.Mesh(beamGeo, beamMat); b2.rotation.y = Math.PI; b2.frustumCulled = false; spin.add(b2);
          seaRig.spin = spin;
        }
      }
      // ── 옆집 오두막 (흰 석조 벽 · 슬레이트 박공지붕 · 굴뚝 · 문 · 창문 · 계단 · 꽃) ──
      {
        const cx = 3.25, cz = 0.15, cw = 3.5, cd = 2.7, wh = 2.35, by = 0.06;
        const wallMat = pushMat('white', new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.9 }));
        const slate = pushMat('misc', new THREE.MeshStandardMaterial({ color: 0x5d6a74, roughness: 0.82 }));
        put(G, new THREE.BoxGeometry(cw, wh, cd), wallMat, cx, by + wh / 2, cz);
        // 박공 지붕 (능선 = x방향)
        const rise = 1.08, run = cd / 2 + 0.34, ang = Math.atan2(rise, run), sl = Math.hypot(run, rise);
        [-1, 1].forEach((sz) => {
          const roof = put(G, new THREE.BoxGeometry(cw + 0.5, 0.15, sl + 0.06), slate, cx, by + wh + rise / 2 - 0.02, cz + sz * run / 2);
          roof.rotation.x = sz * ang;
        });
        put(G, new THREE.BoxGeometry(cw + 0.56, 0.1, 0.18), ironMat, cx, by + wh + rise + 0.03, cz);
        // 박공 벽면 (삼각형)
        [-1, 1].forEach((sx) => {
          const sh = new THREE.Shape(); sh.moveTo(-cd / 2, 0); sh.lineTo(cd / 2, 0); sh.lineTo(0, rise); sh.closePath();
          const tri = new THREE.Mesh(new THREE.ShapeGeometry(sh), whiteMat);
          tri.position.set(cx + sx * (cw / 2 + 0.005), by + wh, cz); tri.rotation.y = sx * Math.PI / 2; G.add(tri);
        });
        // 굴뚝
        put(G, new THREE.BoxGeometry(0.5, 1.7, 0.5), pushMat('misc', new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.9 })), cx + 1.05, by + wh + 1.0, cz - 0.45);
        put(G, new THREE.BoxGeometry(0.64, 0.14, 0.64), stoneDark, cx + 1.05, by + wh + 1.9, cz - 0.45);
        // 현관 문 (앞면 +z) + 돌계단
        const fz = cz + cd / 2;
        put(G, new THREE.BoxGeometry(0.92, 1.62, 0.1), whiteMat, cx - 0.95, by + 0.84, fz + 0.02);
        put(G, new THREE.BoxGeometry(0.7, 1.38, 0.09), woodPostMat, cx - 0.95, by + 0.72, fz + 0.05);
        const arch = put(G, new THREE.CylinderGeometry(0.35, 0.35, 0.09, 16, 1, false, 0, Math.PI), woodPostMat, cx - 0.95, by + 1.41, fz + 0.05); arch.rotation.x = Math.PI / 2; arch.rotation.z = 0;
        put(G, new THREE.BoxGeometry(0.06, 0.14, 0.05), goldMat, cx - 0.68, by + 0.78, fz + 0.11);
        put(G, new THREE.BoxGeometry(1.2, 0.12, 0.5), stoneCap, cx - 0.95, by + 0.06, fz + 0.32);
        put(G, new THREE.BoxGeometry(1.4, 0.1, 0.6), stoneCap, cx - 0.95, 0.05, fz + 0.62);
        // 오두막 창문 2개 (따뜻한 불빛 + 차양)
        const winGlass2 = pushMat('glass', new THREE.MeshStandardMaterial({ color: 0xfff0cc, roughness: 0.3, metalness: 0.1, emissive: 0xffb950, emissiveIntensity: 0.55 }));
        seaRig.mats.cottageWin = winGlass2;
        [[0.55, 1.22, 0.62, 0.72], [1.5, 1.22, 0.5, 0.62]].forEach(([ox, oy, ww, wh2]) => {
          const w = new THREE.Group(); w.position.set(cx + ox, by + oy, fz + 0.03); G.add(w);
          put(w, new THREE.BoxGeometry(ww + 0.14, wh2 + 0.14, 0.08), whiteMat, 0, 0, 0);
          put(w, new THREE.BoxGeometry(ww, wh2, 0.05), winGlass2, 0, 0, 0.04);
          put(w, new THREE.BoxGeometry(0.03, wh2, 0.06), whiteMat, 0, 0, 0.06);
          put(w, new THREE.BoxGeometry(ww, 0.03, 0.06), whiteMat, 0, 0, 0.06);
          [-1, 1].forEach((sx) => put(w, new THREE.BoxGeometry(0.18, wh2 + 0.06, 0.04), tealMat, sx * (ww / 2 + 0.13), 0, 0.03));
        });
        // 꽃·관목 (앞마당)
        {
          const bushes = [
            { p: [cx - 1.6, 0.34, fz + 0.42], s: [0.5, 0.4, 0.42], c: 0x4f8a52 },
            { p: [cx + 0.1, 0.3, fz + 0.45], s: [0.42, 0.34, 0.38], c: 0x5a9a5c },
            { p: [cx + 1.35, 0.36, fz + 0.5], s: [0.55, 0.42, 0.46], c: 0x478050 }
          ];
          makeInst(new THREE.IcosahedronGeometry(1, 1), pushMat('misc', new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true })), bushes, G);
          const flowers = [];
          [[-1.75, 0.62, fz + 0.62], [-1.45, 0.7, fz + 0.7], [0.0, 0.56, fz + 0.68], [0.25, 0.62, fz + 0.66], [1.25, 0.7, fz + 0.74], [1.55, 0.62, fz + 0.7], [cx + 1.4, 1.5, fz + 0.12]].forEach(([x, y, z], i) => {
            flowers.push({ p: [x, y, z], s: 0.085, c: [0xff8fb0, 0xfff0f4, 0xffd85e, 0xffb36b][i % 4] });
          });
          makeInst(new THREE.SphereGeometry(1, 8, 6), pushMat('misc', new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 })), flowers, G);
        }
      }
      // ── 등대 곶 터치 판정 (v3.18.2: 바위 제거 후 곶 마당(padR 4.15) 크기에 맞춤) ──
      {
        const hit = new THREE.Mesh(new THREE.CylinderGeometry(4.05, 4.05, 15, 12), hitMat);
        hit.position.set(0, 6.0, 0); hit.userData = { kind: 'sealighthouse' }; G.add(hit); hitMeshes.push(hit);
      }
      addLampPt(LH.x + Math.sin(LH.yaw) * 0, 9.46 + 1.05, LH.z);   // 등실 램프 빛망울 (회전과 무관하게 중심)
    }

    /* ══════════ 8) 복채 점사각 — 광장 왼쪽 전통 누각 외관 (복채로또 정식 출시 후 연결) ══════════ */
    const bokGroup = new THREE.Group();
    bokGroup.name = 'seaBokchaePavilion';
    bokGroup.position.set(S.bokchae.x, 0, S.bokchae.z);
    bokGroup.rotation.y = S.bokchae.yaw;
    seaGroup.add(bokGroup);
    {
      const G = bokGroup;
      // 돌 기단 2단 + 앞 계단
      put(G, new THREE.BoxGeometry(5.0, 0.36, 5.0), stonePlain, 0, 0.18, 0);
      put(G, new THREE.BoxGeometry(4.5, 0.22, 4.5), stoneCap, 0, 0.47, 0);
      put(G, new THREE.BoxGeometry(1.7, 0.2, 0.62), stonePlain, 0, 0.1, 2.7);
      const FLOOR = 0.58;
      // 4기둥 (붉은 목재) + 주초석
      const cols = [], colBase = [];
      [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => { cols.push({ p: [sx * 1.72, FLOOR + 1.55, sz * 1.72] }); colBase.push({ p: [sx * 1.72, FLOOR + 0.1, sz * 1.72] }); }));
      makeInst(new THREE.CylinderGeometry(0.2, 0.22, 3.1, 12), M.woodRed, cols, G);
      makeInst(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 12), stonePlain, colBase, G);
      // 단청 들보
      const beams = [];
      [-1, 1].forEach((sd) => { beams.push({ p: [0, FLOOR + 3.18, sd * 1.72], s: [4.0, 0.28, 0.24] }); beams.push({ p: [sd * 1.72, FLOOR + 3.18, 0], s: [0.24, 0.28, 4.0] }); });
      makeInst(UNIT_BOX, M.dancheong, beams, G);
      // 처마 판 · 기와 지붕(사모지붕) · 상륜 금구
      put(G, new THREE.BoxGeometry(5.4, 0.16, 5.4), M.roofRidge, 0, FLOOR + 3.52, 0);
      const roof = put(G, new THREE.ConeGeometry(3.95, 2.05, 4), M.roof, 0, FLOOR + 4.55, 0); roof.rotation.y = Math.PI / 4;
      put(G, new THREE.SphereGeometry(0.2, 12, 10), goldMat, 0, FLOOR + 5.7, 0);
      // 현판 「복채 점사각」
      const plqTex = texPlaque('복채 점사각');
      const plqMat = pushMat('misc', new THREE.MeshStandardMaterial({ map: plqTex, roughness: 0.45, metalness: 0.4, emissive: 0x000000, emissiveMap: plqTex, emissiveIntensity: 0 }));
      seaRig.mats.bokPlaque = plqMat;
      put(G, new THREE.BoxGeometry(2.5, 0.8, 0.1), plqMat, 0, FLOOR + 3.02, 2.02);
      put(G, new THREE.BoxGeometry(2.7, 0.92, 0.06), M.woodRedDark, 0, FLOOR + 3.02, 1.98);
      // 점사각 안 — 둥근 점대(탁자) + 신비로운 수정 구슬 + 두루마리
      put(G, new THREE.CylinderGeometry(0.62, 0.66, 0.08, 20), M.woodDark, 0, FLOOR + 0.92, 0.1);
      put(G, new THREE.CylinderGeometry(0.14, 0.2, 0.9, 10), M.woodDark, 0, FLOOR + 0.45, 0.1);
      const orbMat = pushMat('glass', new THREE.MeshStandardMaterial({ color: 0xd9ccff, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.9, emissive: 0x7a5cff, emissiveIntensity: 0.6 }));
      seaRig.mats.orb = orbMat;
      put(G, new THREE.CylinderGeometry(0.26, 0.32, 0.1, 14), goldMat, 0, FLOOR + 1.01, 0.1);
      const orb = put(G, new THREE.SphereGeometry(0.27, 20, 16), orbMat, 0, FLOOR + 1.3, 0.1);
      const orbGlowMat = addGlow(new THREE.SpriteMaterial({ map: texGlow, color: 0xb9a2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 0.7, 0.16);
      const orbGlow = new THREE.Sprite(orbGlowMat); orbGlow.position.set(0, FLOOR + 1.3, 0.1); orbGlow.scale.set(2.1, 2.1, 1); G.add(orbGlow);
      // 처마 청사초롱 2기 (좌우) — 밤에 환하게
      [[-1.5, lanternRedMat], [1.5, lanternBlueMat]].forEach(([ox, lm]) => {
        const lg = new THREE.Group(); lg.position.set(ox, FLOOR + 2.82, 2.1); G.add(lg);
        put(lg, new THREE.CylinderGeometry(0.17, 0.17, 0.46, 12), lm, 0, 0, 0);
        put(lg, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), M.woodDark, 0, 0.25, 0);
        put(lg, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), M.woodDark, 0, -0.25, 0);
        put(lg, new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), M.woodDark, 0, 0.52, 0);
        const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: lm === lanternRedMat ? 0xff9a7a : 0x8fc4ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
        gl.scale.set(1.5, 1.5, 1); lg.add(gl);
        addLampPt(S.bokchae.x + Math.cos(S.bokchae.yaw) * ox + Math.sin(S.bokchae.yaw) * 2.1, FLOOR + 2.82, S.bokchae.z - Math.sin(S.bokchae.yaw) * ox + Math.cos(S.bokchae.yaw) * 2.1);
      });
      // 바닥 빛 웅덩이 + 점사각 앞문 안내판
      const bPool = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.4), poolMat);
      bPool.rotation.x = -Math.PI / 2; bPool.position.set(0, 0.03, 3.5); G.add(bPool);
      const bRing = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), ringMat);
      bRing.rotation.x = -Math.PI / 2; bRing.position.set(0, 0.026, 0.6); G.add(bRing);
      // 터치 판정
      const hit = new THREE.Mesh(new THREE.BoxGeometry(5.0, 4.0, 5.0), hitMat);
      hit.position.set(0, 2.2, 0); hit.userData = { kind: 'bokchae' }; G.add(hit); hitMeshes.push(hit);
    }

    /* ══════════ 9) 소원 목패 난간 & 바다 복전함 (광장 오른쪽) ══════════ */
    {
      const A = S.plaqueArc, cz = P.cz;
      const posts = [], postBase = [], rails = [], plaques = [], lockBody = [], lockSh = [], rope = [];
      const axle = (a) => [Math.cos(a) * A.r, cz + Math.sin(a) * A.r];
      for (let i = 0; i < A.n; i++) {
        const a = A.a0 + (A.a1 - A.a0) * i / (A.n - 1);
        const [x, z] = axle(a);
        posts.push({ p: [x, 1.02, z], r: [0, -a, 0] });
        postBase.push({ p: [x, 0.1, z] });
        if (i < A.n - 1) {
          const a2 = A.a0 + (A.a1 - A.a0) * (i + 1) / (A.n - 1);
          const [x2, z2] = axle(a2); const am = (a + a2) / 2, mx = (x + x2) / 2, mz = (z + z2) / 2;
          const len = Math.hypot(x2 - x, z2 - z);
          rails.push({ p: [mx, 1.82, mz], r: [0, -am, 0], s: [0.09, 0.13, len + 0.1] });
          rails.push({ p: [mx, 1.38, mz], r: [0, -am, 0], s: [0.07, 0.09, len + 0.1] });
          // 세그먼트마다 목패 5장 + 자물쇠 4개 (안쪽 면)
          const rr = A.r - 0.16;
          for (let k = 0; k < 5; k++) {
            const t = (k + 0.5) / 5, ak = a + (a2 - a) * t;
            const px = Math.cos(ak) * rr, pz = cz + Math.sin(ak) * rr;
            plaques.push({ p: [px, 1.58, pz], r: [0, -ak, (k % 2 ? 1 : -1) * 0.05] });
          }
          for (let k = 0; k < 4; k++) {
            const t = (k + 0.5) / 4, ak = a + (a2 - a) * t;
            const px = Math.cos(ak) * (rr + 0.04), pz = cz + Math.sin(ak) * (rr + 0.04);
            const cc = k % 3 === 0 ? 0xe6b95a : (k % 3 === 1 ? 0xd79a9a : 0xb9c6cf);
            lockBody.push({ p: [px, 1.31 + (k % 2) * 0.05, pz], r: [0, -ak, 0], c: cc });
            lockSh.push({ p: [px, 1.41 + (k % 2) * 0.05, pz], r: [0, -ak, 0], c: cc });
          }
          rope.push({ p: [mx, 1.92, mz], r: [0, -(am + Math.PI / 2), -Math.PI / 2], s: [0.012, len * 0.96, 0.012] });
        }
      }
      makeInst(new THREE.BoxGeometry(0.15, 2.06, 0.15), woodPostMat, posts, seaGroup);
      makeInst(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 8), stonePlain, postBase, seaGroup);
      makeInst(UNIT_BOX, woodRackMat, rails, seaGroup);
      makeInst(UNIT_CYL, ropeRepeatMat(), rope, seaGroup);
      makeInst(new THREE.BoxGeometry(0.035, 0.34, 0.26), woodPlaqueMat, plaques, seaGroup);
      makeInst(new THREE.BoxGeometry(0.055, 0.14, 0.12), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.35, emissive: 0x2a2410, emissiveIntensity: 0.2 }), lockBody, seaGroup);
      makeInst(new THREE.TorusGeometry(0.05, 0.016, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.35, emissive: 0x2a2410, emissiveIntensity: 0.2 }), lockSh, seaGroup);
      // 글씨가 적힌 소원 목패 6장 (개별 텍스처) — 난간 앞면에 살짝 내걸어 눈에 띄게
      {
        const words = ['소원성취', '가족평안', '만사형통', '건강장수', '금운대길', '마음의 평화'];
        seaRig.plaqueTextMeshes = [];
        words.forEach((txt, i) => {
          const a = A.a0 + (A.a1 - A.a0) * (0.09 + 0.82 * (i / (words.length - 1)));
          const rr = A.r - 0.3;
          const wt = texWishBoard(txt);
          const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.035), pushMat('wood', new THREE.MeshStandardMaterial({ map: wt, roughness: 0.72, emissive: 0x000000, emissiveMap: wt, emissiveIntensity: 0 })));
          m.position.set(Math.cos(a) * rr, 1.56, cz + Math.sin(a) * rr); m.rotation.y = Math.PI / 2 - a;
          seaGroup.add(m); seaRig.plaqueTextMeshes.push(m);
        });
      }
      // 목패 난간 터치 판정 4개 (2구간씩)
      for (let k = 0; k < 4; k++) {
        const a = A.a0 + (A.a1 - A.a0) * ((k + 0.5) / 4);
        const [x, z] = axle(a);
        const hit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.9, 3.2), hitMat);
        hit.position.set(x, 1.2, z); hit.rotation.y = -a;
        hit.userData = { kind: 'wishplaque' }; seaGroup.add(hit); hitMeshes.push(hit);
      }
    }

    /* ══════════ 10) 파도 명상 데크 (바다 끝 목재 데크 + 방석 3 + 풋라이트) ══════════ */
    {
      const dx = (DK.minX + DK.maxX) / 2, dw = DK.maxX - DK.minX, dl = DK.z1 - DK.z0, dz = (DK.z0 + DK.z1) / 2;
      const deckTop = new THREE.Mesh(new THREE.BoxGeometry(dw, 0.16, dl), woodDeckMat);
      deckTop.position.set(dx, DK.y - 0.08, dz); deckTop.receiveShadow = true; seaGroup.add(deckTop);
      // 기둥 6쌍 (바다 밑까지)
      const piles = [];
      [[-11.85, 104.6], [-11.85, 109.1], [-11.85, 113.9], [-5.55, 104.6], [-5.55, 109.1], [-5.55, 113.9]].forEach(([x, z]) => {
        const ph = 0.14 - (SEA_Y - 0.3);           // 0.14m 기둥 상단 — 바다 밑까지
        piles.push({ p: [x, 0.14 - ph / 2, z], s: [0.34, ph, 0.34] });
      });
      makeInst(UNIT_CYL, woodPostMat, piles, seaGroup);
      // 낮은 나무 난간 (서 · 동 · 북 3면)
      const rp = [], rr2 = [];
      const railH = 0.86;
      const addRail = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.9));
        for (let i = 0; i <= n; i++) { const t = i / n; rp.push({ p: [x0 + (x1 - x0) * t, DK.y + railH / 2, z0 + (z1 - z0) * t] }); }
        const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ang = Math.atan2(x1 - x0, z1 - z0);
        rr2.push({ p: [mx, DK.y + railH, mz], r: [0, ang, 0], s: [0.09, 0.08, len] });
        rr2.push({ p: [mx, DK.y + railH * 0.55, mz], r: [0, ang, 0], s: [0.06, 0.05, len] });
      };
      addRail(DK.minX + 0.08, DK.z0 + 0.3, DK.minX + 0.08, DK.z1 - 0.08);
      addRail(DK.maxX - 0.08, DK.z0 + 0.3, DK.maxX - 0.08, DK.z1 - 0.08);
      addRail(DK.minX + 0.08, DK.z1 - 0.08, DK.maxX - 0.08, DK.z1 - 0.08);
      makeInst(new THREE.BoxGeometry(0.1, railH, 0.1), woodPostMat, rp, seaGroup);
      makeInst(UNIT_BOX, woodRackMat, rr2, seaGroup);
      // 바다를 바라보는 방석 3석 (붉은 · 쪽빛 · 금빛)
      [[-10.7, 112.3, 0x9e2f2b], [-8.7, 112.9, 0x31507a], [-6.7, 112.3, 0xb08030]].forEach(([x, z, c]) => {
        put(seaGroup, new THREE.CylinderGeometry(0.5, 0.54, 0.1, 20), pushMat('misc', new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })), x, DK.y + 0.05 + 0.05, z);
        const tassel = put(seaGroup, new THREE.CylinderGeometry(0.52, 0.52, 0.02, 20), goldDark, x, DK.y + 0.03, z);
        tassel.receiveShadow = true;
      });
      // 풋라이트 — 좌우 가장자리 저조도 발광 바 + 바닥 라인 글로우 (밤 동선 안내)
      {
        const bars = [];
        for (let i = 0; i < 9; i++) {
          const z = DK.z0 + 0.7 + i * 1.2;
          bars.push({ p: [DK.minX + 0.22, DK.y + 0.02, z], s: [0.06, 0.035, 0.42] });
          bars.push({ p: [DK.maxX - 0.22, DK.y + 0.02, z], s: [0.06, 0.035, 0.42] });
        }
        makeInst(UNIT_BOX, pushMat('lanternWin', new THREE.MeshStandardMaterial({ color: 0xffe9c0, roughness: 0.5, emissive: 0xffb85e, emissiveIntensity: 0.5 })), bars, seaGroup);
        const lineL = new THREE.Mesh(new THREE.PlaneGeometry(0.72, dl - 0.9), deckLineMat);
        lineL.rotation.x = -Math.PI / 2; lineL.rotation.z = Math.PI / 2; lineL.position.set(DK.minX + 0.5, DK.y + 0.012, dz); seaGroup.add(lineL);
        const lineR = lineL.clone(); lineR.position.x = DK.maxX - 0.5; seaGroup.add(lineR);
      }
      // 데크 어귀 안내판 (작은 나무 팻말)
      makeSeaSign(seaGroup, -10.5, 103.0, 2.38, ['🌊 파도 명상 데크', '앉아있기 버튼으로 바다를 바라보며 명상'], 0.0, 1.5);
    }

    /* ══════════ 11) 광장 석등 8기 (광장 6 + 데크 어귀 2) · 빛 웅덩이 · 안내판 ══════════ */
    {
      const list = S.lanternSpots.map(([x, z, y0]) => [x, y0, z]);
      // 석등 파츠 (아래 받침 · 기둥 · 중간 판 · 창호 · 상단 판 · 지붕 · 보주)
      const base = [], post = [], plat1 = [], win = [], plat2 = [], roof = [], fin = [];
      list.forEach(([x, y0, z]) => {
        base.push({ p: [x, y0 + 0.14, z] }); post.push({ p: [x, y0 + 0.88, z] });
        plat1.push({ p: [x, y0 + 1.55, z], r: [0, Math.PI / 4, 0] }); win.push({ p: [x, y0 + 1.9, z], r: [0, Math.PI / 4, 0] });
        plat2.push({ p: [x, y0 + 2.22, z], r: [0, Math.PI / 4, 0] }); roof.push({ p: [x, y0 + 2.46, z], r: [0, Math.PI / 4, 0] });
        fin.push({ p: [x, y0 + 2.74, z] });
      });
      makeInst(new THREE.CylinderGeometry(0.36, 0.46, 0.28, 8), stonePlain, base, seaGroup);
      makeInst(new THREE.CylinderGeometry(0.15, 0.2, 1.2, 10), stonePlain, post, seaGroup);
      makeInst(new THREE.CylinderGeometry(0.42, 0.36, 0.14, 4), stoneDark, plat1, seaGroup);
      makeInst(new THREE.BoxGeometry(0.46, 0.48, 0.46), lanternWinMat, win, seaGroup);
      makeInst(new THREE.CylinderGeometry(0.5, 0.42, 0.12, 4), stoneDark, plat2, seaGroup);
      makeInst(new THREE.ConeGeometry(0.7, 0.36, 4), stoneCap, roof, seaGroup);
      makeInst(new THREE.SphereGeometry(0.11, 10, 8), goldMat, fin, seaGroup);
      list.forEach(([x, y0, z]) => addLampPt(x, y0 + 1.92, z));
      // 석등 발치 바닥 빛 웅덩이 (광장 바닥 · 법석등 주변 일체형 인스턴스)
      const pools = list.map(([x, y0, z]) => ({ p: [x, y0 + 0.02, z], r: [-Math.PI / 2, 0, 0], s: [5.4, 5.4, 1] }));
      const pInst1 = makeInst(new THREE.PlaneGeometry(1, 1), poolMat, pools, seaGroup); if (pInst1) { pInst1.castShadow = false; pInst1.receiveShadow = false; }
      // 데크 어귀 석등은 데크 위 풋라이트 라인과 겹치지 않게 작게 — 이미 list 에 포함
    }
    // 다리 석등 빛 웅덩이 (다리 상판 위 · 10기)
    {
      const pools = bLanterns.map(([x, y0, z]) => ({ p: [x * 0.78, 0.02, z], r: [-Math.PI / 2, 0, 0], s: [5.0, 5.0, 1] }));
      const pInst2 = makeInst(new THREE.PlaneGeometry(1, 1), poolMat, pools, seaGroup); if (pInst2) { pInst2.castShadow = false; pInst2.receiveShadow = false; }
    }
    // 등불 빛망울 — 단일 Points (가산)
    {
      const glowMat = new THREE.PointsMaterial({ map: texGlow, color: 0xffd79a, size: 1.9, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(lampPts, 3));
      const pts = new THREE.Points(pg, glowMat); pts.frustumCulled = false; seaGroup.add(pts);
      addGlow(glowMat, 0.82);
    }
    // 안내 표지판 — v3.18.2: 석등·바위·복전함에 가리던 자리를 트인 자리로 옮김
    makeSeaSign(seaGroup, 6.4, 79.8, -2.307, ['🌊 해상 광장', '해수관음대불 · 달마대사 ↑'], 0, 1.5);
    makeSeaSign(seaGroup, 15.6, 90.3, -1.462, ['🗼 하얀 돌등대 →', '등대 곶 산책로'], 0, 1.5);
    makeSeaSign(seaGroup, -4.4, 100.2, 2.648, ['🪵 소원 목패 난간 →', '바다 복전함'], 0, 1.3);

    // 바다 복전함 앞 돌 받침 + 표판 (불전함 본체는 DONATION_BOXES 로 이미 생성됨)
    {
      const d = S.donation;
      const pad = put(seaGroup, new THREE.BoxGeometry(2.3, 0.12, 2.0), stonePlain, d.x, 0.06, d.z);
      pad.rotation.y = d.rot;
      const tex = canvasTex(512, 128, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe8a4'); gr.addColorStop(1, '#d29a3a');
        g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a4a12'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
        g.fillStyle = '#241203'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 64px "TempleSerif", "Noto Serif KR", serif'; g.fillText('바다 복전함', w / 2, h / 2 + 4);
      });
      const pm = pushMat('misc', new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.3, emissive: 0x000000, emissiveMap: tex, emissiveIntensity: 0 }));
      // v3.18.2 — 표판을 복전함 뒤에서 옆(정면 기준 왼쪽) 트인 자리로 옮겨 글자가 본체에 가리지 않는다
      const offX = -1.72, offZ = 0.38, cs = Math.cos(d.rot), sn = Math.sin(d.rot);
      const sx = d.x + cs * offX + sn * offZ, sz = d.z - sn * offX + cs * offZ;
      const sg = new THREE.Group(); sg.position.set(sx, 0, sz); sg.rotation.y = d.rot; seaGroup.add(sg);
      put(sg, new THREE.BoxGeometry(0.12, 1.05, 0.12), woodPostMat, 0, 0.52, 0);
      const pl = put(sg, new THREE.BoxGeometry(1.25, 0.34, 0.07), pm, 0, 1.16, 0.03);
      pl.name = 'seaDonatePlaque';
      const dPool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.0), poolMat); dPool.rotation.x = -Math.PI / 2; dPool.position.set(d.x, 0.03, d.z); seaGroup.add(dPool);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.2), hitMat);
      hit.position.set(d.x, 1.0, d.z); hit.userData = { kind: 'donation', id: 'sea' }; seaGroup.add(hit); hitMeshes.push(hit);
    }

    /* ══════════ 12) 야간 등록 · 기후·안개 처리 · 공개 API · 업데이트 ══════════ */
    // 재질 야간 발광 등록 — 낮에는 원래 색, 밤에는 따뜻한 금빛/온백색으로 살아난다
    regNightMat(lanternWinMat, { kind: 'seaLantern', nightI: 1.15, nightCol: new THREE.Color(0xffdca8) });
    regNightMat(lanternRedMat, { kind: 'seaLantern', nightI: 1.05, nightCol: new THREE.Color(0xffb08a) });
    regNightMat(lanternBlueMat, { kind: 'seaLantern', nightI: 0.95, nightCol: new THREE.Color(0x9ecaff) });
    regNightMat(goldMat, { kind: 'seaGold', nightI: 0.72, nightCol: new THREE.Color(0xffc870) });
    regNightMat(goldLight, { kind: 'seaGold', nightI: 0.85, nightCol: new THREE.Color(0xffd880) });
    regNightMat(goldDark, { kind: 'seaGold', nightI: 0.55, nightCol: new THREE.Color(0xffb860) });
    regNightMat(jadeMat, { kind: 'seaJade', nightI: 0.55, nightCol: new THREE.Color(0xffe6c4) });
    regNightMat(jadeDark, { kind: 'seaJade', nightI: 0.40, nightCol: new THREE.Color(0xffdcb0) });
    regNightMat(whiteMat, { kind: 'seaWhite', nightI: 0.16, nightCol: new THREE.Color(0xffd8ae) });
    regNightMat(ironMat, { kind: 'seaIron', nightI: 0.18, nightCol: new THREE.Color(0xffd0a0) });
    regNightMat(stoneCap, { kind: 'seaStone', nightI: 0.06, nightCol: new THREE.Color(0xffd4a2) });
    regNightMat(stoneDark, { kind: 'seaStone', nightI: 0.045, nightCol: new THREE.Color(0xffd0a0) });
    regNightMat(pierMat, { kind: 'seaStone', nightI: 0.035, nightCol: new THREE.Color(0xffcca0) });
    regNightMat(stonePlain, { kind: 'seaStone', nightI: 0.05, nightCol: new THREE.Color(0xffd2a2) });
    regNightMat(woodRackMat, { kind: 'seaWood', nightI: 0.16, nightCol: new THREE.Color(0xffd0a0) });
    regNightMat(woodPlaqueMat, { kind: 'seaWood', nightI: 0.26, nightCol: new THREE.Color(0xffd8a8) });
    regNightMat(woodPostMat, { kind: 'seaWood', nightI: 0.20, nightCol: new THREE.Color(0xffd2a2) });
    regNightMat(woodDeckMat, { kind: 'seaWood', nightI: 0.14, nightCol: new THREE.Color(0xffd2a2) });
    if (seaRig.mats.lhWall) regNightMat(seaRig.mats.lhWall, { kind: 'seaWhite', nightI: 0.20, nightCol: new THREE.Color(0xffd8ae) });
    if (seaRig.mats.winGlass) regNightMat(seaRig.mats.winGlass, { kind: 'seaWindow', nightI: 1.3, nightCol: new THREE.Color(0xffcc78) });
    if (seaRig.mats.cottageWin) regNightMat(seaRig.mats.cottageWin, { kind: 'seaWindow', nightI: 1.3, nightCol: new THREE.Color(0xffc86e) });
    if (seaRig.mats.lhGlass) regNightMat(seaRig.mats.lhGlass, { kind: 'seaGlass', nightI: 1.0, nightCol: new THREE.Color(0xffdf9e) });
    if (seaRig.mats.lens) regNightMat(seaRig.mats.lens, { kind: 'seaGlass', nightI: 1.1, nightCol: new THREE.Color(0xffd98a) });
    if (seaRig.mats.orb) regNightMat(seaRig.mats.orb, { kind: 'seaOrb', nightI: 0.9, nightCol: new THREE.Color(0xbba4ff) });
    if (seaRig.mats.bokPlaque) regNightMat(seaRig.mats.bokPlaque, { kind: 'seaPlaque', mapEm: true, nightI: 0.62, nightCol: new THREE.Color(0xffe2b2) });
    if (seaRig.mats.inlayMat) regNightMat(seaRig.mats.inlayMat, { kind: 'seaInlay', mapEm: true, nightI: 0.30, nightCol: new THREE.Color(0xffd9a6) });
    if (seaRig.mats.compassMat) regNightMat(seaRig.mats.compassMat, { kind: 'seaCompass', mapEm: true, nightI: 0.26, nightCol: new THREE.Color(0xffdca8) });

    /* ── 밤/안개/비 가산 광 등록 (nightLand 스타일 그대로) ── */
    nightLand.sea = {
      glows: seaRig.glows,
      poolNight: 0.46, ringNight: 0.66, deckNight: 0.5,
      lampGlowMat: seaGroup.getObjectByName('seaPlaza') ? null : null,
      lensDay: seaRig.lampDay, lensNight: seaRig.lampNight,
      beamMat: (seaRig.spin && seaRig.spin.children[0]) ? seaRig.spin.children[0].material : null,
      beamNight: 0.34,
      lampCore: seaRig.lampCore, lampCoreNight: 1.0
    };
    // glows 의 밤 값을 종류별로 정돈 (생성 코드에서 넣어 둔 night 유지 · 여기서는 일괄 켜기만)
    const seaGlowApply = (k) => {
      seaRig.nightK = k;
      for (const g of seaRig.glows) g.mat.opacity = g.day + (g.night - g.day) * k;
      const sea = nightLand.sea;
      if (seaRig.spin && sea.beamMat) sea.beamMat.opacity = sea.beamNight * k;
      if (seaRig.lampCore) seaRig.lampCore.color.copy(seaRig.lampDay).lerp(seaRig.lampNight, k);
    };
    nightLand.sea.apply = seaGlowApply;

    /* ── 업데이트 — 등대 빛줄기 회전 · 후광 맥동 (v3.18.3: 달마대사 고정 — 각도 전환·회전 없음 · 대불 상향 투광 밤/날씨 보정) ── */
    updateSea = function (time, dt, cam) {
      if (seaRig.spin) seaRig.spin.rotation.y += dt * seaRig.spinSpeed;
      const nk = seaRig.nightK || 0;
      // v3.18.3 — 대불 상향 투광 빔: applyNightLand(k) 기본 위에 안개·비·눈이면 조금 더 또렷하게 (은은함 유지)
      const uk = Math.min(1.25, nk * (1 + 0.22 * (seaRig.wetK || 0)));
      for (const m of seaRig.upBeamMats) m.opacity = (m.userData.baseOp || 0.1) * uk;
      // 달마대사 후광 — 밤에만 은은하게, 덕담 펄스 때만 잠시 밝아진다
      if (seaRig.dharmaHalo) {
        const th = seaRig.dharmaHalo;
        let op = 0.02 + 0.24 * nk, sc = 6.2;
        if (seaRig.pulse > 0) {
          seaRig.pulse = Math.max(0, seaRig.pulse - dt * 0.55);
          const pk = Math.sin(Math.min(1, seaRig.pulse) * Math.PI);
          op = 0.22 + pk * 0.42; sc = 6.2 + pk * 1.9;
        }
        th.material.opacity = op; th.scale.setScalar(sc);
      }
      // v3.18.1: 해수관음대불 합장 기원 — 대불 뒤 금빛 후광이 잠시 은은하게 번지며 커진다 (과노출 없이)
      if (seaRig.buddhaHalo && seaRig.buddhaPulse > 0) {
        const bh = seaRig.buddhaHalo;
        if (bh.userData.baseOp == null) bh.userData.baseOp = bh.material.opacity;
        seaRig.buddhaPulse = Math.max(0, seaRig.buddhaPulse - dt * 0.40);
        const pk3 = Math.sin(Math.min(1, seaRig.buddhaPulse) * Math.PI);
        bh.material.opacity = bh.userData.baseOp + pk3 * 0.13;
        bh.scale.setScalar(12 * (1 + pk3 * 0.10));
        if (seaRig.buddhaPulse <= 0) { bh.material.opacity = bh.userData.baseOp; bh.scale.setScalar(12); bh.userData.baseOp = null; }
      }
    }

    /* ══════════ 프롬프트 · 상호작용 좌표 ══════════ */
    seaApi = {
      group: seaGroup, SEA, SEA_OBSTACLES,
      dharma: dharmaGroup, buddha: buddhaGroup, lighthouse: lhGroup, bokchae: bokGroup,
      get info() { return seaRig.info; },
      pulseDharma: () => { seaRig.pulse = 1; },
      pulseBuddha: () => { seaRig.buddhaPulse = 1; },
      get spinAngle() { return seaRig.spin ? Number(seaRig.spin.rotation.y.toFixed(2)) : null; },
      get beamOn() { const s = nightLand.sea; return s && s.beamMat ? Number(s.beamMat.opacity.toFixed(3)) : null; },
      get uplightOn() { return Number((seaRig.upBeamMats[0] ? seaRig.upBeamMats[0].opacity : 0).toFixed(4)); },
      counts: () => ({
        reliefs: { buddha: !!(seaRig.info.buddha && seaRig.info.buddha.relief), dharma: !!(seaRig.info.dharma && seaRig.info.dharma.relief), dharmaShell: !!(seaRig.info.dharma && seaRig.info.dharma.shell) },
        dharmaTris: seaRig.info.dharma ? [seaRig.info.dharma.frontTris, seaRig.info.dharma.backTris, seaRig.info.dharma.rimTris] : null,
        plaques: (seaRig.plaqueTextMeshes || []).length
      }),
      // v3.18.3 — 달마대사 고정 검증용: 그룹 월드 회전·셸 메시 월드 쿼터니언 스냅샷
      dharmaPose: () => {
        dharmaGroup.updateWorldMatrix(true, true);
        const q = new THREE.Quaternion(); dharmaGroup.getWorldQuaternion(q);
        const sh = seaRig.info.dharma && seaRig.info.dharma.group;
        const sq = new THREE.Quaternion();
        if (sh) sh.getWorldQuaternion(sq);
        return {
          y: Number(dharmaGroup.rotation.y.toFixed(6)),
          q: [q.x, q.y, q.z, q.w].map((v) => Number(v.toFixed(6))),
          shellQ: [sq.x, sq.y, sq.z, sq.w].map((v) => Number(v.toFixed(6)))
        };
      }
    };

    root.userData.seaPlaza = seaApi;
  }

  function applyNightLand(k) {
    for (const r of nightLand.mats) {
      r.mat.emissive.copy(r.dayCol).lerp(r.nightCol, k);
      r.mat.emissiveIntensity = r.dayI + (r.nightI - r.dayI) * k;
    }
    for (const l of nightLand.lights) {
      if (l.flood) continue;
      l.light.intensity = l.base * (l.day + (1 - l.day) * k);
    }
    for (const s of nightLand.sprites) s.sp.material.opacity = s.day + (s.night - s.day) * k;
    nlLensMat.color.copy(NL_LENS_DAY).lerp(NL_LENS_NIGHT, k);
    nlGlowMat.opacity = 0.64 * k;
    if (nightLand.lampGlowMat) nightLand.lampGlowMat.opacity = 0.62 * k;
    nlBeamMat.opacity = 0.17 * k;
    // v3.14.3 — 12지신 광장 무드등 · 중앙 제단 조명 (렌즈·빛 원뿔·빛망울·바닥 웅덩이·고리를 밤에 맞춰 점등)
    const z = nightLand.zodiac;
    if (z) {
      z.lensMat.color.copy(z.lensDay).lerp(z.lensNight, k);
      z.beamMat.opacity = z.beamNight * k;
      z.glowMat.opacity = z.glowNight * k;
      z.poolMat.opacity = z.poolNight * k;
      z.centerPoolMat.opacity = z.centerPoolNight * k;
      z.ringMat.opacity = z.ringNight * k;
    }
    // v3.14.5 — 광장 공동 발원 원판 무드등 (빛 원뿔 · 빛망울 · 바닥 웅덩이 · 빛 고리를 밤에 맞춰 점등)
    const vw = nightLand.vow;
    if (vw) {
      vw.beamMat.opacity = vw.beamNight * k;
      vw.glowMat.opacity = vw.glowNight * k;
      vw.poolMat.opacity = vw.poolNight * k;
      vw.lampPoolMat.opacity = vw.lampPoolNight * k;
      vw.ringMat.opacity = vw.ringNight * k;
    }
    // v3.14.5 — 제3대웅전 오름길 돌계단 스텝등 · 금빛 발광 라인
    const st = nightLand.stairs;
    if (st) {
      st.lineMat.opacity = st.lineNight * k;
      st.poolMat.opacity = st.poolNight * k;
      st.glowMat.opacity = st.glowNight * k;
      st.lensMat.color.copy(st.lensDay).lerp(st.lensNight, k);
    }
    // v3.18.0 — 해상 돌다리 · 바다 광장 야간 가산 광 (빛 웅덩이·고리·등대 빛줄기·렌즈)
    if (nightLand.sea && nightLand.sea.apply) nightLand.sea.apply(k);
  }
  nightLand.photoRec = nlHealPhotoRec;

  const _tmA = new THREE.Color(), _tmB = new THREE.Color();
  function tmColor(name, out) { return out.copy(TM_P[tm_a][name]).lerp(TM_P[tm_b][name], tm_k); }
  let tm_a = 'day', tm_b = 'sunset', tm_k = 0;
  function applyTimeMood(t) {
    const tt = Math.max(0, Math.min(2, t));
    tm_a = tt <= 1 ? 'day' : 'sunset';
    tm_b = tt <= 1 ? 'sunset' : 'night';
    tm_k = tt <= 1 ? tt : tt - 1;
    const A = TM_P[tm_a], B = TM_P[tm_b], k = tm_k;
    const nm = (name) => A[name] + (B[name] - A[name]) * k;
    // 하늘
    tmColor('skyTop', skyMat.uniforms.top.value);
    tmColor('skyMid', skyMat.uniforms.mid.value);
    tmColor('skyBot', skyMat.uniforms.bot.value);
    tmColor('warmCol', skyMat.uniforms.uWarmCol.value);
    tmColor('glowCol', skyMat.uniforms.uGlowCol.value);
    tmColor('coreCol', skyMat.uniforms.uCoreCol.value);
    tmColor('horizon', skyMat.uniforms.uHorizon.value);
    tmColor('sunDir', skyMat.uniforms.sunDir.value);
    skyMat.uniforms.uWarmAmt.value = nm('warmAmt');
    skyMat.uniforms.uGlowAmt.value = nm('glowAmt');
    skyMat.uniforms.uCoreAmt.value = nm('coreAmt');
    const nightAmt = nm('night');
    skyMat.uniforms.uNight.value = nightAmt;
    // 해 / 달 스프라이트
    tmColor('sunGlowCol', sunGlow.material.color);
    tmColor('sunCoreCol', sunCore.material.color);
    sunGlow.material.opacity = nm('sunGlowOp');
    sunCore.material.opacity = nm('sunCoreOp');
    const gs = nm('sunGlowScale'), cs = nm('sunCoreScale');
    sunGlow.scale.set(gs, gs, 1); sunCore.scale.set(cs, cs, 1);
    const sd = skyMat.uniforms.sunDir.value;
    sunGlow.position.copy(sd).multiplyScalar(206);
    sunCore.position.copy(sd).multiplyScalar(206);
    // 바다
    seaMat.uniforms.uSunDir.value.copy(sd);
    tmColor('seaDeep', seaMat.uniforms.uDeep.value);
    tmColor('seaShallow', seaMat.uniforms.uShallow.value);
    tmColor('seaSun', seaMat.uniforms.uSunCol.value);
    tmColor('seaFoam', seaMat.uniforms.uFoamCol.value);
    tmColor('hazeWarm', seaMat.uniforms.uHazeWarm.value);
    tmColor('hazeCool', seaMat.uniforms.uHazeCool.value);
    // 조명
    tmColor('hemiSky', hemi.color); tmColor('hemiGround', hemi.groundColor);
    hemi.intensity = nm('hemiI');
    tmColor('sunCol', sun.color);
    sun.intensity = nm('sunI');
    sun.position.set(A.sunPos.x + (B.sunPos.x - A.sunPos.x) * k, A.sunPos.y + (B.sunPos.y - A.sunPos.y) * k, A.sunPos.z + (B.sunPos.z - A.sunPos.z) * k);
    // 안개 · 노출 · 야간 등불 배율
    tmColor('fog', timeMood.fogColor);
    timeMood.fogNear = nm('fogNear'); timeMood.fogFar = nm('fogFar');
    timeMood.exposure = nm('exposure');
    timeMood.envMul = nm('envMul');
    timeMood.litMul = nm('litMul');
    timeMood.spotMul = nm('spotMul');
    timeMood.statueMul = nm('statueMul');
    timeMood.night = nightAmt;
    timeMood.cur = tt;
    timeMood.key = tt <= 0.35 ? 'day' : (tt < 1.65 ? 'sunset' : 'night');
    renderer.toneMappingExposure = timeMood.exposure;
    if (statueLight) statueLight.intensity = 1.25 * nm('statueMul');
    if (parkLight) parkLight.intensity = 1.05 * nm('parkMul');
    if (typeof hall3AltarLight !== 'undefined' && hall3AltarLight) hall3AltarLight.intensity = 34 * (1 + 0.35 * nightAmt);
    if (backGlowLight) backGlowLight.intensity = 11 * (1 + 0.35 * nightAmt);
    tmColor('stoneLamp', stoneLampMat.color);
    for (const w of nightWarmMats) w.m.emissiveIntensity = w.day + (w.night - w.day) * nightAmt;
    for (const r of warmRest) r.l.intensity = r.base * (1 + 0.5 * nightAmt);
    // v3.14.2 — 사찰 야간 경관조명 (대불 투광등 · 전각·문 처마등 · 재질 발광)
    applyNightLand(nightAmt);
    // v3.16.0 — 기후(날씨) 톤 보정: 시간대 기본값을 보관한 뒤 현재 기후 가중치를 다시 입힌다
    tmBase.top.copy(skyMat.uniforms.top.value); tmBase.mid.copy(skyMat.uniforms.mid.value); tmBase.bot.copy(skyMat.uniforms.bot.value);
    tmBase.horizon.copy(skyMat.uniforms.uHorizon.value);
    tmBase.warmCol.copy(skyMat.uniforms.uWarmCol.value); tmBase.glowCol.copy(skyMat.uniforms.uGlowCol.value); tmBase.coreCol.copy(skyMat.uniforms.uCoreCol.value);
    tmBase.warmAmt = nm('warmAmt'); tmBase.glowAmt = nm('glowAmt'); tmBase.coreAmt = nm('coreAmt'); tmBase.uNight = nightAmt;
    tmBase.fog.copy(timeMood.fogColor); tmBase.fogNear = timeMood.fogNear; tmBase.fogFar = timeMood.fogFar;
    tmBase.exposure = timeMood.exposure; tmBase.envMul = timeMood.envMul;
    tmBase.sunI = sun.intensity; tmBase.hemiI = hemi.intensity;
    tmBase.sunGlowCol.copy(sunGlow.material.color); tmBase.sunCoreCol.copy(sunCore.material.color);
    tmBase.sunGlowOp = sunGlow.material.opacity; tmBase.sunCoreOp = sunCore.material.opacity;
    tmBase.seaDeep.copy(seaMat.uniforms.uDeep.value); tmBase.seaShallow.copy(seaMat.uniforms.uShallow.value);
    tmBase.seaSun.copy(seaMat.uniforms.uSunCol.value); tmBase.seaFoam.copy(seaMat.uniforms.uFoamCol.value);
    tmBase.hazeWarm.copy(seaMat.uniforms.uHazeWarm.value); tmBase.hazeCool.copy(seaMat.uniforms.uHazeCool.value);
    applyWeatherMood();
  }
  function autoHourParam(h) {
    const sm = (x) => { const q = Math.max(0, Math.min(1, x)); return q * q * (3 - 2 * q); };
    if (h >= 6 && h < 17) return 0;
    if (h >= 17 && h < 18) return sm(h - 17);
    if (h >= 18 && h < 19) return 1 + sm(h - 18);
    if (h >= 19) return 2;
    if (h < 5.5) return 2;
    return 2 * (1 - sm((h - 5.5) / 0.5));
  }
  function realHour() {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  }
  function setTimeMode(mode, opts = {}) {
    const m = (mode === 'day' || mode === 'night' || mode === 'auto') ? mode : 'auto';
    timeMood.mode = m;
    if (m === 'auto') {
      timeMood.hour = timeMood.hourOverride != null ? timeMood.hourOverride : realHour();
      timeMood.target = autoHourParam(timeMood.hour);
    } else {
      timeMood.target = m === 'night' ? 2 : 0;
    }
    if (opts.instant) {
      timeMood.cur = timeMood.target;
      timeMood.instant = false;   // v3.14.11 — 즉시 적용 후 예약된 '한 번에 99 점프' 플래그를 꿎는다(프리웜 밤↔낮 복원 뒤 낮→밤으로 튀는 것 방지)
      applyTimeMood(timeMood.cur);
    }
    return m;
  }
  /* 검증 · 시연용: 자동 모드의 시간을 특정 시각으로 고정 (setTimeHour(null) 이면 실제 시간으로 복귀) */
  function setTimeHour(h) {
    if (h == null) { timeMood.hourOverride = null; return null; }
    timeMood.hourOverride = ((Number(h) % 24) + 24) % 24;
    timeMood.hour = timeMood.hourOverride;
    if (timeMood.mode === 'auto') { timeMood.target = autoHourParam(timeMood.hour); timeMood.cur = timeMood.target; applyTimeMood(timeMood.cur); }
    return timeMood.hour;
  }
  function updateTimeMood(dt) {
    let target;
    if (timeMood.mode === 'auto') {
      timeMood.hour = timeMood.hourOverride != null ? timeMood.hourOverride : realHour();
      target = autoHourParam(timeMood.hour);
    } else {
      target = timeMood.mode === 'night' ? 2 : 0;
    }
    timeMood.target = target;
    const diff = target - timeMood.cur;
    if (Math.abs(diff) > 0.0004) {
      const step = timeMood.instant ? 99 : Math.min(Math.abs(diff), dt * 1.15);
      timeMood.instant = false;
      applyTimeMood(timeMood.cur + Math.sign(diff) * step);
    }
  }

  /* ══════════ v3.16.0 — 기후(날씨) 시스템 ══════════
     · 모드: auto(계절 가중치 자동 순환 · 네트워크 없음) / clear / rain / snow / fog
     · 시각: 단일 LineSegments 빗줄기 480줄 · 단일 Points 눈송이 440개 · scene.fog·하늘·빛 톤을 1.7초에 걸쳐 lerp
     · 성능: 새 PointLight 0개 · shadowMap 설정 건드리지 않음 · 파티클은 위치 버퍼만 갱신(카메라 주변 ±14m 재사용) */
  const WEATHER_MODES = ['auto', 'clear', 'rain', 'snow', 'fog'];
  const WEATHER_KINDS = ['rain', 'snow', 'fog'];
  const WEATHER_HOLD_MIN = 44, WEATHER_HOLD_MAX = 78;   // 자동 순환: 한 기후가 머무는 초
  const WEATHER_FADE = 1.7;                             // 기후 전환 시간(초)
  const weather = {
    mode: 'auto', target: 'clear', cur: 'clear',
    w: { rain: 0, snow: 0, fog: 0 },
    clock: 0, nextAt: 0, season: 'winter'
  };
  const WC = (hex) => new THREE.Color(hex);
  /* 기후별 색·안개·빛 팔레트 — day/night 두 끝점을 시간대 밤 정도(n)로 섞어 쓴다 */
  const WEATHER_PAL = {
    rain: {
      strength: 0.86, hideSun: 0.95, dimWarm: 0.70,
      day: { top: WC(0x3a4a5e), mid: WC(0x6b7c8c), bot: WC(0xa3b1bc), fog: WC(0x8d9ca8), near: 30, far: 96,
        sun: 0.40, hemi: 0.70, exposure: 0.93, env: 0.78, seaDeep: WC(0x1b3a4f), seaShallow: WC(0x40697d), seaSun: WC(0x9fb2c0) },
      night: { top: WC(0x04070f), mid: WC(0x0c1524), bot: WC(0x172337), fog: WC(0x162030), near: 24, far: 74,
        sun: 0.52, hemi: 0.80, exposure: 0.94, env: 0.46, seaDeep: WC(0x04101c), seaShallow: WC(0x132a3a), seaSun: WC(0x51677e) }
    },
    snow: {
      strength: 0.72, hideSun: 0.78, dimWarm: 0.52,
      day: { top: WC(0x54779f), mid: WC(0xa3c0d6), bot: WC(0xe9f0f4), fog: WC(0xd3dfe8), near: 28, far: 92,
        sun: 0.66, hemi: 1.0, exposure: 1.0, env: 0.92, seaDeep: WC(0x1d4f76), seaShallow: WC(0x5a8ea6), seaSun: WC(0xd7e2ec) },
      night: { top: WC(0x05091a), mid: WC(0x0f1a33), bot: WC(0x22334f), fog: WC(0x1b2840), near: 24, far: 80,
        sun: 0.60, hemi: 0.88, exposure: 0.95, env: 0.55, seaDeep: WC(0x051528), seaShallow: WC(0x172f49), seaSun: WC(0x8ea6c8) }
    },
    fog: {
      strength: 0.82, hideSun: 0.88, dimWarm: 0.60,
      day: { top: WC(0x7b919e), mid: WC(0xaebfc8), bot: WC(0xd9e2e3), fog: WC(0xc4d1d5), near: 24, far: 120,
        sun: 0.55, hemi: 0.98, exposure: 0.97, env: 0.82, seaDeep: WC(0x5f7e8f), seaShallow: WC(0x9db6bf), seaSun: WC(0xe2e9ea) },
      /* v3.17.0 — 안개 완화: 예전 near 7~8 / far 40~52 는 마당·법당·부처님까지 뿌옇게 덮었다.
         이제 원경 산세·처마 끝에만 옅게 산안개가 걸리고, 가까운 법당·불상·도반은 선명하게 보인다 */
      night: { top: WC(0x070c16), mid: WC(0x121b29), bot: WC(0x212e3e), fog: WC(0x1e2a38), near: 18, far: 100,
        sun: 0.56, hemi: 0.82, exposure: 0.93, env: 0.42, seaDeep: WC(0x0a1622), seaShallow: WC(0x1c3040), seaSun: WC(0x7f95a8) }
    }
  };
  /* 시간대(applyTimeMood) 기본값 보관 — 기후 톤은 매번 여기서부터 계산한다(누적 곱 없음) */
  const tmBase = {
    top: WC(0x2366bd), mid: WC(0x8ac6ee), bot: WC(0xe8f1ee), horizon: WC(0xccdbdf),
    warmCol: WC(0xffcc8a), glowCol: WC(0xffb861), coreCol: WC(0xffdb99),
    warmAmt: 0.72, glowAmt: 0.42, coreAmt: 0.55, uNight: 0,
    fog: WC(0xcfeaf2), fogNear: 46, fogFar: 135,
    exposure: 0.96, envMul: 1, sunI: 1.75, hemiI: 1.0,
    sunGlowCol: WC(0xffc987), sunCoreCol: WC(0xfff1cf), sunGlowOp: 0.72, sunCoreOp: 0.95,
    seaDeep: WC(0x135a8a), seaShallow: WC(0x3cb6d2), seaSun: WC(0xffd592), seaFoam: WC(0xfffaf0), hazeWarm: WC(0xffdcae), hazeCool: WC(0xcfe4ee)
  };
  const _wCol = new THREE.Color();
  function _wMix(a, b, n) { return _wCol.copy(a).lerp(b, n); }

  /* ── 비 — 단일 LineSegments (480줄 · 정점 960개) ── */
  const RAIN_N = 480, SNOW_N = 440;
  const weatherRig = new THREE.Group();
  weatherRig.name = 'weatherRig';
  root.add(weatherRig);
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(RAIN_N * 6);
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xc9dcee, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false; rainLines.visible = false; rainLines.renderOrder = 5; rainLines.name = 'weatherRain';
  weatherRig.add(rainLines);
  const rainDrop = new Float32Array(RAIN_N * 5);      // x, y, z, 낙하 속도, 빗줄기 길이
  const RAIN_WIND_X = 2.0, RAIN_WIND_Z = 0.5, WEATHER_HALF = 14, WEATHER_SPAN = 28, WEATHER_BAND = 19;
  function seedRain(cx, cy, cz) {
    for (let i = 0; i < RAIN_N; i++) {
      const j = i * 5;
      rainDrop[j] = cx + (Math.random() - 0.5) * WEATHER_SPAN;
      rainDrop[j + 1] = cy - 8 + Math.random() * WEATHER_BAND;
      rainDrop[j + 2] = cz + (Math.random() - 0.5) * WEATHER_SPAN;
      rainDrop[j + 3] = 15 + Math.random() * 8;
      rainDrop[j + 4] = 0.42 + Math.random() * 0.52;
    }
  }
  let rainSeeded = false;
  function updateRain(dt, opacity, cx, cy, cz) {
    rainMat.opacity = opacity;
    if (opacity <= 0.004) { if (rainLines.visible) rainLines.visible = false; return; }
    if (!rainSeeded) { seedRain(cx, cy, cz); rainSeeded = true; }
    if (!rainLines.visible) rainLines.visible = true;
    const loY = cy - 8;
    for (let i = 0; i < RAIN_N; i++) {
      const j = i * 5, k = i * 6;
      let x = rainDrop[j] + RAIN_WIND_X * dt, y = rainDrop[j + 1] - rainDrop[j + 3] * dt, z = rainDrop[j + 2] + RAIN_WIND_Z * dt;
      if (y < loY) y += WEATHER_BAND;
      if (x < cx - WEATHER_HALF) x += WEATHER_SPAN; else if (x > cx + WEATHER_HALF) x -= WEATHER_SPAN;
      if (z < cz - WEATHER_HALF) z += WEATHER_SPAN; else if (z > cz + WEATHER_HALF) z -= WEATHER_SPAN;
      rainDrop[j] = x; rainDrop[j + 1] = y; rainDrop[j + 2] = z;
      const len = rainDrop[j + 4];
      rainPos[k] = x; rainPos[k + 1] = y; rainPos[k + 2] = z;
      rainPos[k + 3] = x - 0.16 * len; rainPos[k + 4] = y + len; rainPos[k + 5] = z - 0.04 * len;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  /* ── 눈 — 부드러운 원형 그라데이션 CanvasTexture + 단일 Points (440개) ── */
  const snowTex = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.92)');
    gr.addColorStop(0.7, 'rgba(240,247,255,0.38)');
    gr.addColorStop(1, 'rgba(240,247,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_N * 3);
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ map: snowTex, color: 0xf6faff, size: 0.15, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
  const snowPts = new THREE.Points(snowGeo, snowMat);
  snowPts.frustumCulled = false; snowPts.visible = false; snowPts.renderOrder = 5; snowPts.name = 'weatherSnow';
  weatherRig.add(snowPts);
  const snowDrop = new Float32Array(SNOW_N * 7);     // x, y, z, 낙하 속도, 좌우 흔들림 폭, 흔들림 주기, 위상
  function seedSnow(cx, cy, cz) {
    for (let i = 0; i < SNOW_N; i++) {
      const j = i * 7;
      snowDrop[j] = cx + (Math.random() - 0.5) * WEATHER_SPAN;
      snowDrop[j + 1] = cy - 8 + Math.random() * WEATHER_BAND;
      snowDrop[j + 2] = cz + (Math.random() - 0.5) * WEATHER_SPAN;
      snowDrop[j + 3] = 0.9 + Math.random() * 1.2;
      snowDrop[j + 4] = 0.28 + Math.random() * 0.62;
      snowDrop[j + 5] = 0.35 + Math.random() * 0.65;
      snowDrop[j + 6] = Math.random() * Math.PI * 2;
    }
  }
  let snowSeeded = false;
  function updateSnow(time, dt, opacity, cx, cy, cz) {
    snowMat.opacity = opacity;
    if (opacity <= 0.004) { if (snowPts.visible) snowPts.visible = false; return; }
    if (!snowSeeded) { seedSnow(cx, cy, cz); snowSeeded = true; }
    if (!snowPts.visible) snowPts.visible = true;
    const loY = cy - 8;
    for (let i = 0; i < SNOW_N; i++) {
      const j = i * 7, k = i * 3;
      const sw = snowDrop[j + 4], fr = snowDrop[j + 5], ph = snowDrop[j + 6];
      let x = snowDrop[j] + (Math.sin(time * fr + ph) * sw + 0.22) * dt;
      let y = snowDrop[j + 1] - snowDrop[j + 3] * dt;
      let z = snowDrop[j + 2] + Math.cos(time * fr * 0.8 + ph) * sw * 0.6 * dt;
      if (y < loY) y += WEATHER_BAND;
      if (x < cx - WEATHER_HALF) x += WEATHER_SPAN; else if (x > cx + WEATHER_HALF) x -= WEATHER_SPAN;
      if (z < cz - WEATHER_HALF) z += WEATHER_SPAN; else if (z > cz + WEATHER_HALF) z -= WEATHER_SPAN;
      snowDrop[j] = x; snowDrop[j + 1] = y; snowDrop[j + 2] = z;
      snowPos[k] = x; snowPos[k + 1] = y; snowPos[k + 2] = z;
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  /* 시간대 기본값(tmBase) + 기후 가중치 → 하늘·안개·빛·바다 톤 최종값 */
  function applyWeatherMood() {
    const U = skyMat.uniforms;
    U.top.value.copy(tmBase.top); U.mid.value.copy(tmBase.mid); U.bot.value.copy(tmBase.bot);
    U.uHorizon.value.copy(tmBase.horizon);
    U.uWarmCol.value.copy(tmBase.warmCol); U.uGlowCol.value.copy(tmBase.glowCol); U.uCoreCol.value.copy(tmBase.coreCol);
    U.uWarmAmt.value = tmBase.warmAmt; U.uGlowAmt.value = tmBase.glowAmt; U.uCoreAmt.value = tmBase.coreAmt;
    U.uNight.value = tmBase.uNight;
    sunGlow.material.color.copy(tmBase.sunGlowCol); sunCore.material.color.copy(tmBase.sunCoreCol);
    sunGlow.material.opacity = tmBase.sunGlowOp; sunCore.material.opacity = tmBase.sunCoreOp;
    sun.intensity = tmBase.sunI; hemi.intensity = tmBase.hemiI;
    timeMood.fogColor.copy(tmBase.fog); timeMood.fogNear = tmBase.fogNear; timeMood.fogFar = tmBase.fogFar;
    timeMood.exposure = tmBase.exposure; timeMood.envMul = tmBase.envMul;
    seaMat.uniforms.uDeep.value.copy(tmBase.seaDeep); seaMat.uniforms.uShallow.value.copy(tmBase.seaShallow);
    seaMat.uniforms.uSunCol.value.copy(tmBase.seaSun); seaMat.uniforms.uFoamCol.value.copy(tmBase.seaFoam);
    seaMat.uniforms.uHazeWarm.value.copy(tmBase.hazeWarm); seaMat.uniforms.uHazeCool.value.copy(tmBase.hazeCool);
    const wR = weather.w.rain, wS = weather.w.snow, wF = weather.w.fog;
    if (wR + wS + wF < 0.001) { renderer.toneMappingExposure = timeMood.exposure; return; }
    const n = tmBase.uNight;   // 0 낮 ~ 1 밤
    let hide = 0, dim = 0;
    for (const k of WEATHER_KINDS) {
      const wk = weather.w[k]; if (wk < 0.001) continue;
      const P = WEATHER_PAL[k], s = wk * P.strength;
      U.top.value.lerp(_wMix(P.day.top, P.night.top, n), s);
      U.mid.value.lerp(_wMix(P.day.mid, P.night.mid, n), s);
      U.bot.value.lerp(_wMix(P.day.bot, P.night.bot, n), s);
      U.uHorizon.value.lerp(_wMix(P.day.fog, P.night.fog, n), wk * 0.9);
      timeMood.fogColor.lerp(_wMix(P.day.fog, P.night.fog, n), wk);
      timeMood.fogNear += ((P.day.near + (P.night.near - P.day.near) * n) - timeMood.fogNear) * wk;
      timeMood.fogFar += ((P.day.far + (P.night.far - P.day.far) * n) - timeMood.fogFar) * wk;
      sun.intensity *= 1 - wk * (1 - (P.day.sun + (P.night.sun - P.day.sun) * n));
      hemi.intensity *= 1 - wk * (1 - (P.day.hemi + (P.night.hemi - P.day.hemi) * n));
      timeMood.exposure *= 1 - wk * (1 - (P.day.exposure + (P.night.exposure - P.day.exposure) * n));
      timeMood.envMul *= 1 - wk * (1 - (P.day.env + (P.night.env - P.day.env) * n));
      seaMat.uniforms.uDeep.value.lerp(_wMix(P.day.seaDeep, P.night.seaDeep, n), wk);
      seaMat.uniforms.uShallow.value.lerp(_wMix(P.day.seaShallow, P.night.seaShallow, n), wk);
      seaMat.uniforms.uSunCol.value.lerp(_wMix(P.day.seaSun, P.night.seaSun, n), wk);
      seaMat.uniforms.uHazeWarm.value.lerp(_wMix(P.day.fog, P.night.fog, n), wk * 0.5);
      seaMat.uniforms.uHazeCool.value.lerp(_wMix(P.day.fog, P.night.fog, n), wk * 0.5);
      hide += wk * P.hideSun; dim += wk * P.dimWarm;
    }
    hide = Math.min(1, hide); dim = Math.min(1, dim);
    // 해·달 광휘와 별은 흐린 날씨에 가리고, 노을 기운은 누그러뜨린다
    sunGlow.material.opacity = tmBase.sunGlowOp * (1 - 0.92 * hide);
    sunCore.material.opacity = tmBase.sunCoreOp * (1 - 0.95 * hide);
    U.uNight.value = tmBase.uNight * (1 - 0.88 * hide);
    U.uWarmAmt.value = tmBase.warmAmt * (1 - 0.70 * dim);
    U.uGlowAmt.value = tmBase.glowAmt * (1 - 0.78 * dim);
    U.uCoreAmt.value = tmBase.coreAmt * (1 - 0.80 * dim);
    renderer.toneMappingExposure = timeMood.exposure;
  }

  /* 계절 가중치 — 겨울(12~2월)은 맑음·안개·눈 비중이 높고 간헐적 비도 가능 */
  function weatherSeason(month) {
    if (month === 11 || month === 0 || month === 1) return 'winter';
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    return 'autumn';
  }
  const WEATHER_AUTO_W = {
    winter: { clear: 3.0, fog: 2.2, snow: 4.0, rain: 0.9 },
    spring: { clear: 4.0, fog: 1.5, rain: 2.8, snow: 0.3 },
    summer: { clear: 3.2, fog: 1.1, rain: 3.6, snow: 0 },
    autumn: { clear: 3.8, fog: 1.8, rain: 1.7, snow: 0.3 }
  };
  function pickAutoWeather(initial) {
    weather.season = weatherSeason(new Date().getMonth());
    const table = WEATHER_AUTO_W[weather.season];
    const prev = weather.target;
    let total = 0;
    for (const k of ['clear', ...WEATHER_KINDS]) total += table[k] * (k === prev ? 0.1 : 1);
    let r = Math.random() * total, pick = 'clear';
    for (const k of ['clear', ...WEATHER_KINDS]) { r -= table[k] * (k === prev ? 0.1 : 1); if (r <= 0) { pick = k; break; } }
    weather.target = pick;
    const hold = WEATHER_HOLD_MIN + Math.random() * (WEATHER_HOLD_MAX - WEATHER_HOLD_MIN);
    weather.nextAt = weather.clock + (initial ? hold * 0.75 : hold);
  }
  function setWeatherMode(mode, opts = {}) {
    const m = WEATHER_MODES.includes(mode) ? mode : 'auto';
    weather.mode = m;
    if (m === 'auto') {
      weather.nextAt = 0;             // 다음 update 에서 계절 가중치로 새 기후를 고른다
      if (opts.instant) {
        pickAutoWeather(true);
        for (const k of WEATHER_KINDS) weather.w[k] = weather.target === k ? 1 : 0;
        weather.cur = weather.target;
        applyWeatherMood();
      }
    } else {
      weather.target = m; weather.nextAt = 0;
      if (opts.instant) {
        for (const k of WEATHER_KINDS) weather.w[k] = m === k ? 1 : 0;
        weather.cur = m;
        applyWeatherMood();
      }
    }
    return m;
  }
  function updateWeather(time, dt, cam) {
    weather.clock += dt;
    if (weather.mode === 'auto' && weather.clock >= weather.nextAt) pickAutoWeather(weather.nextAt === 0);
    let changed = false;
    for (const k of WEATHER_KINDS) {
      const tgt = weather.target === k ? 1 : 0, curW = weather.w[k];
      if (curW === tgt) continue;
      const step = dt / WEATHER_FADE;
      weather.w[k] = curW + Math.max(-step, Math.min(step, tgt - curW));
      changed = true;
    }
    let dom = 'clear', best = 0.5;
    for (const k of WEATHER_KINDS) if (weather.w[k] > best) { best = weather.w[k]; dom = k; }
    weather.cur = dom;
    // v3.18.3 — 해상 광장 대불 상향 투광 빔의 날씨 보정값 (비·눈·안개일 때 조금 더 또렷하게)
    seaRig.wetK = Math.min(1, weather.w.rain + weather.w.snow + weather.w.fog);
    if (changed) applyWeatherMood();
    const cx = cam ? cam.position.x : 0, cy = cam ? cam.position.y : 5, cz = cam ? cam.position.z : 0;
    const nb = tmBase.uNight;
    updateRain(dt, weather.w.rain * (0.34 + 0.10 * nb), cx, cy, cz);
    updateSnow(time, dt, weather.w.snow * (0.86 + 0.10 * nb), cx, cy, cz);
  }
  /* v3.17.0 — 실내 안개 완화: 법당 안(또는 처마·기단 가까이)에서는 안개를 은은한 향 연기 수준으로만 남긴다.
     카메라가 법당(hallAt) 안이면 1, 문턱·처마 아래(±2.6m)면 부분 완화 → scene.fog.near/far 를 뒤로 민다. */
  const INDOOR_FOG_NEAR = 46, INDOOR_FOG_FAR = 230;
  let indoorFogMix = 0, fogNearOut = 46, fogFarOut = 135;
  function updateIndoorFog(dt, cam) {
    let f = 0;
    if (cam && cam.position && weather.w.fog > 0.001) {
      const cx = cam.position.x, cz = cam.position.z;
      if (Number.isFinite(cx) && Number.isFinite(cz)) {
        if (hallAt(cx, cz)) f = 1;
        else {
          let n = 0;
          if (hallAt(cx + 2.6, cz)) n++; if (hallAt(cx - 2.6, cz)) n++;
          if (hallAt(cx, cz + 2.6)) n++; if (hallAt(cx, cz - 2.6)) n++;
          f = n * 0.15;             // 문턱·처마 아래는 최대 0.6
        }
      }
    }
    const k = dt > 0 ? Math.min(1, 1 - Math.exp(-dt * 3.2)) : 1;
    indoorFogMix += (f - indoorFogMix) * k;
    const m = indoorFogMix;
    fogNearOut = timeMood.fogNear + (INDOOR_FOG_NEAR - timeMood.fogNear) * m;
    fogFarOut = timeMood.fogFar + (INDOOR_FOG_FAR - timeMood.fogFar) * m;
  }
  function weatherSnap() {
    return {
      mode: weather.mode, target: weather.target, cur: weather.cur, season: weather.season,
      weights: { rain: +weather.w.rain.toFixed(3), snow: +weather.w.snow.toFixed(3), fog: +weather.w.fog.toFixed(3) },
      nextIn: weather.mode === 'auto' ? +Math.max(0, weather.nextAt - weather.clock).toFixed(1) : null,
      rainLines: RAIN_N, snowFlakes: SNOW_N, rainVisible: rainLines.visible, snowVisible: snowPts.visible,
      rainOpacity: +rainMat.opacity.toFixed(3), snowOpacity: +snowMat.opacity.toFixed(3),
      fog: { color: '#' + timeMood.fogColor.getHexString(), near: Math.round(fogNearOut), far: Math.round(fogFarOut), indoor: +indoorFogMix.toFixed(2), baseNear: Math.round(timeMood.fogNear), baseFar: Math.round(timeMood.fogFar) },
      skyTop: '#' + skyMat.uniforms.top.value.getHexString(), skyMid: '#' + skyMat.uniforms.mid.value.getHexString(), skyBot: '#' + skyMat.uniforms.bot.value.getHexString(),
      sunI: +sun.intensity.toFixed(2), hemiI: +hemi.intensity.toFixed(2), exposure: +timeMood.exposure.toFixed(3),
      star: +skyMat.uniforms.uNight.value.toFixed(3), env: +timeMood.envMul.toFixed(2)
    };
  }

  function ringBell() {
    bellSwingT = 0;
    bellSwingAmp = 0.34;
  }

  /* 산언덕 큰 범종 타종 — 당목이 흔들려 종을 치고, 종이 크게 울린다 (v3.4.0) */
  function ringBigBell() {
    bigBellT = 0;
    bigBellState.tolls += 1;
    bigBellState.lastAt = Date.now();
    return { tolls: bigBellState.tolls, at: bigBellState.lastAt };
  }

  function update(time, dt, cam) {
    // v3.12.0: 낮·노을·밤 시간대 갱신 (하늘·바다·조명·별빛·야경)
    updateTimeMood(dt);
    // v3.18.0: 해상 광장 — 등대 회전 빛줄기 · 달마대사 후광 맥동 (v3.18.3: 달마대사 고정 · 대불 상향 투광 포함)
    updateSea(time, dt, cam);
    // v3.16.0: 기후(날씨) 가중치·파티클 갱신
    updateWeather(time, dt, cam);
    // v3.17.0: 실내(법당 안) 안개 추가 완화
    updateIndoorFog(dt, cam);
    fxLightCtl.I = 0;   // v3.14.11 — 이번 프레임의 공용 연출 조명 요청 초기화 (아래 연출들이 wantFxLight 로 채운다)
    skyMat.uniforms.uTime.value = time;
    const nightK = timeMood.night, litMul = timeMood.litMul, spotMul = timeMood.spotMul;
    // 연등 흔들림 · 팝 · 스포트라이트
    for (const rec of lanternList) {
      const grp = rec.group;
      grp.rotation.z = Math.sin(time * 1.25 + rec.phase) * 0.055;
      grp.rotation.x = Math.cos(time * 0.95 + rec.phase * 1.3) * 0.035;
      grp.position.y = rec.baseY + Math.sin(time * 1.6 + rec.phase) * 0.012;
      if (rec.popElastic) {
        // v3.16.1: 천장 연등 탄성 팝인 — 0 → 1.2 → 0.96 → 1 (살짝 튀었다 자리 잡는다)
        rec.popT = (rec.popT || 0) + dt;
        const want = rec.baseScale || 1;
        const kp = Math.min(1.25, rec.popT / 0.85);
        if (kp >= 1.25) { grp.scale.setScalar(want); rec.popElastic = false; }
        else grp.scale.setScalar(Math.max(0.001, want * (1 - Math.exp(-5.2 * kp) * Math.cos(9.5 * kp))));
      } else if (rec.popActive) {
        const want = rec.baseScale || 1;
        const s = grp.scale.x + (want - grp.scale.x) * Math.min(1, dt * 5.5);
        grp.scale.setScalar(s);
        if (Math.abs(want - s) < 0.02 * want) { grp.scale.setScalar(want); rec.popActive = false; }
      }
      // v3.12.0: 밤에는 소원 연등이 한층 더 환하게 빛난다 (강조 스포트라이트 포함)
      if (rec.spot > 0) rec.spot = Math.max(0, rec.spot - dt * 0.45);
      rec.bodyMat.emissiveIntensity = rec.baseEmissive * (1 + 0.55 * nightK) + rec.spot * 1.3;
      rec.glowMat.opacity = Math.min(1, 0.55 + 0.38 * nightK + rec.spot * 0.4);
      rec.glow.scale.setScalar(1.5 + 0.55 * nightK + rec.spot * 1.6);
      if (rec.tag) rec.tag.material.opacity = 1;
    }
    // v3.16.1: 소원 연등 달기 이벤트 모션 (상승 · 점등 · 도착 파문 · 꽃잎 · 공용 fxLight)
    updateLanternEvent(time, dt, cam);
    // v3.17.0: 7일 소원등 완성 만월 소원등 승천 연출 (같은 비행 연등 · 파문 · 꽃잎 · 공용 fxLight 재사용)
    updateSkyEvent(time, dt, cam);

    // 촛불 일렁임
    for (const rec of candleList) {
      const t = time * 1.0 + rec.phase;
      rec.inner.scale.y = 1.9 * (1 + 0.14 * Math.sin(time * 11 + rec.phase) + 0.07 * Math.sin(time * 23 + rec.phase * 2));
      rec.inner.scale.x = 0.82 + 0.05 * Math.sin(time * 9 + rec.phase);
      rec.inner.scale.z = rec.inner.scale.x;
      rec.inner.position.x = 0.012 * Math.sin(time * 8.5 + rec.phase);
      rec.outer.scale.y = 2.05 * (1 + 0.18 * Math.sin(time * 12 + rec.phase + 1.1) + 0.08 * Math.sin(time * 19 + rec.phase));
      rec.outer.position.x = 0.014 * Math.sin(time * 7.5 + rec.phase);
      rec.glow.material.opacity = Math.min(1, 0.66 + 0.26 * nightK + 0.18 * Math.sin(time * 13 + rec.phase) * 0.6);
      rec.glow.scale.setScalar(1.05 + 0.45 * nightK + (rec.spot > 0 ? rec.spot * 1.0 : 0));
      if (rec.popActive) {
        const want = rec.scaleTo || 1;
        const s = rec.group.scale.x + (want - rec.group.scale.x) * Math.min(1, dt * 7);
        rec.group.scale.setScalar(s);
        if (Math.abs(want - s) < 0.02) { rec.group.scale.setScalar(want); rec.popActive = false; }
      }
      if (rec.spot > 0) rec.spot = Math.max(0, rec.spot - dt * 0.4);
    }

    // 촛불 빛 · 법당 빛 미세한 일렁임 (밤에는 더 환하게)
    candleLight.intensity = baseCandleLight * (1 + 0.55 * nightK) * (0.86 + 0.12 * Math.sin(time * 8.7) + 0.06 * Math.sin(time * 15.3 + 1.2));
    hallLight.intensity = 38 * litMul * (0.95 + 0.05 * Math.sin(time * 1.1));
    lanternLight.intensity = 20 * litMul * (0.95 + 0.05 * Math.sin(time * 0.9 + 0.3));
    haloGlow.material.opacity = 0.74 + 0.1 * Math.sin(time * 1.4);
    bodyHalo.material.opacity = 0.2 + 0.05 * Math.sin(time * 1.1 + 0.6);
    headHalo.material.opacity = 0.46 + 0.07 * Math.sin(time * 1.6 + 1.2);
    for (let i = 0; i < buddhaSpots.length; i++) {
      buddhaSpots[i].intensity = buddhaSpots[i].userData.base * spotMul * (0.96 + 0.04 * Math.sin(time * 1.7 + i * 1.3));
    }

    // 향 연기 — 천천히 피어오르며 사라진다
    if (smoke) {
      const arr = smoke.geometry.attributes.position.array;
      const seed = smoke.userData.seed;
      const base = smoke.userData.base;
      for (let i = 0; i < seed.length; i++) {
        const s = seed[i];
        s.t += dt * s.sp;
        if (s.t > 1) s.t -= 1;
        const k = s.t;
        arr[i * 3] = base.x + s.x + Math.sin(k * 6 + i) * 0.24 * k;
        arr[i * 3 + 1] = base.y + k * 2.4;
        arr[i * 3 + 2] = base.z + s.z + Math.cos(k * 5 + i * 0.7) * 0.2 * k;
      }
      smoke.geometry.attributes.position.needsUpdate = true;
      smoke.material.opacity = 0.16 + 0.05 * Math.sin(time * 0.6);
    }

    // v3.9.0 야외 공양단 — 향 연기 · 찻잔 김 피어오름
    if (altarSmoke && altarAnim.incense > 0) {
      const arr = altarSmoke.geometry.attributes.position.array;
      const seed = altarSmoke.userData.seed, base = altarSmoke.userData.base;
      for (let i = 0; i < seed.length; i++) {
        const s = seed[i];
        s.t += dt * s.sp;
        if (s.t > 1) s.t -= 1;
        const k = s.t;
        arr[i * 3] = base.x + s.x + Math.sin(k * 5 + i) * 0.24 * k;
        arr[i * 3 + 1] = base.y + k * 1.9;
        arr[i * 3 + 2] = base.z + s.z + Math.cos(k * 4 + i * 0.7) * 0.2 * k;
      }
      altarSmoke.geometry.attributes.position.needsUpdate = true;
      altarSmoke.material.opacity = 0.26 + 0.08 * Math.sin(time * 0.7);
    }
    if (altarAnim.tea > 0) {
      for (const st of altarSteam) {
        const ph = (time * 0.32 + st.userData.phase) % 1;
        st.position.y = 0.18 + ph * 0.52;
        st.position.x = Math.sin(time * 1.5 + st.userData.phase * 6) * 0.05 * ph;
        st.material.opacity = Math.sin(ph * Math.PI) * 0.5;
        st.scale.setScalar(0.7 + ph * 1.2);
      }
    }
    // v3.10.1 사찰 공양간 연출 — 따뜻한 김 · 평온 파동(빛무리 · 연잎·연꽃 잎)
    if (restSteam.length) {
      if (restFx.steamOn) {
        for (const sp of restSteam) {
          const u = sp.userData;
          const k = ((time * u.sp + u.phase) % 1);
          sp.visible = true;
          sp.position.set(-0.08 + u.ox + Math.sin(time * 1.8 + u.sw) * 0.05 * (0.4 + k), 0.97 + k * 0.66, 0.49 + u.oz + Math.cos(time * 1.4 + u.sw) * 0.035 * (0.4 + k));
          sp.material.opacity = Math.sin(Math.min(1, k / 0.85) * Math.PI) * 0.8;
          sp.scale.setScalar(0.2 + k * 0.44);
        }
      } else if (restSteam[0] && restSteam[0].visible) {
        for (const sp of restSteam) { sp.visible = false; sp.material.opacity = 0; }
      }
    }
    if (restPeaceGlow) {
      if (restFx.peace) {
        restPeaceT += dt;
        const pk = (restPeaceT % 0.85) / 0.85;
        restPeaceGlow.visible = true;
        restPeaceGlow.material.opacity = Math.sin(pk * Math.PI) * 0.34;
        restPeaceGlow.scale.setScalar(2.2 + pk * 1.1);
        for (const sp of restPetals) {
          const u = sp.userData;
          const k = ((time * u.sp + u.phase) % 1);
          const a = u.ang + time * 0.35 * u.sw;
          const rr = u.rad * (0.78 + 0.38 * k);
          sp.visible = true;
          sp.position.set(RS_REST.x + Math.cos(a) * rr, RS_REST.y + 0.10 + k * 1.5, RS_REST.z + Math.sin(a) * rr);
          sp.material.opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.95;
          sp.scale.set(0.21 + 0.06 * Math.sin(time * 2 + u.sw), 0.3, 1);
          sp.material.rotation = Math.sin(time * 1.2 + u.sw) * 0.6;
        }
      } else if (restPeaceGlow.visible) {
        restPeaceGlow.visible = false;
        for (const sp of restPetals) { sp.visible = false; sp.material.opacity = 0; }
      }
    }
    // v3.9.0 공동 이벤트 효과 — 금빛 파동(합동 타종) · 소원등 · 공동 발원
    for (const ring of bellWaves) {
      const ud = ring.userData;
      if (ud.t >= ud.dur) { if (ring.visible) ring.visible = false; continue; }
      ud.t += dt;
      if (ud.t < 0) { ring.material.opacity = 0; continue; }
      const k = Math.min(1, ud.t / ud.dur);
      const sc = 0.7 + k * 5.4 * ud.sx;
      ring.scale.set(sc, sc, 1);
      ring.material.opacity = Math.max(0, 1 - k) * Math.max(0, 1 - k) * 0.88;
    }
    for (const grp of skyLanterns) {
      const ud = grp.userData;
      if (!ud.active) continue;
      ud.t += dt;
      const k = Math.min(1, ud.t / ud.dur);
      const y = ud.y0 + k * 6.8 + k * k * 1.4;
      grp.position.set(ud.x + Math.sin(ud.t * 0.9 + ud.sway * 6) * 0.35 * k, y, ud.z + Math.cos(ud.t * 0.7 + ud.sway * 5) * 0.28 * k);
      grp.rotation.y = ud.t * 0.4 + ud.sway;
      const fade = k < 0.08 ? k / 0.08 : (k > 0.78 ? Math.max(0, (1 - k) / 0.22) : 1);
      ud.mats[0].opacity = fade; ud.mats[1].opacity = fade; ud.flameMat.opacity = fade; ud.sprMat.opacity = fade;
      ud.mats[0].emissiveIntensity = 0.85 + 0.25 * Math.sin(time * 6 + ud.sway * 9);
      if (k >= 1) { ud.active = false; grp.visible = false; }
    }
    for (const { ring, spr } of vowBursts) {
      const ud = ring.userData;
      if (ud.t < ud.dur) {
        ud.t += dt;
        const k = Math.max(0, Math.min(1, ud.t / ud.dur));
        const sc = 0.9 + k * 2.6;
        ring.scale.set(sc, sc, 1);
        ring.material.opacity = Math.max(0, 1 - k) * 0.85;
        if (k >= 1) ring.visible = false;
      }
      const sd = spr.userData;
      if (sd.t < sd.dur) {
        sd.t += dt;
        const k = Math.max(0, Math.min(1, sd.t / sd.dur));
        spr.position.set(VOW_SPOT.x, 2.5 + k * 1.1, VOW_SPOT.z);
        spr.material.opacity = k < 0.1 ? k / 0.1 : (k > 0.75 ? Math.max(0, (1 - k) / 0.25) : 1);
        if (k >= 1) spr.visible = false;
      }
    }
    // v3.11.0 — 공동 발원: 발원석에서 피어올라 광장 위로 사라지는 금빛 연꽃잎 + 빛기둥
    if (vowRise.t < vowRise.dur) {
      vowRise.t += dt;
      const kr = Math.max(0, Math.min(1, vowRise.t / vowRise.dur));
      vowRise.beamMat.opacity = Math.sin(Math.min(1, kr * 1.12) * Math.PI) * 0.55;
      vowRise.beam.scale.set(1 + kr * 0.55, 1 + kr * 0.16, 1 + kr * 0.55);
      vowRise.beam.rotation.y += dt * 0.5;
      for (let i = 0; i < vowRise.seed.length; i++) {
        const s = vowRise.seed[i];
        const tt = Math.max(0, vowRise.t - s.delay);
        const p = Math.min(1, tt / (vowRise.dur - 0.6));
        const ang = s.a + tt * 0.85 * s.spin;
        const rad = s.r + Math.sin(p * Math.PI) * 0.95;
        dummy.position.set(VOW_SPOT.x + Math.cos(ang) * rad, 0.35 + p * 4.8 * s.up, VOW_SPOT.z + Math.sin(ang) * rad);
        dummy.rotation.set(p * 2.1 + s.a, ang, p * 1.3);
        const live = p >= 1 ? 0 : (0.45 + Math.sin(Math.min(1, p * 1.25) * Math.PI) * 0.85);
        dummy.scale.set(s.s * live * 1.55, s.s * live * 0.82, s.s * live * 0.55);
        dummy.updateMatrix();
        vowRise.petals.setMatrixAt(i, dummy.matrix);
      }
      vowRise.petals.instanceMatrix.needsUpdate = true;
      vowRise.petalMat.opacity = Math.sin(Math.min(1, kr * 1.04) * Math.PI) * 0.92;
      if (vowRise.t >= vowRise.dur) {
        vowRise.t = 99; vowRise.petals.visible = false; vowRise.beam.visible = false;
        vowRise.petalMat.opacity = 0; vowRise.beamMat.opacity = 0;
        for (let i = 0; i < vowRise.seed.length; i++) { vowRise.petals.setMatrixAt(i, vowRise.zeroM); }
        vowRise.petals.instanceMatrix.needsUpdate = true;
      }
    }

    // 불전함 — 금빛 빛줄기 · 동전/연꽃잎 파티클 · 빛망울 (v3.11.1: 불전 올리기 3D 연출)
    for (const it of donateFxs) {
      const fx = it.fx;
      if (fx.t < fx.dur) {
        fx.t += dt;
        const t = fx.t;
        const k = Math.min(1, t / fx.dur);
        const win = Math.sin(Math.min(1, k * 1.06) * Math.PI);     // 0 → 1 → 0
        // 금빛 빛망울(공덕 파티클) — 투입구에서 둥글게 피어오른다
        const arr = fx.points.geometry.attributes.position.array;
        for (let i = 0; i < fx.seed.length; i++) {
          const s = fx.seed[i];
          const kk = Math.max(0, t - s.delay);
          arr[i * 3] = Math.cos(s.a) * (s.r + kk * 0.18);
          arr[i * 3 + 1] = 1.15 + kk * s.up;
          arr[i * 3 + 2] = Math.sin(s.a) * (s.r + kk * 0.18);
        }
        fx.points.geometry.attributes.position.needsUpdate = true;
        fx.points.material.opacity = Math.max(0, 1 - t / fx.dur) * 0.95;
        // 금빛 빛줄기
        fx.beamMat.opacity = win * 0.62;
        fx.beam.scale.set(1 + k * 0.45, 1 + k * 0.10, 1 + k * 0.45);
        fx.beam.rotation.y += dt * 0.55;
        // 금화 — 투입구 위로 나선을 그리며 솟아오른다
        {
          const sd = fx.coins.userData.seed;
          for (let i = 0; i < fx.coins.count; i++) {
            const s = sd[i];
            const tt = Math.max(0, t - 0.10 - s.delay);
            const p = Math.min(1, tt / (fx.dur - 0.5));
            const ang = s.a + tt * 1.5 * s.spin;
            const rad = s.r + p * 0.22;
            dummy.position.set(it.slot.x + Math.cos(ang) * rad, it.slot.y + 0.06 + p * 3.0 * s.up, it.slot.z + Math.sin(ang) * rad);
            dummy.rotation.set(p * 5.2 + s.a, ang, p * 2.4);
            const live = p >= 1 ? 0 : (0.25 + Math.sin(Math.min(1, p * 1.15) * Math.PI) * 0.9);
            const sz = s.s * live * 1.35;
            dummy.scale.set(sz, sz, sz);
            dummy.updateMatrix();
            fx.coins.setMatrixAt(i, dummy.matrix);
          }
          fx.coins.instanceMatrix.needsUpdate = true;
          fx.coinMat.opacity = win * 0.95;
        }
        // 금빛 연꽃잎
        {
          const sd = fx.petals.userData.seed;
          for (let i = 0; i < fx.petals.count; i++) {
            const s = sd[i];
            const tt = Math.max(0, t - 0.06 - s.delay);
            const p = Math.min(1, tt / (fx.dur - 0.55));
            const ang = s.a + tt * 0.8 * s.spin;
            const rad = s.r + Math.sin(p * Math.PI) * 0.55;
            dummy.position.set(it.slot.x + Math.cos(ang) * rad, it.slot.y + 0.10 + p * 2.9 * s.up, it.slot.z + Math.sin(ang) * rad);
            dummy.rotation.set(p * 2.0 + s.a, ang, p * 1.2);
            const live = p >= 1 ? 0 : (0.35 + Math.sin(Math.min(1, p * 1.2) * Math.PI) * 0.85);
            dummy.scale.set(s.s * live * 1.5, s.s * live * 0.82, s.s * live * 0.5);
            dummy.updateMatrix();
            fx.petals.setMatrixAt(i, dummy.matrix);
          }
          fx.petals.instanceMatrix.needsUpdate = true;
          fx.petalMat.opacity = win * 0.9;
        }
        // 금빛 조명 — 공용 fxLight 재사용 (라이트 수 고정 · v3.14.11)
        fx.glowI = Math.max(0, 1 - t / 1.6) * 10;
        if (fx.glowI > 0.01) wantFxLight(fx.glowI, it.slot.x, it.slot.y + 0.45 * (it.scale || 1), it.slot.z, 0xffc46a, 6);
        if (fx.t >= fx.dur) resetDonateFx(it);
      }
    }
    // 금빛 시주 봉투 — 아바타 손에서 불전함 투입구로 날아가 들어간다
    if (donateFly.t < donateFly.dur) {
      donateFly.t += dt;
      const k = Math.min(1, donateFly.t / donateFly.dur);
      const e = k * k * (3 - 2 * k);
      const f = donateFly.from, to = donateFly.to;
      donateFly.mesh.position.set(
        f.x + (to.x - f.x) * e,
        f.y + (to.y - f.y) * e + Math.sin(k * Math.PI) * 0.30,
        f.z + (to.z - f.z) * e
      );
      donateFly.mesh.rotation.y += dt * 8;
      donateFly.mesh.rotation.x = Math.sin(k * Math.PI) * 0.9;
      const fsc = 1 - 0.45 * Math.max(0, (k - 0.72) / 0.28);
      donateFly.mesh.scale.setScalar(Math.max(0.2, fsc));
      if (donateFly.t >= donateFly.dur) { donateFly.t = 99; donateFly.mesh.visible = false; }
    }

    // 삼존불 · 부처님 입상의 두광 숨결
    GZ.haloDisc.opacity = 0.24 + 0.05 * Math.sin(time * 1.15);
    haloGlowMat.opacity = 0.55 + 0.09 * Math.sin(time * 1.35 + 0.6);
    // v3.5.0: 수직 빛줄기(빛기둥) 삭제로 godRayMats 는 비어 있다
    statueLight.intensity = 1.25 * timeMood.statueMul * (0.95 + 0.05 * Math.sin(time * 0.8));
    // v3.15.2 — 본마당 청동대불 하단 업라이팅: 밤에 4방향 빛 콘·렌즈·바닥 번짐 점등 (PointLight 0개)
    if (statueInfo.uplight) {
      const U = statueInfo.uplight;
      U.coneMat.opacity = (0.42 + 0.04 * Math.sin(time * 1.7)) * nightK;
      U.lensMat.color.setHex(0x6f6656).lerp(_col.setHex(0xffe2a8), nightK);
      U.poolMat.opacity = (0.30 + 0.02 * Math.sin(time * 1.3)) * nightK;
      for (let i = 0; i < U.cones.length; i++) U.cones[i].visible = nightK > 0.02;
    }

    // 범종 흔들림
    if (bellSwingT < 7) {
      bellSwingT += dt;
      if (bellPivot) {
        bellPivot.rotation.x = Math.sin(bellSwingT * 3.4) * bellSwingAmp * Math.exp(-bellSwingT * 0.55);
        bellPivot.rotation.z = Math.sin(bellSwingT *2.6 + 0.6) * bellSwingAmp * 0.6 * Math.exp(-bellSwingT * 0.55);
      }
    } else if (bellPivot) {
      bellPivot.rotation.x *= 0.9; bellPivot.rotation.z *= 0.9;
    }

    // 산언덕 큰 범종 — 당목 스윙 + 종 흔들림 (v3.4.0 · v3.4.2 내려온 종·당목에 맞춰 각도 조율)
    if (bigBellT < 8) {
      bigBellT += dt;
      const t = bigBellT;
      const st = bigBellState.striker, pv = bigBellState.pivot;
      const A = BELL3.strikeAngle;
      if (st) {
        // 0~0.2s: 앞으로 가속해 종을 침 → 이후 감쇄 왕복
        const th = t < 0.2 ? A * Math.pow(t / 0.2, 2) : A * Math.exp(-(t - 0.2) * 2.4) * Math.cos((t - 0.2) * 8.0);
        st.rotation.z = Math.max(-A * 0.25, th);
      }
      if (pv) {
        const tau = t - 0.2;
        if (tau > 0) {
          pv.rotation.z = 0.045 * Math.exp(-tau * 0.75) * Math.sin(tau * 5.2);
          pv.rotation.x = 0.014 * Math.exp(-tau * 0.9) * Math.sin(tau * 4.1 + 0.5);
        }
      }
    } else if (bigBellState.striker) {
      bigBellState.striker.rotation.z *= 0.9;
      if (bigBellState.pivot) { bigBellState.pivot.rotation.z *= 0.9; bigBellState.pivot.rotation.x *= 0.9; }
    }

    // 행운의 소원 연못 — 동전이 포물선을 그리며 날아가 풍덩 (v3.4.0)
    if (coinFx.t < 1.6) {
      coinFx.t += dt;
      const t = coinFx.t;
      const coin = coinFx.coin;
      if (t < 0.8) {
        const k = t / 0.8;
        coin.position.set(
          coinFx.fromX + (coinFx.tx - coinFx.fromX) * k,
          1.25 + (0.1 - 1.25) * k + 4 * 1.0 * k * (1 - k),
          coinFx.fromZ + (coinFx.tz - coinFx.fromZ) * k
        );
        coin.rotation.x = t * 17; coin.rotation.z = t * 9;
      } else {
        coin.visible = false;
        const k = Math.min(1, (t - 0.8) / 0.7);
        coinFx.rings.forEach((rg, i) => {
          const kk = Math.min(1, Math.max(0, k * 1.25 - i * 0.16));
          rg.visible = kk > 0 && kk < 1;
          const sc = 0.25 + kk * 1.3;
          rg.scale.set(sc, sc * (COIN_POND.rz / COIN_POND.rx), 1);
          rg.material.opacity = Math.max(0, 1 - kk) * 0.85;
        });
      }
    }

    // 소원 돌탑 — 새로 올린 돌이 통통 튀며 내려앉는다 (v3.4.0)
    for (let i = towerDrops.length - 1; i >= 0; i--) {
      const d = towerDrops[i];
      d.t += dt;
      const k = Math.min(1, d.t / 0.45);
      const bounce = k < 1 ? (1 - k) * (1 - k) * Math.cos(k * 9.0) : 0;
      d.mesh.position.y = d.baseY + (k < 1 ? 0.85 * (1 - k) * (1 - k) : 0);
      if (k >= 1) {
        d.mesh.position.y = d.baseY;
        towerDrops.splice(i, 1);
      }
    }
    if (typeof hall3Light !== 'undefined' && hall3Light) hall3Light.intensity = 56 * litMul * (0.94 + 0.06 * Math.sin(time * 1.3));
    if (typeof hall2Light !== 'undefined' && hall2Light) hall2Light.intensity = 44 * litMul * (0.94 + 0.06 * Math.sin(time * 1.18 + 0.5));

    // 연못 · 바다 물결 · 구름 · 꽃가루
    water.position.y = 0.05 + Math.sin(time * 0.9) * 0.005;
    seaMat.uniforms.uTime.value = time;
    if (foamMat) foamMat.opacity = 0.72 + 0.12 * Math.sin(time * 1.2);
    for (let i = 0; i < foamRings.length; i++) {
      const k = 1 + 0.07 * Math.sin(time * 1.1 + i * 1.7);
      foamRings[i].scale.setScalar(foamRings[i].userData.r * k);
    }
    for (const c of clouds) {
      c.g.position.x = c.x0 + ((time * c.speed) % 140) - 20;
    }
    // v3.5.0 치유의 공원 — 연못 수면 · 소원 연꽃이 천천히 흘러간다
    if (parkWater) parkWater.position.y = HEAL_POND.waterY + Math.sin(time * 0.9) * 0.006;
    if (wishLotusState.pet) {
      const WS = wishLotusState;
      for (let i = 0; i < WS.items.length; i++) {
        const WL = WS.items[i];
        if (!WL) continue;
        WL.rad = Math.max(WL.rMin, WL.rad - WL.drift * dt);
        WL.ang += 0.02 * dt;
        const lx = HEAL_POND.x + Math.cos(WL.ang) * WL.rad;
        const lz = HEAL_POND.z + Math.sin(WL.ang) * WL.rad;
        const ly = HEAL_POND.waterY + 0.05 + Math.sin(time * 1.3 + i * 1.7) * 0.022;
        _p3.set(lx, ly - 0.02, lz); _q.setFromEuler(_e.set(0, WL.spin * time + i, 0)); _s3.set(0.62, 0.04, 0.62);
        _m4.compose(_p3, _q, _s3); WS.pad.setMatrixAt(i, _m4);
        _p3.set(lx, ly + 0.2, lz); _s3.set(0.15, 0.11, 0.15);
        _m4.compose(_p3, _q, _s3); WS.cen.setMatrixAt(i, _m4);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + WL.spin * time;
          const bx = lx + Math.cos(a) * 0.1, bz = lz + Math.sin(a) * 0.1;
          const tx = lx + Math.cos(a) * 0.5, tz = lz + Math.sin(a) * 0.5;
          _dir.set(tx - bx, 0.44, tz - bz);
          const len = _dir.length();
          _q.setFromUnitVectors(_up, _dir.normalize());   // v3.14.10 — 프레임당 Vector3.clone() 할당 제거
          _p3.set((bx + tx) / 2, ly + 0.24, (bz + tz) / 2);
          _s3.set(0.15, len, 0.15);
          _m4.compose(_p3, _q, _s3);
          WS.pet.setMatrixAt(i * 8 + k, _m4);
        }
      }
      WS.pet.instanceMatrix.needsUpdate = true; WS.cen.instanceMatrix.needsUpdate = true; WS.pad.instanceMatrix.needsUpdate = true;
    }
    // v3.12.0 — 소원 연꽃 물결 링 (연못 수면에 동심원으로 퍼진다)
    if (lotusRingFx.t < lotusRingFx.dur) {
      lotusRingFx.t += dt;
      const t = lotusRingFx.t;
      lotusRingFx.rings.forEach((r, i) => {
        const kk = (t - i * 0.30) / 1.75;
        if (kk <= 0 || kk >= 1) { r.visible = false; r.material.opacity = 0; return; }
        r.visible = true;
        const sc = 0.55 + kk * 2.9;
        r.scale.set(sc, sc, 1);
        r.material.opacity = Math.max(0, 1 - kk) * 0.85;
      });
      const gk = Math.min(1, t / 1.4);
      lotusRingFx.glow.material.opacity = Math.sin(Math.min(1, gk * 1.05) * Math.PI) * 0.55;
      lotusRingFx.glow.scale.setScalar(2.2 + gk * 1.8);
      if (t >= lotusRingFx.dur) {
        lotusRingFx.t = 99;
        lotusRingFx.rings.forEach((r) => { r.visible = false; r.material.opacity = 0; });
        lotusRingFx.glow.visible = false; lotusRingFx.glow.material.opacity = 0;
      }
    }
    // v3.12.0 — 인연의 쉼터: 보리수(인연의 나무)에서 흩날리는 벚꽃·연꽃잎
    if (shelterFx.t < shelterFx.dur) {
      shelterFx.t += dt;
      const t = shelterFx.t;
      for (const inst of [shelterFx.pink, shelterFx.pale]) {
        const list = inst.userData.list;
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          const tt = t - s.delay;
          const y = s.y0 - tt * s.fall;
          if (tt < 0 || y < 0.22) { dummy.scale.set(0, 0, 0); dummy.position.set(0, -50, 0); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); continue; }
          const a = s.a + Math.sin(tt * s.sw + s.ph) * 0.5;
          const rr = s.r * (0.82 + 0.25 * Math.sin(tt * 0.6 + s.ph));
          dummy.position.set(HEAL_SHELTER.x + Math.cos(a) * rr, y, HEAL_SHELTER.z + Math.sin(a) * rr);
          dummy.rotation.set(tt * 1.7 * s.sw + s.ph, a, tt * 1.1 * s.sw);
          dummy.scale.set(s.sz * 1.15, s.sz * 0.8, s.sz * 0.5);
          dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
      }
      const gk = Math.min(1, t / 1.2), gOut = Math.max(0, Math.min(1, (shelterFx.dur - t) / 1.0));
      shelterFx.glow.material.opacity = Math.sin(Math.min(1, gk) * Math.PI * 0.5) * gOut * 0.42;
      if (t >= shelterFx.dur) {
        shelterFx.t = 99; shelterFx.pink.visible = false; shelterFx.pale.visible = false;
        shelterFx.glow.visible = false; shelterFx.glow.material.opacity = 0;
        const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
        for (const inst of [shelterFx.pink, shelterFx.pale]) { for (let i = 0; i < inst.userData.list.length; i++) inst.setMatrixAt(i, zeroM); inst.instanceMatrix.needsUpdate = true; }
      }
    }
    // v3.12.0 — 대불 참배: 연못 위로 퍼지는 금빛 파동 + 은은한 금빛 조명
    if (healFx.t < healFx.dur) {
      healFx.t += dt;
      const k = Math.min(1, healFx.t / healFx.dur);
      const win = Math.sin(k * Math.PI);
      const sc = 3.2 + k * 7.4;
      healFx.ring.scale.set(sc, sc, 1);
      healFx.ring.material.opacity = win * 0.8;
      healFx.glowI = win * 26;
      if (healFx.glowI > 0.01) wantFxLight(healFx.glowI, HEAL_POND.x, 5.5, HEAL_POND.z, 0xffd27a, 26);
      healFx.glow.material.opacity = win * 0.34;
      if (healFx.t >= healFx.dur) { healFx.t = 99; healFx.ring.visible = false; healFx.ring.material.opacity = 0; healFx.glowI = 0; healFx.glow.visible = false; healFx.glow.material.opacity = 0; }
    }
    // v3.14.0 — 치유의 정자: 연등 흔들림 · 밤 발광 + 아기 부처님 두광 · 감로수 반짝임
    {
      const nightAmt = nightK;
      const ablPulse = ablFx.t < ablFx.dur ? Math.sin(Math.min(1, ablFx.t / ablFx.dur) * Math.PI) : 0;
      for (const L of pavRig.lanterns) {
        L.group.rotation.z = Math.sin(time * 1.22 + L.phase) * 0.06;
        L.group.rotation.x = Math.cos(time * 0.92 + L.phase * 1.3) * 0.035;
        L.bodyMat.emissiveIntensity = L.baseEm * (0.86 + 0.60 * nightAmt + 0.07 * Math.sin(time * 2.2 + L.phase));
        L.glowMat.opacity = Math.min(1, 0.42 + 0.44 * nightAmt + 0.07 * Math.sin(time * 1.9 + L.phase));
        L.glow.scale.setScalar(L.glowScale * (0.95 + 0.08 * Math.sin(time * 1.6 + L.phase) + 0.42 * nightAmt));
      }
      if (pavRig.haloGlow) {
        pavRig.haloGlow.material.opacity = 0.40 + 0.08 * Math.sin(time * 2.2) + 0.16 * ablPulse;
        pavRig.haloGlow.scale.set(1.24 + 0.08 * Math.sin(time * 1.8) + 0.22 * ablPulse, 1.24 + 0.08 * Math.sin(time * 1.8) + 0.22 * ablPulse, 1);
        pavRig.haloDiscMat.opacity = 0.72 + 0.07 * Math.sin(time * 1.7) + 0.12 * ablPulse;
        pavRig.haloRing.material.emissiveIntensity = 0.85 + 0.22 * Math.sin(time * 2.0) + 0.45 * ablPulse;
        if (pavRig.haloRing2) pavRig.haloRing2.material.emissiveIntensity = 0.70 + 0.18 * Math.sin(time * 2.3 + 0.8) + 0.38 * ablPulse;
        pavRig.babyGold.emissiveIntensity = 0.42 + 0.14 * nightAmt + 0.24 * ablPulse;
        if (pavRig.babyPhotoMat) pavRig.babyPhotoMat.emissiveIntensity = 0.27 + 0.10 * nightAmt + 0.10 * ablPulse;
        if (pavRig.babyLight) pavRig.babyLight.intensity = 1.9 + 2.8 * nightAmt + 5.2 * ablPulse;
        // v3.14.1 빛망울 6기 — 아기 부처님 둘레를 은은히 떠돈다
        if (pavRig.babyMotes) {
          const frontZ = pavRig.babyInfo ? pavRig.babyInfo.depth : 0.12;
          for (const m of pavRig.babyMotes) {
            const ang = m.a + time * 0.5;
            m.sp.position.set(Math.cos(ang) * m.r, m.y + Math.sin(time * 1.35 + m.ph) * 0.035, frontZ + 0.06 + Math.sin(ang * 0.9) * 0.04);
            const sz = m.sz * (0.85 + 0.22 * Math.sin(time * 2.1 + m.ph) + 0.35 * nightAmt + 0.65 * ablPulse);
            m.sp.scale.set(sz, sz, 1);
            m.sp.material.opacity = Math.min(1, 0.26 + 0.12 * Math.sin(time * 1.6 + m.ph) + 0.26 * nightAmt + 0.34 * ablPulse);
          }
        }
      }
      if (pavRig.waterMat) {
        pavRig.waterMat.opacity = 0.76 + 0.04 * Math.sin(time * 1.5) + 0.05 * ablPulse;
        pavRig.waterMat.emissiveIntensity = 0.42 + 0.08 * Math.sin(time * 1.2 + 0.7) + 0.34 * ablPulse;
      }
      // 밤에도 현판·안내판 글씨가 은은히 보이게 (v3.14.0)
      if (pavRig.plaqueMat) pavRig.plaqueMat.emissiveIntensity = 0.08 + 0.46 * nightAmt;
      if (pavRig.signMat) pavRig.signMat.emissiveIntensity = 0.08 + 0.46 * nightAmt;
    }
    // v3.14.0 — 관불의식: 감로수 물줄기 · 반짝이는 물방울 · 연꽃 빛 파티클 · 수반 물결 링
    if (ablFx.t < ablFx.dur) {
      ablFx.t += dt;
      const tt = ablFx.t, adur = ablFx.dur;
      const env = Math.min(1, tt / 0.20) * Math.max(0, Math.min(1, (adur - tt) / 0.45));
      ablFx.streamMat.opacity = 0.86 * env * (0.82 + 0.18 * Math.sin(time * 26));
      ablFx.stream.visible = env > 0.01;
      // 물방울 — ① 물줄기를 타고 흐르는 방울 ② 머리·어깨에서 수반으로 쏟아지는 방울 ③ 수면에 튀는 방울
      for (let i = 0; i < ablFx.drops.length; i++) {
        const d = ablFx.drops[i];
        const lt = tt - d.delay;
        if (lt < 0 || lt > d.life || !ablFx.curve) {
          dummy.scale.set(0, 0, 0); dummy.position.set(0, -50, 0); dummy.updateMatrix(); ablFx.dropInst.setMatrixAt(i, dummy.matrix); continue;
        }
        const k = lt / d.life;
        let px, py, pz, sc;
        if (d.kind === 0) {
          const u = Math.min(1, k * 1.05);
          ablFx.curve.getPoint(u, dummy.position);
          px = dummy.position.x + Math.sin(lt * 9 + d.ph) * 0.03;
          py = dummy.position.y + Math.cos(lt * 7 + d.ph) * 0.025;
          pz = dummy.position.z + Math.cos(lt * 8 + d.ph) * 0.03;
          sc = d.sz * (0.55 + 0.55 * Math.sin(Math.min(1, k * 1.04) * Math.PI));
        } else if (d.kind === 1) {
          px = ABL.frontX + 0.02 + d.ox + d.vx * lt;
          pz = ABL.z + d.oz + d.vz * lt;
          py = ABL.cascadeY + d.oy - 0.5 * 4.6 * lt * lt;
          if (py < ABL.waterY) py = ABL.waterY;
          sc = d.sz * (0.55 + 0.45 * Math.min(1, k * 4)) * (1 - 0.5 * Math.max(0, (k - 0.85) / 0.15));
        } else {
          px = ABL.x + Math.cos(d.a) * (d.r + lt * d.vr);
          pz = ABL.z + Math.sin(d.a) * (d.r + lt * d.vr);
          py = ABL.waterY + d.vy * lt - 0.5 * 3.8 * lt * lt;
          sc = d.sz * Math.sin(Math.min(1, k * 1.06) * Math.PI);
        }
        dummy.position.set(px, py, pz);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix(); ablFx.dropInst.setMatrixAt(i, dummy.matrix);
      }
      ablFx.dropInst.instanceMatrix.needsUpdate = true;
      // 연꽃 빛 파티클 (금빛 · 연분홍) — 수반 둘레를 돌며 피어오른다
      for (const inst of [ablFx.petGold, ablFx.petPink]) {
        const list = inst.userData.list;
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          const lt = tt - s.delay;
          const k = Math.min(1, lt / s.life);
          if (lt <= 0 || k >= 1) {
            dummy.scale.set(0, 0, 0); dummy.position.set(0, -50, 0); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); continue;
          }
          const ang = s.a + lt * s.spin;
          const rad = s.r + Math.sin(k * Math.PI) * 0.35;
          dummy.position.set(ABL.x + Math.cos(ang) * rad, ABL.petY0 + s.y0 + k * s.rise, ABL.z + Math.sin(ang) * rad);
          dummy.rotation.set(lt * 1.6 + s.ph, ang, lt * 1.1);
          dummy.scale.set(s.sz * 1.35 * Math.sin(k * Math.PI), s.sz * 0.55 * Math.sin(k * Math.PI), s.sz * 0.8 * Math.sin(k * Math.PI));
          dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
      }
      // 수반 수면 물결 링 (겹치지 않게 0.95초 주기로 잔물결)
      ablFx.rings.forEach((r, i) => {
        const lt = (tt + (0.95 - i * 0.32)) % 0.95;
        const kk = lt / 0.95;
        const sc = 0.32 + kk * 0.72;
        r.scale.set(sc, sc, 1);
        r.material.opacity = Math.max(0, 1 - kk) * 0.8 * env;
        r.visible = env > 0.02;
      });
      ablFx.glowGold.material.opacity = env * (0.24 + 0.06 * Math.sin(time * 5));
      ablFx.glowAqua.material.opacity = env * (0.20 + 0.05 * Math.sin(time * 4.2 + 1));
      ablFx.glowI = env * (5.2 + 1.4 * Math.sin(time * 7));
      if (ablFx.glowI > 0.01) wantFxLight(ablFx.glowI, ABL.frontX + 0.30, 1.56, ABL.z, 0xffe6b8, 8);
      if (ablFx.t >= adur) {
        ablFx.t = 99;
        ablFx.stream.visible = false; ablFx.streamMat.opacity = 0;
        ablFx.glowGold.visible = false; ablFx.glowAqua.visible = false; ablFx.glowI = 0;
        ablFx.dropInst.visible = false; ablFx.petGold.visible = false; ablFx.petPink.visible = false;
        ablFx.rings.forEach((r) => { r.visible = false; r.material.opacity = 0; });
      }
    }
    // v3.14.2 — 대불 투광등 미세한 일렁임 (밤에만)
    if (nightLand.floods.length) {
      for (let i = 0; i < nightLand.floods.length; i++) {
        const F = nightLand.floods[i];
        F.light.intensity = F.base * nightK * (0.965 + 0.035 * Math.sin(time * 1.9 + i * 1.7));
      }
    }
    if (motes) {
      motes.rotation.y = time * 0.018;
      motes.position.y = Math.sin(time * 0.45) * 0.28;
    }
    // v3.15.0 — 뒷산 다보산: 연등 발광 · 업라이팅 빛 콘 · 나선 고리·연꽃 · 폭포 · 마애불 광배 · 탑돌이/기원 이펙트 (PointLight 0개)
    {
      const D2 = DABO, H2 = D2.y;
      if (dabRig.lanternDay) dabRig.lanternDay.mat.emissiveIntensity = 0.14 + 0.95 * nightK + 0.07 * Math.sin(time * 2.1) * nightK;
      if (dabRig.lanternGlow) dabRig.lanternGlow.opacity = 0.26 * nightK;
      if (dabRig.lanternHalo) dabRig.lanternHalo.opacity = 0.40 * nightK;
      if (dabRig.stepPool) dabRig.stepPool.opacity = 0.28 * nightK;
      if (dabRig.beamMat) dabRig.beamMat.opacity = (0.30 + 0.028 * Math.sin(time * 1.7)) * nightK;
      if (dabRig.pools) dabRig.pools.opacity = (0.40 + 0.03 * Math.sin(time * 1.5)) * nightK;
      if (dabRig.padLens) dabRig.padLens.color.setHex(0x7a705e).lerp(_col.setHex(0xffe6b0), nightK);
      // 탑돌이 중에는 나선 고리·연꽃이 더 선명하고 높이 떠오른다
      dabRig.tapBoost += ((dabRig.tapOn ? 1 : 0) - dabRig.tapBoost) * Math.min(1, dt * 2.2);
      const tap = dabRig.tapBoost;
      if (dabRig.spiralG) dabRig.spiralG.rotation.y = time * (0.16 + 0.14 * tap);
      for (let i = 0; i < dabRig.spiralMat.length; i++) dabRig.spiralMat[i].opacity = (0.14 + 0.20 * nightK + 0.30 * tap) * (0.86 + 0.14 * Math.sin(time * 1.3 + i * 1.7));
      for (let i = 0; i < dabRig.lotusFl.length; i++) {
        const lf = dabRig.lotusFl[i];
        if (lf.lift > 0) lf.lift = Math.max(0, lf.lift - dt * 0.26);
        const a = lf.a0 + time * lf.spd * (1 + 0.8 * tap);
        const rr = lf.r0 + 0.25 * Math.sin(time * 0.6 + lf.ph) + 0.3 * tap;
        lf.sp.position.set(D2.x + Math.cos(a) * rr, lf.y0 + 0.32 * Math.sin(time * 0.75 + lf.ph) + lf.lift * 3.4 + 0.9 * tap, D2.z + Math.sin(a) * rr);
        lf.sp.material.opacity = Math.min(1, 0.16 + 0.32 * nightK + 0.42 * tap + lf.lift * 0.5);
        const sc = 1.2 + 0.35 * tap + lf.lift * 0.35 + 0.06 * Math.sin(time * 1.8 + lf.ph);
        lf.sp.scale.set(sc, sc, 1);
      }
      // 탑돌이 완주 금빛 고리 (1·3·7바퀴)
      if (dabRig.lapT < 3.4) {
        dabRig.lapT += dt;
        const k = dabRig.lapT / 3.2;
        dabRig.lapRing.forEach((r, i) => {
          const kk = Math.max(0, Math.min(1, k * 1.2 - i * 0.16));
          r.visible = kk > 0 && kk < 1;
          if (r.visible) { r.scale.setScalar(0.42 + kk * 0.92); r.material.opacity = (1 - kk) * 0.9; }
        });
      } else if (dabRig.lapRing.length && dabRig.lapRing[0].visible) dabRig.lapRing.forEach((r) => { r.visible = false; });
      // 보주 빛 파동 링 (탑 앞 기원)
      let orbHot = 0;
      if (dabRig.orbT < 2.4) {
        dabRig.orbT += dt;
        orbHot = Math.max(0, 1 - dabRig.orbT / 2.2);
        for (let i = 0; i < dabRig.orbRings.length; i++) {
          const r = dabRig.orbRings[i];
          const tt = dabRig.orbT - i * 0.26;
          if (tt > 0 && tt < 1.5) {
            r.visible = true;
            r.position.set(D2.x, H2 + 10.16 + tt * 2.5, D2.z);
            const sc = 0.5 + tt * 2.9; r.scale.set(sc, sc, sc);
            r.material.opacity = (1 - tt / 1.5) * 0.85;
          } else r.visible = false;
        }
        if (dabRig.orbT < 1.3) wantFxLight(11 * (1 - dabRig.orbT / 1.3), D2.x, H2 + 10.0, D2.z, 0xffd9a0, 15);
      } else if (dabRig.orbRings.length && dabRig.orbRings[0].visible) dabRig.orbRings.forEach((r) => { r.visible = false; });
      if (dabRig.orbGlow) dabRig.orbGlow.material.opacity = Math.min(1, 0.08 + 0.22 * nightK + 0.10 * Math.sin(time * 1.2) * nightK + orbHot * 0.75);
      dabRig.orbGlow.scale.setScalar(2.8 + 0.45 * Math.sin(time * 1.1) + orbHot * 3.0);
      // 마애불 광배 — 밤 은은 발광 · 기원 삼배 동안 금빛 점등
      if (dabRig.maaeT < 14.5) dabRig.maaeT += dt;
      dabRig.maaeHot = Math.max(0, dabRig.maaeHot - dt * 0.5);
      const prayOn = dabRig.maaeT < 11.2 ? Math.min(1, dabRig.maaeT / 0.8) : Math.max(0, 1 - (dabRig.maaeT - 11.2) / 3.2);
      const hot = Math.min(1.5, prayOn * 0.72 + dabRig.maaeHot) * (0.9 + 0.1 * Math.sin(time * 5.2));
      // v3.15.2: 사진 속 부처님·광배만 발광(emissiveMap 마스크) · 기원 삼배 때 금빛 광배 글로우 링이 표면에 밀착해 피어오른다
      // v3.15.3 — 밤 평상시 발광·번짐을 크게 낮추고(아이보리 금빛 은은하게), 기원 삼배 순간에만 금빛 광배 링이 또렷하게 켜진다
      if (dabRig.haloMat) dabRig.haloMat.emissiveIntensity = 0.04 + 0.13 * nightK + hot * 0.46;
      if (dabRig.haloGlow) {
        dabRig.haloGlow.material.opacity = Math.min(1, 0.015 + 0.035 * nightK + hot * 0.20);
        const gs = 5.4 * (1 + 0.09 * hot + 0.02 * Math.sin(time * 1.3));
        dabRig.haloGlow.scale.set(gs, gs, 1);
      }
      if (dabRig.haloRingMat) dabRig.haloRingMat.opacity = Math.min(1, 0.012 * nightK + hot * 0.92);
      if (dabRig.haloRing) {
        const hs = 1 + 0.035 * hot + 0.012 * Math.sin(time * 2.4);
        dabRig.haloRing.scale.set(hs, hs, 1);
      }
      // 촛불 일렁임 · 향 연기
      for (let i = 0; i < dabRig.flameMats.length; i++) {
        const F = dabRig.flameMats[i];
        F.fl.scale.set(1 + 0.1 * Math.sin(time * 11 + F.ph), 1 + 0.2 * Math.sin(time * 13 + F.ph * 2), 1);
        F.gl.material.opacity = 0.26 + 0.08 * nightK + 0.05 * Math.sin(time * 9 + F.ph);
      }
      if (dabRig.smoke) {
        const arr = dabRig.smoke.geometry.attributes.position.array, base = dabRig.smokeBase, N = arr.length / 3;
        for (let i = 0; i < N; i++) {
          const ph = (time * 0.085 + i * 0.37) % 1;
          arr[i * 3] = base.x + Math.sin(ph * 6 + i) * 0.24 * ph + (i % 5 - 2) * 0.025;
          arr[i * 3 + 1] = base.y + ph * 2.7;
          arr[i * 3 + 2] = base.z + Math.cos(ph * 5 + i * 0.7) * 0.20 * ph;
        }
        dabRig.smoke.geometry.attributes.position.needsUpdate = true;
        dabRig.smokeMat.opacity = Math.min(0.55, 0.34 + 0.08 * nightK + hot * 0.16 + 0.015 * Math.sin(time * 0.8));
      }
      // 폭포 — 물줄기 UV 스크롤 · 물보라 · 물거품 링
      for (let i = 0; i < dabRig.wfMats.length; i++) { const w = dabRig.wfMats[i]; w.tex.offset.y -= dt * w.speed * 0.42; }
      if (dabRig.wfDrops) {
        const F = dabRig.wfDrops, arr = F.pts.geometry.attributes.position.array, W2 = DABO.waterfall;
        for (let i = 0; i < F.N; i++) {
          const sd = F.seeds[i]; sd.ph = (sd.ph + dt * sd.sp * 0.85) % 1;
          const k = sd.ph;
          arr[i * 3] = W2.poolX - 0.72 + sd.x * k * 1.25;
          arr[i * 3 + 1] = W2.waterY + 0.05 + Math.sin(Math.PI * k) * sd.up;
          arr[i * 3 + 2] = W2.poolZ + sd.z * k * 1.25;
        }
        F.pts.geometry.attributes.position.needsUpdate = true;
      }
      if (dabRig.wfRing) {
        const kk = (time * 0.55) % 1;
        dabRig.wfRing.scale.setScalar(0.75 + kk * 0.55);
        dabRig.wfRing.material.opacity = (1 - kk) * 0.55;
      }
      // 소원 리본 소나무 — 리본이 바람에 살랑인다
      for (let i = 0; i < dabRig.ribbons.length; i++) {
        const rb = dabRig.ribbons[i];
        rb.sway.rotation.z = Math.sin(time * 0.9 + rb.ph) * 0.05;
        rb.sway.rotation.x = Math.sin(time * 0.7 + rb.ph * 1.3) * 0.04;
        const rInst = rb.inst, sd = rb.seeds;
        for (let j = 0; j < sd.length; j++) {
          const s = sd[j];
          _p3.set(s.px, s.py - 0.43 * s.len, s.pz);
          _e.set(Math.sin(time * 1.25 + s.ph) * 0.16, s.ry, Math.sin(time * 1.75 + s.ph) * 0.30 + 0.12);
          _q.setFromEuler(_e); _s3.set(1, s.len, 1);
          _m4.compose(_p3, _q, _s3); rInst.setMatrixAt(j, _m4);
        }
        rInst.instanceMatrix.needsUpdate = true;
      }
    }
    // v3.15.3 — 들판 산책 동물 3마리 (고양이 · 토끼 · 강아지)
    updateMeadowAnimals(time, dt);
    // v3.14.11 — 공용 연출 조명 반영 (불전함·대불 참배·관불의식). 라이트 수는 항상 같다.
    if (fxLightCtl.I > 0.001) {
      fxLight.intensity = fxLightCtl.I;
      fxLight.position.set(fxLightCtl.x, fxLightCtl.y, fxLightCtl.z);
      fxLight.color.setHex(fxLightCtl.color);
      fxLight.distance = fxLightCtl.dist;
    } else if (fxLight.intensity !== 0) fxLight.intensity = 0;
  }

  /* v3.5.0 — 소원 연꽃 한 송이를 남쪽 연못가(소원 연꽃 자리)에서 띄운다 */
  function releaseWishLotus() {
    const WS = wishLotusState;
    const slot = WS.next % WS.max;
    WS.next += 1;
    const off = (Math.random() - 0.5) * 0.9;
    WS.items[slot] = {
      ang: Math.PI / 2 + off * 0.06, rad: 9.9 + Math.random() * 0.3, rMin: 6.5 + Math.random() * 0.7,
      drift: 0.28 + Math.random() * 0.14, spin: (Math.random() > 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.25)
    };
    return WS.next;
  }

  /* v3.12.0 — 소원 연꽃 물결 링 · 인연의 쉼터 꽃잎 · 대불 참배 금빛 파동 */
  const lotusRingFx = { t: 99, dur: 2.8, rings: [], glow: null };
  {
    const geo = new THREE.RingGeometry(0.82, 1.0, 40);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd9ea : 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.position.set(HEAL_POND.x, HEAL_POND.waterY + 0.035, HEAL_POND.z + 8.6); m.visible = false;
      root.add(m); lotusRingFx.rings.push(m);
    }
    lotusRingFx.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffc6de, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    lotusRingFx.glow.scale.set(2.6, 2.6, 1); lotusRingFx.glow.visible = false;
    root.add(lotusRingFx.glow);
  }
  function lotusRipple(x, z) {
    const F = lotusRingFx;
    F.t = 0; F.x = x; F.z = z;
    F.rings.forEach((r) => { r.position.set(x, HEAL_POND.waterY + 0.035, z); r.visible = true; r.material.opacity = 0; r.scale.set(0.5, 0.5, 1); });
    F.glow.position.set(x, HEAL_POND.waterY + 0.35, z);
    F.glow.visible = true;
    return { x, z };
  }

  const shelterFx = { t: 99, dur: 4.8, pink: null, pale: null, seeds: [], glow: null };
  {
    const seedP = [], seedW = [];
    for (let i = 0; i < 40; i++) {
      const sd = { a: Math.random() * Math.PI * 2, r: 0.7 + Math.random() * 2.7, y0: 4.6 + Math.random() * 1.9, delay: Math.random() * 1.1, fall: 0.72 + Math.random() * 0.55, sw: 0.6 + Math.random() * 1.6, ph: Math.random() * 6.28, sz: 0.55 + Math.random() * 0.6 };
      shelterFx.seeds.push(sd); if (i % 5 < 3) seedP.push(sd); else seedW.push(sd);
    }
    const mk = (list, color) => {
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.65, emissive: 0x5a2535, emissiveIntensity: 0.45, side: THREE.DoubleSide });
      const inst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.2, 4), mat, list.length);
      inst.frustumCulled = false; inst.visible = false; inst.userData.list = list;
      root.add(inst); return inst;
    };
    shelterFx.pink = mk(seedP, 0xffb6ce); shelterFx.pale = mk(seedW, 0xfff0f4);
    shelterFx.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffc2d8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    shelterFx.glow.position.set(HEAL_SHELTER.x, 2.4, HEAL_SHELTER.z); shelterFx.glow.scale.set(9, 9, 1); shelterFx.glow.visible = false;
    root.add(shelterFx.glow);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < seedP.length; i++) shelterFx.pink.setMatrixAt(i, zero);
    for (let i = 0; i < seedW.length; i++) shelterFx.pale.setMatrixAt(i, zero);
  }
  function shelterPetals() {
    shelterFx.t = 0;
    shelterFx.pink.visible = true; shelterFx.pale.visible = true; shelterFx.glow.visible = true;
    return true;
  }

  const healFx = { t: 99, dur: 2.4, ring: null, glow: null, glowI: 0 };
  {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 64), new THREE.MeshBasicMaterial({ color: 0xffe19a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(HEAL_POND.x, HEAL_POND.waterY + 0.09, HEAL_POND.z); ring.visible = false; root.add(ring); healFx.ring = ring;
    // v3.14.11: 전용 PointLight 제거 — 연출 빛은 공용 fxLight(alwaysOn)로 비춘다
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffe2a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.set(HEAL_POND.x, 6.5, HEAL_POND.z); glow.scale.set(14, 14, 1); glow.visible = false; root.add(glow); healFx.glow = glow;
  }
  function healPulse() {
    healFx.t = 0; healFx.ring.visible = true; healFx.ring.material.opacity = 0; healFx.glow.visible = true;
    return true;
  }

  /* v3.14.1 — 치유의 정자 관불의식(욕불) 이펙트: 감로수 물줄기 · 반짝이는 물방울 · 연꽃 빛 파티클 · 수반 물결 링
     (v3.14.1 흰 코끼리 위 아기 부처님 사진 입체 패널의 머리·어깨·앞면 좌표에 맞춰 보정) */
  const ABL = {
    x: HEAL_PAVILION.x, z: HEAL_PAVILION.z, waterY: 0.728, rimY: 0.845,
    frontX: HEAL_PAVILION.x + 0.125,          // 사진 패널 앞면(아기 부처님 머리·몸이 있는 면 · 패널 두께 0.121 + 0.004)
    babyTopY: 1.505, babyHeadY: 1.44, babyShoulderY: 1.36, cascadeY: 1.33, petY0: 0.82
  };
  const ablFx = { t: 99, dur: 2.35, curve: null, stream: null, streamMat: null, drops: [], dropInst: null, petGold: null, petPink: null, rings: [], glowGold: null, glowAqua: null, light: null, start: null, end: null };
  {
    // 물줄기 — 발동 때 국자 끝 → 아기 부처님 머리로 곡선을 만들어 붓는다
    ablFx.streamMat = new THREE.MeshBasicMaterial({ color: 0xd4f4ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    ablFx.stream = new THREE.Mesh(new THREE.BufferGeometry(), ablFx.streamMat);
    ablFx.stream.visible = false; ablFx.stream.frustumCulled = false; root.add(ablFx.stream);
    // 물방울 — 작은 구슬 72개 (① 물줄기 ② 머리·어깨에서 쏟아짐 ③ 수면 튀김)
    const N = 72;
    for (let i = 0; i < N; i++) {
      if (i < 16) {
        ablFx.drops.push({ kind: 0, delay: (i / 16) * 1.1 + Math.random() * 0.25, life: 0.55 + Math.random() * 0.15, ph: Math.random() * 6.28, sz: 0.55 + Math.random() * 0.5 });
      } else if (i < 46) {
        // 머리·어깨에서 수반으로 쏟아지는 방울 — 사진 패널 앞면(frontX) 쪽으로 흩어져 떨어진다
        ablFx.drops.push({ kind: 1, delay: 0.15 + Math.random() * 1.35, life: 0.42 + Math.random() * 0.26, ox: 0.01 + Math.random() * 0.075, oz: (Math.random() * 2 - 1) * 0.14, oy: -0.10 + Math.random() * 0.28, vx: 0.05 + Math.random() * 0.12, vz: (Math.random() * 2 - 1) * 0.10, sz: 0.5 + Math.random() * 0.45 });
      } else {
        ablFx.drops.push({ kind: 2, delay: Math.random() * 1.7, life: 0.5 + Math.random() * 0.25, a: Math.random() * Math.PI * 2, r: 0.18 + Math.random() * 0.62, vr: 0.05 + Math.random() * 0.2, vy: 1.4 + Math.random() * 1.2, sz: 0.42 + Math.random() * 0.4 });
      }
    }
    ablFx.dropInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.038, 8, 6), new THREE.MeshBasicMaterial({ color: 0xdcf7ff, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }), N);
    ablFx.dropInst.frustumCulled = false; ablFx.dropInst.visible = false; root.add(ablFx.dropInst);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < N; i++) ablFx.dropInst.setMatrixAt(i, zero);
    // 연꽃 빛 파티클 (금빛 18 · 연분홍 16) — 수반 둘레를 돌며 피어오른다
    const mkPet = (n, color, colorDim) => {
      const list = [];
      for (let i = 0; i < n; i++) list.push({ a: (i / n) * Math.PI * 2 + Math.random() * 0.5, r: 0.45 + Math.random() * 0.85, spin: (Math.random() > 0.5 ? 1 : -1) * (0.7 + Math.random() * 0.8), delay: Math.random() * 0.7, life: 1.2 + Math.random() * 0.7, y0: 0.0 + Math.random() * 0.4, rise: 0.55 + Math.random() * 0.7, sz: 0.6 + Math.random() * 0.7, ph: Math.random() * 6.28 });
      const inst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), n);
      inst.frustumCulled = false; inst.visible = false; inst.userData.list = list; root.add(inst);
      for (let i = 0; i < n; i++) inst.setMatrixAt(i, zero);
      return inst;
    };
    ablFx.petGold = mkPet(18, 0xffc24a); ablFx.petPink = mkPet(16, 0xff9ecb);
    // 수반 수면 물결 링 3겹
    const rgeo = new THREE.RingGeometry(0.86, 1.0, 44);
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(rgeo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xbfeeff : 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      r.rotation.x = -Math.PI / 2; r.position.set(ABL.x, ABL.waterY + 0.012, ABL.z); r.visible = false; root.add(r); ablFx.rings.push(r);
    }
    // 빛망울 · 조명
    ablFx.glowGold = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffe2a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    ablFx.glowGold.position.set(ABL.x + 0.12, 1.36, ABL.z); ablFx.glowGold.scale.set(2.6, 2.8, 1); ablFx.glowGold.visible = false; root.add(ablFx.glowGold);
    ablFx.glowAqua = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0x9fe8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    ablFx.glowAqua.position.set(ABL.x + 0.24, 1.04, ABL.z - 0.06); ablFx.glowAqua.scale.set(2.8, 2.4, 1); ablFx.glowAqua.visible = false; root.add(ablFx.glowAqua);
    // v3.14.11: 전용 PointLight 제거 — 관불의식 빛은 공용 fxLight(alwaysOn)로 버춘다
  }
  function ablutionRitual(start) {
    const F = ablFx;
    const S = start && start.x != null ? new THREE.Vector3(start.x, start.y, start.z) : new THREE.Vector3(ABL.x + 1.24, 1.32, ABL.z - 0.12);
    // 감로수 끝점 — 사진 입체 패널 앞면(frontX)의 아기 부처님 머리 꼭대기에 닿는다
    const E = new THREE.Vector3(ABL.frontX + 0.035, ABL.babyHeadY + 0.045, ABL.z - 0.005);
    const M1 = S.clone().lerp(E, 0.5); M1.y = Math.max(S.y, E.y) + 0.24;
    const curve = new THREE.QuadraticBezierCurve3(S, M1, E);
    if (F.stream.geometry) F.stream.geometry.dispose();
    F.stream.geometry = new THREE.TubeGeometry(curve, 24, 0.034, 8, false);
    F.curve = curve;
    F.start = { x: +S.x.toFixed(3), y: +S.y.toFixed(3), z: +S.z.toFixed(3) };
    F.end = { x: +E.x.toFixed(3), y: +E.y.toFixed(3), z: +E.z.toFixed(3) };
    F.t = 0;
    F.stream.visible = true; F.streamMat.opacity = 0.86;
    F.dropInst.visible = true; F.petGold.visible = true; F.petPink.visible = true;
    F.glowGold.visible = true; F.glowAqua.visible = true;
    for (const r of F.rings) { r.visible = true; r.material.opacity = 0; }
    return { start: F.start, end: F.end };
  }
  function setRimLadle(v) { if (pavRig.rimLadle) pavRig.rimLadle.visible = !!v; return !!v; }

  function counts() {
    return {
      lanterns: lanternList.filter((r) => !r.isDefault).length,
      lanterns1: lanternList.filter((r) => !r.isDefault && r.hall !== 2 && r.hall !== 3).length,
      lanterns2: lanternList.filter((r) => !r.isDefault && r.hall === 2).length,
      lanterns3: lanternList.filter((r) => !r.isDefault && r.hall === 3).length,
      candles: candleList.filter((r) => !r.isDefault).length,
      candles2: candleList.filter((r) => !r.isDefault && r.hall === 2).length,
      candles3: candleList.filter((r) => !r.isDefault && r.hall === 3).length,
      defaultLanterns: lanternList.filter((r) => r.isDefault).length,
      defaultLanterns2: lanternList.filter((r) => r.isDefault && r.hall === 2).length,
      defaultLanterns3: lanternList.filter((r) => r.isDefault && r.hall === 3).length,
      defaultCandles: candleList.filter((r) => r.isDefault).length,
      hitMeshes: hitMeshes.length,
      cushions1: cushionSlots.filter((c) => c.id.startsWith('cushion-')).length,
      cushions2: cushionSlots.filter((c) => c.id.startsWith('cushion2-')).length,
      cushions3: cushionSlots.filter((c) => c.id.startsWith('cushion3-')).length,
      donationBoxes: DONATION_BOXES.map((d) => d.id),
      donateFx: donateFxs.filter((e) => e.fx.t < e.fx.dur).map((e) => e.def.id),
      donateFly: donateFly.t < donateFly.dur,
      bigBellTolls: bigBellState.tolls,
      stoneTower: stoneTowerStones.filter((m) => m.visible).length,
      hall3Relief: triad3Info.relief,
      zodiacStatues: ZODIAC_STATUES.length,
      zodiacPlaques: ZODIAC_STATUES.length,
      parkObstacles: PARK_OBSTACLES.length,
      parkLanterns: PARK_LANTERNS.length,
      bridge4: !!bridge4,
      wishLotuses: wishLotusState.items.filter(Boolean).length,
      shop: !!shopGroup,
      shopHitMeshes: hitMeshes.filter((h) => h.userData && h.userData.kind === 'shop').length,
      altar: !!altarGroup, altarAnim: { ...altarAnim },
      rest: !!restGroup, vow: !!vowGroup, vowFx: vowRise.t < vowRise.dur,
      restFx: { ...restFx, steam: restSteam.length, petals: restPetals.length, peaceGlow: !!(restPeaceGlow && restPeaceGlow.visible) },
      hotei: !!hoteiInfo.group, hoteiRelief: !!hoteiInfo.relief,
      skyLanterns: skyLanterns.filter((g) => g.userData.active).length,
      bellWaves: bellWaves.filter((r) => r.visible && r.userData.t < r.userData.dur).length,
      restPointLight: restGroup.children.some((ch) => ch.isPointLight),
      timeKey: timeMood.key, timeT: Number(timeMood.cur.toFixed(3)),
      lotusRipple: lotusRingFx.t < lotusRingFx.dur, shelterPetals: shelterFx.t < shelterFx.dur, healPulse: healFx.t < healFx.dur,
      ablutionFx: ablFx.t < ablFx.dur, pavLanterns: pavRig.lanterns.length, pavLadle: !!(pavRig.rimLadle && pavRig.rimLadle.visible), pavBaby: !!pavRig.babyG, pavBabyRelief: !!(pavRig.babyExtrude && pavRig.babyPhoto),
      nightMats: nightLand.mats.length, nightLights: nightLand.lights.length, nightFloods: nightLand.floods.length, nightFixtures: nightLand.fixtures.length, nightLamps: nightLand.lamps.length, nightBeams: nightLand.beams.length,
      nightZodiac: nightLand.zodiac ? { ...nightLand.zodiac.counts, lensColor: '#' + nightLand.zodiac.lensMat.color.getHexString(), beamOpacity: Number(nightLand.zodiac.beamMat.opacity.toFixed(3)), glowOpacity: Number(nightLand.zodiac.glowMat.opacity.toFixed(3)), poolOpacity: Number(nightLand.zodiac.poolMat.opacity.toFixed(3)), ringOpacity: Number(nightLand.zodiac.ringMat.opacity.toFixed(3)), centerPoolOpacity: Number(nightLand.zodiac.centerPoolMat.opacity.toFixed(3)), haloOpacity: Number(nightLand.zodiac.haloMat.opacity.toFixed(3)) } : null,
      nightVow: vowNightSnap(),
      nightStairs: stairsNightSnap(),
      dabotap: dabotapSnap(),
      meadow: { count: meadowAnimals.length, kinds: meadowAnimals.map((A) => A.key), meshCount: meadowAnimals.reduce((n, A) => n + A.meshCount, 0), animals: meadowAnimals.map((A) => ({ key: A.key, x: +A.x.toFixed(2), z: +A.z.toFixed(2), rot: +A.rot.toFixed(2), state: A.wait > 0 ? 'rest' : (A.hop ? 'hop' : 'walk'), i: A.i })) }
    };
  }

  /* v3.15.0 — 뒷산 다보산 검증 스냅샷 */
  function dabotapSnap() {
    return {
      trailLegs: DABO_TRAIL.length, stairSteps: 44, plaza: { x: DABO.x, z: DABO.z, r: DABO.r, y: DABO.y, walkInset: DABO.walkInset, tapdolR: DABO.tapdolR, court: DABO.court, plazaLanterns: DABO.lanterns.length },
      lanterns: dabRig.lanternDay ? dabRig.lanternDay.count : 0,
      lanternEmissive: dabRig.lanternDay ? Number(dabRig.lanternDay.mat.emissiveIntensity.toFixed(3)) : 0,
      lanternHalo: dabRig.lanternHalo ? Number(dabRig.lanternHalo.opacity.toFixed(3)) : 0,
      beamOpacity: dabRig.beamMat ? Number(dabRig.beamMat.opacity.toFixed(3)) : 0,
      poolOpacity: dabRig.pools ? Number(dabRig.pools.opacity.toFixed(3)) : 0,
      stepPool: dabRig.stepPool ? Number(dabRig.stepPool.opacity.toFixed(3)) : 0,
      spiralOpacity: dabRig.spiralMat.length ? Number(dabRig.spiralMat[0].opacity.toFixed(3)) : 0,
      tapdol: { on: !!dabRig.tapOn, boost: Number(dabRig.tapBoost.toFixed(3)) },
      lapT: Number(Math.min(dabRig.lapT, 99).toFixed(2)), lapLap: dabRig.lapLap,
      orbT: Number(Math.min(dabRig.orbT, 99).toFixed(2)), orbGlow: dabRig.orbGlow ? Number(dabRig.orbGlow.material.opacity.toFixed(3)) : 0,
      maaeT: Number(Math.min(dabRig.maaeT, 99).toFixed(2)), maaeHot: Number(dabRig.maaeHot.toFixed(3)),
      haloEmissive: dabRig.haloMat ? Number(dabRig.haloMat.emissiveIntensity.toFixed(3)) : 0,
      haloGlow: dabRig.haloGlow ? Number(dabRig.haloGlow.material.opacity.toFixed(3)) : 0,
      haloRingOpacity: dabRig.haloRingMat ? Number(dabRig.haloRingMat.opacity.toFixed(3)) : 0,
      maaeRelief: dabRig.maaeInfo ? { relief: !!dabRig.maaeInfo.relief, front: !!dabRig.maaeInfo.front, back: !!dabRig.maaeInfo.back, photo: !!dabRig.maaeInfo.photo, normal: !!dabRig.maaeInfo.normal, haloRing: !!dabRig.maaeInfo.haloRing, frontTris: dabRig.maaeInfo.frontTris || 0, backTris: dabRig.maaeInfo.backTris || 0, haloZ: dabRig.maaeInfo.haloZ || 0 } : null,
      smokeOpacity: dabRig.smokeMat ? Number(dabRig.smokeMat.opacity.toFixed(3)) : 0,
      waterfallSheets: dabRig.wfMats.length, waterfallOffsetY: dabRig.wfMats.length ? Number(dabRig.wfMats[0].tex.offset.y.toFixed(3)) : 0,
      ribbons: dabRig.ribbons.length, lotusFl: dabRig.lotusFl.length,
      pagoda: dabRig.pagodaInfo ? { stories: dabRig.pagodaInfo.stories, height: dabRig.pagodaInfo.height, orbY: dabRig.pagodaInfo.orbY, bells: dabRig.pagodaInfo.bells, lions: dabRig.pagodaInfo.lions, faces: dabRig.pagodaInfo.faces, ok: !!dabRig.pagodaInfo.ok } : null,
      maae: { cx: DABO.maae.cx, cz: DABO.maae.cz, stand: DABO.maae.stand, buddha: DABO.maae.buddha, halo: DABO.maae.halo }
    };
  }

  // 초기 시간대 적용 (자동 — 기기 로컬 시간)
  setTimeMode('auto', { instant: true });

  return {
    root,
    envMap: makeEnvCube(),
    lanterns: { add: addUserLantern, remove: removeLanternMesh, reflow: reflowLanterns, get: (id) => lanterns.get(id), celebrate: celebrateLantern, event: lanternEventState, ascendWish: celebrateSkyWish, sky: skyEventState },
    candles: { add: addUserCandle, remove: removeCandleMesh, reflow: reflowCandles, get: (id) => candleRecs.get(id) },
    cushions,
    donation: {
      group: donationGroup, pos: DONATE_POS, burst: donationBurst, celebrate: donationCelebrate, fx: donationFxState,
      nearest: donationNearest, boxes: DONATION_BOXES
    },
    hitMeshes,
    ringBell,
    ringBigBell,
    update,
    counts,
    lights: { hallLight, lanternLight, candleLight, sun, hemi, buddhaSpots, backGlowLight, statueLight, hall3Light, hall2Light, fxLight, restLights: warmRest.map((r) => r.l), nightFloods: nightLand.floods.map((f) => f.light), nightLights: nightLand.lights.map((l) => l.light), nightLightBases: nightLand.lights.map((l) => l.base) },
    landscape: {
      group: nightFixtures,
      get state() {
        const floodLights = nightLand.floods.map((f) => f.light);
        return {
          mats: nightLand.mats.length, lights: nightLand.lights.length, floods: nightLand.floods.length, fixtures: nightLand.fixtures.length, lamps: nightLand.lamps.length, beams: nightLand.beams.length,
          matKinds: nightLand.mats.reduce((a, r) => { a[r.kind] = (a[r.kind] || 0) + 1; return a; }, {}),
          floodIntensities: floodLights.map((l) => Number(l.intensity.toFixed(2))),
          floodPositions: floodLights.map((l) => l.position.toArray().map((v) => +v.toFixed(2))),
          floodTargets: floodLights.map((l) => l.target.position.toArray().map((v) => +v.toFixed(2))),
          lightIntensities: nightLand.lights.map((l) => Number(l.light.intensity.toFixed(2))),
          beamOpacity: Number(nlBeamMat.opacity.toFixed(3)), lensColor: '#' + nlLensMat.color.getHexString(), glowOpacity: Number(nlGlowMat.opacity.toFixed(3)),
          lampGlowOpacity: Number(nightLand.lampGlowMat ? nightLand.lampGlowMat.opacity.toFixed(3) : 0), haloOpacity: Number(nightLand.sprites[0] ? nightLand.sprites[0].sp.material.opacity.toFixed(3) : 0),
          healPhotoEmissive: nlHealPhotoRec ? Number(nlHealPhotoRec.mat.emissiveIntensity.toFixed(3)) : null,
          healPhotoColor: nlHealPhotoRec ? '#' + nlHealPhotoRec.mat.emissive.getHexString() : null,
          lampPositions: nightLand.lamps.map((l) => [l.x, l.y, l.z]),
          zodiac: nightLand.zodiac ? { ...nightLand.zodiac.counts, lensColor: '#' + nightLand.zodiac.lensMat.color.getHexString(), beamOpacity: Number(nightLand.zodiac.beamMat.opacity.toFixed(3)), glowOpacity: Number(nightLand.zodiac.glowMat.opacity.toFixed(3)), poolOpacity: Number(nightLand.zodiac.poolMat.opacity.toFixed(3)), ringOpacity: Number(nightLand.zodiac.ringMat.opacity.toFixed(3)), centerPoolOpacity: Number(nightLand.zodiac.centerPoolMat.opacity.toFixed(3)), haloOpacity: Number(nightLand.zodiac.haloMat.opacity.toFixed(3)) } : null,
          vow: vowNightSnap(),
          stairs: stairsNightSnap()
        };
      }
    },
    hall: { group: hall, HALL },
    hall2: { group: hall2, HALL: HALL2, triad: reclineInfo, recline: reclineInfo },
    hall3: { group: hall3, HALL: HALL3, buddha: triad3Info },
    bell3: { group: bellPav3, state: bigBellState, BELL3 },
    hill: { HILL, HILL_OBSTACLES, hall3Local, hall3World, hillQ, hillHeightAt, hillNaturalHeightAt, stairs: { ...HILL_STAIRS, stepY: hillStairStepY, topAt: hillStairTopAt, group: root.getObjectByName('hill3Stairs') } },
    eventSpots: {
      pond: COIN_POND, tower: STONE_TOWER, photo: PHOTO_SPOT,
      throwCoin, setStoneTower, addStoneTowerStone, coinFx,
      get coinState() { return { t: coinFx.t, tx: coinFx.tx, tz: coinFx.tz }; },
      get towerCount() { return stoneTowerStones.filter((m) => m.visible).length; }
    },
    statue: { plaza: statuePlaza, buddha: standingBuddha, light: statueLight, info: statueInfo },
    bridge, bridge2, bridge3, bridge4, ISLAND, BRIDGE, BRIDGE2, BRIDGE3, BRIDGE4, hallAt, islandR,
    park: {
      PARK, HEAL_POND, HEAL_PATH, HEAL_PRAY, WISH_LOTUS_SPOT, HEAL_SHELTER, HEAL_PAVILION, PARK_GUIDE,
      CHEONWANG, CHEONWANG_GUARDIANS, PARK_OBSTACLES, group: healPark, bridge4, gate: cheonwangmun,
      buddha: healBuddha, water: parkWater, light: parkLight, releaseLotus: releaseWishLotus, parkR,
      lotusRipple, shelterPetals, healPulse,
      ablution: ablutionRitual, setRimLadle, ABL,
      get lotusCount() { return wishLotusState.items.filter(Boolean).length; },
      get lotusNext() { return wishLotusState.next + 1; },
      get lotusRippleOn() { return lotusRingFx.t < lotusRingFx.dur; },
      get shelterPetalsOn() { return shelterFx.t < shelterFx.dur; },
      get healPulseOn() { return healFx.t < healFx.dur; },
      get ablutionFxOn() { return ablFx.t < ablFx.dur; },
      get ablutionFx() { return { on: ablFx.t < ablFx.dur, t: Number(Math.min(ablFx.t, 99).toFixed(2)), dur: ablFx.dur, start: ablFx.start, end: ablFx.end, stream: !!(ablFx.stream && ablFx.stream.visible), drops: !!(ablFx.dropInst && ablFx.dropInst.visible), petals: !!(ablFx.petGold && ablFx.petGold.visible), rings: ablFx.rings.filter((r) => r.visible).length, ladleRim: !!(pavRig.rimLadle && pavRig.rimLadle.visible) }; },
      get pavilion() { return { lanterns: pavRig.lanterns.length, baby: !!pavRig.babyG, babyRelief: !!(pavRig.babyExtrude && pavRig.babyPhoto), babyPhoto: !!(pavRig.babyPhotoMat && pavRig.babyPhotoMat.map && pavRig.babyPhotoMat.map.image), babyNormal: !!(pavRig.babyPhotoMat && pavRig.babyPhotoMat.normalMap), babyInfo: pavRig.babyInfo || null, halo: !!(pavRig.haloGlow && pavRig.haloGlow.material.opacity > 0.2), haloY: pavRig.babyInfo ? pavRig.babyInfo.headWorldY : 0, haloR: pavRig.babyInfo ? pavRig.babyInfo.haloR : 0, haloRings: (pavRig.haloRing ? 1 : 0) + (pavRig.haloRing2 ? 1 : 0), babyMotes: pavRig.babyMotes ? pavRig.babyMotes.length : 0, ladleRim: !!(pavRig.rimLadle && pavRig.rimLadle.visible), babyLight: pavRig.babyLight ? Number(pavRig.babyLight.intensity.toFixed(2)) : 0 }; }
    },
    zodiac: { ZODIAC, statues: ZODIAC_STATUES, group: zodiacPlaza, altar: { x: ZODIAC.cx, z: ZODIAC.cz } },
    dabotap: {
      D: DABO, trail: DABO_TRAIL, obstacles: DABO_OBSTACLES, group: dabRig.group,
      tapdolLap: (n) => dabRig.tapdolLap(n), orbPulse: () => dabRig.orbPulse(), maaePray: () => dabRig.maaePray(), maaePulse: () => dabRig.maaePulse(),
      setTapdol: (on) => dabRig.setTapdol(on),
      get state() { return dabotapSnap(); },
      trailNearest: (x, z) => daboTrailNearest(x, z)
    },
    // v3.15.3 — 들판 산책 동물 3마리 (검증·디버그용)
    meadow: {
      list: meadowAnimals,
      state: () => meadowAnimals.map((A) => ({ key: A.key, ko: A.ko, x: +A.x.toFixed(2), z: +A.z.toFixed(2), rot: +A.rot.toFixed(2), state: A.wait > 0 ? 'rest' : (A.hop ? 'hop' : 'walk'), wait: +Math.max(0, A.wait).toFixed(2), i: A.i, meshCount: A.meshCount, pts: A.pts, groundY: +groundHeightAt(A.x, A.z).toFixed(2) })),
      freeze: (on) => { meadowRig.frozen = !!on; return meadowRig.frozen; },
      place: (key, x, z, rot, sit) => { const A = meadowAnimals.find((a) => a.key === key); if (!A) return false; A.x = x; A.z = z; if (rot != null) A.rot = rot; A.wait = sit === false ? 0 : 9999; return true; },
      release: (key) => { const A = meadowAnimals.find((a) => a.key === key); if (!A) return false; A.wait = 0; return true; }
    },
    shop: { ...SHOP, group: shopGroup, obstacles: SHOP_OBSTACLES },
    altar: { ...ALTAR, group: altarGroup, obstacles: ALTAR_OBSTACLES, setOffering: setAltarOffering, spots: ALTAR_SHOW_SPOTS, get state() { return { ...altarAnim }; } },
    rest: {
      ...REST, group: restGroup, obstacles: REST_OBSTACLES, area: REST_AREA,
      seats: { tea: restSeatWorld('tea'), bowl: restSeatWorld('bowl'), rest: restSeatWorld('rest') },
      showAction: showRestAction, hideAction: hideRestAction,
      setHandCup: setRestHandCup, setHandSpoon: setRestHandSpoon, pulsePeace: pulseRestPeace,
      get action() { return { ...restFx, peaceT: Number(Math.max(0, restPeaceT).toFixed(2)) }; }
    },
    vow: { ...VOW_SPOT, group: vowGroup, fxActive: () => vowRise.t < vowRise.dur, fx: () => ({ t: vowRise.t, dur: vowRise.dur, petals: vowRise.petals.visible, beam: vowRise.beam.visible, opacity: Number(vowRise.petalMat.opacity.toFixed(2)) }) },
    hotei: hoteiInfo,
    time: {
      get mode() { return timeMood.mode; },
      setMode: setTimeMode,
      setHour: setTimeHour,
      get state() {
        return {
          mode: timeMood.mode, key: timeMood.key, t: Number(timeMood.cur.toFixed(3)), target: Number(timeMood.target.toFixed(3)),
          hour: Number(timeMood.hour.toFixed(2)), hourOverride: timeMood.hourOverride, night: Number(timeMood.night.toFixed(3)),
          exposure: Number(timeMood.exposure.toFixed(3)), env: Number(timeMood.envMul.toFixed(2)),
          fog: { color: '#' + timeMood.fogColor.getHexString(), near: Math.round(fogNearOut), far: Math.round(fogFarOut) },
          skyTop: '#' + skyMat.uniforms.top.value.getHexString(), skyMid: '#' + skyMat.uniforms.mid.value.getHexString(), skyBot: '#' + skyMat.uniforms.bot.value.getHexString(),
          sunI: Number(sun.intensity.toFixed(2)), hemiI: Number(hemi.intensity.toFixed(2)), star: Number(skyMat.uniforms.uNight.value.toFixed(2)),
          litMul: Number(timeMood.litMul.toFixed(2)), sunDir: [Number(skyMat.uniforms.sunDir.value.x.toFixed(2)), Number(skyMat.uniforms.sunDir.value.y.toFixed(2)), Number(skyMat.uniforms.sunDir.value.z.toFixed(2))],
          sunSprite: { x: Number(sunCore.position.x.toFixed(1)), y: Number(sunCore.position.y.toFixed(1)), z: Number(sunCore.position.z.toFixed(1)) }
        };
      }
    },
    /* v3.16.0 — 기후(날씨): 자동 / 맑음 / 비 / 눈 / 안개 (검증·디버그용) */
    weather: {
      get mode() { return weather.mode; },
      get state() { return weatherSnap(); },
      setMode: setWeatherMode,
      next: () => { if (weather.mode === 'auto') weather.nextAt = weather.clock; return weatherSnap(); },
      get rig() { return weatherRig; }
    },
    fx: {
      bellWave, vowBurst, setAltarOffering, lotusRipple, shelterPetals, healPulse, ablution: ablutionRitual,
      get skyLanterns() { return skyLanterns.filter((g) => g.userData.active).length; }
    },
    // v3.18.0 — 해상 돌다리 · 바다 광장 (검증 · 디버그용)
    sea: seaApi,
    taenghwa: { mesh: taenghwaMesh, get texture() { return taenghwaTex; } },
    smoke,
    lanternList, candleList,
    bellPivot, buddha, haloGrp, bodyHalo, headHalo, water, roofFront, roofBack,
    seaMesh: sea, seaMat, SEA_Y, coastR, SUN_DIR, sunGlow
  };
}
