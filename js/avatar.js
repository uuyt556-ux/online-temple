/* ============================================================
   용궁사 — 3D SD 아바타 (남자 · 여자 / 관절 애니메이션)
   걷기 · 합장 · 삼배(오체투지 큰절) · 방석 자세 · 이펙트 링
   v3.7.0 — 아바타 꾸미기(법복 색 · 가사 색 · 머리/모자 · 염주/소품)
   ============================================================ */

import { normalizeAvatar, ROBE_COLORS, SASH_COLORS } from './deco.js?v=3.11.1';

/* 성별별 복장 팔레트 — 남자: 회색 승복 + 황금 가사 / 여자: 연옥색 법복 + 연분홍 가사 */
export const LOOKS = {
  male: {
    robe: 0x8b939a, robeDark: 0x767e85, robeLight: 0x9aa2a8,
    sash: 0xd9a24a, sashDark: 0xb07f2c, belt: 0x8a5a20,
    hair: 0x35302d, shoe: 0x3d3f45, accent: 0xffd36b
  },
  female: {
    robe: 0xc2d6ca, robeDark: 0xa9c0b3, robeLight: 0xd6e6dc,
    sash: 0xecb3ad, sashDark: 0xc98b86, belt: 0xd9a24a,
    hair: 0x2f2723, shoe: 0x4a4640, accent: 0xffd9a0
  }
};

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

/* v3.10.1 — 공양간 · 야외 공양단 3D 연출 길이(초) — 게임 루프(game.js)와 공유 */
export const REST_ACTION_DUR = { tea: 3.30, bowl: 3.45, rest: 3.25 };
export const OFFER_ACTION_DUR = 3.40;
/* v3.11.0 — 광장 공동 발원: 두 손 모아 합장 발원 (서서 하는 발원 동작) */
export const VOW_ACTION_DUR = 3.40;
/* v3.11.1 — 불전 올리기: 두 손으로 금빛 시주 봉투를 들어 불전함에 올리고 합장·목례 */
export const DONATE_ACTION_DUR = 3.85;

/**
 * SD 체형 인물을 만든다. (플레이어 · 도반 공용)
 * @param {object} THREE three 모듈
 * @param {{gender?:'male'|'female', detail?:'full'|'low'}} opts
 */
export function createFigure(THREE, opts = {}) {
  const gender = opts.gender === 'female' ? 'female' : 'male';
  const low = opts.detail === 'low';
  const C = LOOKS[gender];
  const av = normalizeAvatar(opts.avatar);

  const root = new THREE.Group();
  root.name = 'figure-' + gender;
  const rig = new THREE.Group();
  root.add(rig);

  const mat = {
    robe: new THREE.MeshStandardMaterial({ color: C.robe, roughness: 0.85 }),
    robeDark: new THREE.MeshStandardMaterial({ color: C.robeDark, roughness: 0.9 }),
    robeLight: new THREE.MeshStandardMaterial({ color: C.robeLight, roughness: 0.88 }),
    sash: new THREE.MeshStandardMaterial({ color: C.sash, roughness: 0.7, emissive: C.sashDark, emissiveIntensity: 0.16 }),
    belt: new THREE.MeshStandardMaterial({ color: C.belt, roughness: 0.75 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xfbd2ab, roughness: 0.7, emissive: 0x3a1c0e, emissiveIntensity: 0.16 }),
    skinNose: new THREE.MeshStandardMaterial({ color: 0xf3b991, roughness: 0.75, emissive: 0x3a1c0e, emissiveIntensity: 0.12 }),
    cheek: new THREE.MeshStandardMaterial({ color: gender === 'female' ? 0xff9a94 : 0xff9f92, roughness: 0.85, transparent: true, opacity: gender === 'female' ? 0.72 : 0.5, depthWrite: false }),
    brow: new THREE.MeshStandardMaterial({ color: 0x4b3527, roughness: 0.8 }),
    hair: new THREE.MeshStandardMaterial({ color: C.hair, roughness: 0.85 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x2c211b, roughness: 0.3 }),
    mouth: new THREE.MeshStandardMaterial({ color: gender === 'female' ? 0xc85c63 : 0x9a473a, roughness: 0.72 }),
    shoe: new THREE.MeshStandardMaterial({ color: C.shoe, roughness: 0.85 }),
    gold: new THREE.MeshStandardMaterial({ color: C.accent, roughness: 0.32, metalness: 0.55, emissive: 0x6a4408, emissiveIntensity: 0.35 }),
    beads: new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.6 })
  };

  /* v3.7.0 — 꾸미기: 법복 색 · 가사/띠 색 (basic 은 성별 기본 팔레트 그대로) */
  if (av.robe !== 'basic' && ROBE_COLORS[av.robe]) {
    const rc = ROBE_COLORS[av.robe];
    mat.robe.color.setHex(rc.robe);
    mat.robeDark.color.setHex(rc.dark);
    mat.robeLight.color.setHex(rc.light);
  }
  if (av.sash !== 'basic' && SASH_COLORS[av.sash]) {
    const sc = SASH_COLORS[av.sash];
    mat.sash.color.setHex(sc.sash);
    mat.sash.emissive.setHex(sc.emissive);
    mat.sash.emissiveIntensity = 0.2;
    mat.belt.color.setHex(sc.belt);
  }

  function add(parent, geo, m, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = !low;
    parent.add(mesh);
    return mesh;
  }

  /* ── 다리 ── */
  const legGeo = new THREE.CapsuleGeometry(0.098, 0.22, 5, low ? 8 : 12);
  const footGeo = new THREE.SphereGeometry(0.1, low ? 8 : 12, low ? 6 : 10);
  function makeLeg(sx) {
    const g = new THREE.Group();
    g.position.set(sx * 0.135, 0.46, 0);
    add(g, legGeo, mat.robeDark, 0, -0.2, 0);
    const foot = add(g, footGeo, mat.shoe, 0, -0.4, 0.045);
    foot.scale.set(1.15, 0.62, 1.85);
    rig.add(g);
    return g;
  }
  const legL = makeLeg(1);
  const legR = makeLeg(-1);

  /* ── 몸통 ── */
  const body = new THREE.Group();
  body.position.set(0, 0.46, 0);
  rig.add(body);

  const narrow = gender === 'female' ? 0.93 : 1;
  const torsoGeo = new THREE.CylinderGeometry(0.2 * narrow, 0.275 * narrow, 0.5, low ? 12 : 20);
  add(body, torsoGeo, mat.robe, 0, 0.27, 0);
  const shoulderGeo = new THREE.SphereGeometry(0.29 * (gender === 'female' ? 0.95 : 1), low ? 12 : 18, low ? 8 : 12);
  const shoulders = add(body, shoulderGeo, mat.robe, 0, 0.47, 0);
  shoulders.scale.set(1.02, 0.62, 0.86);
  const hipCap = add(body, new THREE.SphereGeometry(0.26, low ? 10 : 16, low ? 8 : 10), mat.robeDark, 0, 0.03, 0);
  hipCap.scale.set(1, 0.55, 0.95);

  if (gender === 'female') {
    // 단아한 법복 치마 자락
    const skirt = add(body, new THREE.CylinderGeometry(0.26, 0.34, 0.3, low ? 12 : 18), mat.robe, 0, -0.06, 0);
    skirt.scale.set(1, 1, 0.94);
    const hem = add(body, new THREE.TorusGeometry(0.335, 0.022, 6, low ? 16 : 24), mat.robeDark, 0, -0.2, 0);
    hem.rotation.x = Math.PI / 2;
  }

  // 가사(승복 띠) — 가슴 대각선 띠
  const sash = add(body, new THREE.BoxGeometry(0.52, 0.085, 0.05), mat.sash, 0, 0.34, 0.195);
  sash.rotation.z = 0.78;
  const sashShoulder = add(body, new THREE.BoxGeometry(0.075, 0.36, 0.4), mat.sash, 0.205, 0.46, 0);
  sashShoulder.rotation.z = -0.28;
  const sashBack = add(body, new THREE.BoxGeometry(0.07, 0.5, 0.36), mat.sash, 0.2, 0.2, -0.02);
  sashBack.rotation.z = -0.12;
  // 허리띠
  const belt = add(body, new THREE.TorusGeometry(0.235 * narrow, 0.026, 8, low ? 16 : 22), mat.belt, 0, 0.07, 0);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.95, 1);
  // 염주 목걸이
  const neckBeads = add(body, new THREE.TorusGeometry(0.17, 0.024, 6, low ? 14 : 20, Math.PI * 1.05), mat.beads, 0, 0.44, 0.075);
  neckBeads.rotation.set(Math.PI / 2 - 0.55, 0, Math.PI * 0.975);
  add(body, new THREE.SphereGeometry(0.038, low ? 8 : 10, low ? 6 : 8), mat.gold, 0, 0.3, 0.235);

  /* ── 팔 ── */
  const armGeo = new THREE.CapsuleGeometry(0.083, 0.22, 5, low ? 8 : 12);
  const handGeo = new THREE.SphereGeometry(0.078, low ? 8 : 12, low ? 6 : 10);
  function makeArm(sx) {
    const g = new THREE.Group();
    g.position.set(sx * 0.285, 0.475, 0);
    add(g, armGeo, mat.robe, 0, -0.19, 0);
    const cuff = add(g, new THREE.TorusGeometry(0.082, 0.018, 6, low ? 10 : 14), mat.robeDark, 0, -0.335, 0);
    cuff.rotation.x = Math.PI / 2;
    add(g, handGeo, mat.skin, 0, -0.415, 0);
    g.rotation.z = sx * 0.13;
    body.add(g);
    return g;
  }
  const armL = makeArm(1);
  const armR = makeArm(-1);

  /* ── 머리 ── */
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0);
  body.add(head);

  const HEAD_Y = 0.22;
  const SK_X = 0.26, SK_Y = 0.265, SK_Z = 0.25;     // 얼굴(타원체) 반지름
  // 얼굴 표면 위의 z — 이목구비를 피부 표면에 딱 맞춰 얹는다
  const faceZ = (x, y) => SK_Z * Math.sqrt(Math.max(0, 1 - (x / SK_X) ** 2 - ((y - HEAD_Y) / SK_Y) ** 2));

  add(head, new THREE.CylinderGeometry(0.095, 0.11, 0.12, low ? 8 : 12), mat.skin, 0, 0.0, 0);
  const headBall = add(head, new THREE.SphereGeometry(0.26, low ? 16 : 26, low ? 12 : 20), mat.skin, 0, HEAD_Y, 0);
  headBall.scale.set(1, SK_Y / SK_X, SK_Z / SK_X);

  /* 머리카락 — 뒤로 젖힌 캡이라 이마·눈·볼을 절대 가리지 않는다.
     (앞머리선: 이마 위 y≈0.35 · 뒷머리: 목덜미까지) */
  if (gender === 'male') {
    // 동자승 — 단정한 짧은 머리 (앞머리선이 눈썹 위로 올라가 얼굴이 온전히 드러난다)
    const hairCap = add(head, new THREE.SphereGeometry(0.268, low ? 14 : 28, low ? 10 : 18, 0, Math.PI * 2, 0, 1.6), mat.hair, 0, HEAD_Y, -0.004);
    hairCap.rotation.x = -0.62;
    // 귀 위 옆머리 — 얼굴 앞쪽으로 나오지 않게 뒤쪽에만 붙인다
    const sideGeo = new THREE.SphereGeometry(0.085, low ? 8 : 12, low ? 6 : 8);
    [1, -1].forEach((sx) => {
      const s = add(head, sideGeo, mat.hair, sx * 0.205, 0.245, -0.075);
      s.scale.set(0.5, 0.95, 1.2);
    });
  } else {
    // 단아한 쪽머리 — 이마 위로 올린 앞머리선 + 갈라진 앞머리 + 옆머리 + 쪽머리 + 비녀
    const hairCap = add(head, new THREE.SphereGeometry(0.272, low ? 14 : 28, low ? 10 : 18, 0, Math.PI * 2, 0, 1.62), mat.hair, 0, HEAD_Y, -0.006);
    hairCap.rotation.x = -0.52;
    // 앞머리 — 이마 위쪽에만 얇게 얹어 눈썹을 가리지 않는다 (가운데가 살짝 갈라진 온화한 앞머리)
    const fringeGeo = new THREE.SphereGeometry(0.1, low ? 8 : 14, low ? 6 : 10);
    [1, -1].forEach((sx) => {
      const f = add(head, fringeGeo, mat.hair, sx * 0.108, 0.368, 0.16);
      f.scale.set(0.95, 0.56, 0.62);
      f.rotation.z = sx * -0.3;
    });
    // 쪽머리 (뒤통수)
    const bun = add(head, new THREE.SphereGeometry(0.115, low ? 10 : 16, low ? 8 : 12), mat.hair, 0, 0.2, -0.26);
    bun.scale.set(1.12, 1, 0.86);
    // 비녀
    const pin = add(head, new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6), mat.gold, 0, 0.215, -0.27);
    pin.rotation.z = Math.PI / 2;
    pin.rotation.y = 0.18;
    add(head, new THREE.SphereGeometry(0.026, 8, 6), mat.gold, 0.15, 0.215, -0.265);
    // 귀밑머리 — 볼 옆을 따라 단정하게
    [1, -1].forEach((sx) => {
      const lock = add(head, new THREE.CapsuleGeometry(0.042, 0.16, 4, 8), mat.hair, sx * 0.238, 0.11, 0.045);
      lock.rotation.z = sx * 0.16;
    });
  }

  // 귀
  const earGeo = new THREE.SphereGeometry(0.062, low ? 8 : 12, low ? 6 : 10);
  const earL = add(head, earGeo, mat.skin, 0.252, 0.2, 0); earL.scale.set(0.55, 1, 0.8);
  const earR = add(head, earGeo, mat.skin, -0.252, 0.2, 0); earR.scale.set(0.55, 1, 0.8);

  // 눈 — 맑고 부드러운 눈매 (바깥쪽이 살짝 올라간 온화한 반달형)
  const eyeY = 0.232, eyeX = 0.094;
  const eyeR = gender === 'female' ? 0.034 : 0.031;
  const eyeGeo = new THREE.SphereGeometry(eyeR, low ? 8 : 14, low ? 6 : 12);
  const glintGeo = new THREE.SphereGeometry(0.0105, 8, 6);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [1, -1].forEach((sx) => {
    const ex = sx * eyeX;
    const ez = faceZ(ex, eyeY) - 0.002;
    const eye = add(head, eyeGeo, mat.eye, ex, eyeY, ez);
    eye.scale.set(1.1, gender === 'female' ? 1.32 : 1.22, 0.42);
    eye.rotation.z = sx * -0.1;
    // 눈망울 반짝임 (위쪽 큰 점 + 아래 작은 점)
    add(head, glintGeo, glintMat, ex + 0.011, eyeY + 0.012, ez + eyeR * 0.4 + 0.005);
    const g2 = add(head, glintGeo, glintMat, ex - 0.008, eyeY - 0.011, ez + eyeR * 0.4 + 0.004);
    g2.scale.setScalar(0.55);
  });

  // 눈썹 — 부드러운 둥근 호 (머리색보다 한 톤 밝은 갈색)
  const browGeo = new THREE.CapsuleGeometry(0.0072, 0.05, 4, 8);
  [1, -1].forEach((sx) => {
    const bx = sx * 0.095, by = 0.302;
    const brow = add(head, browGeo, mat.brow, bx, by, faceZ(bx, by) + 0.003);
    brow.rotation.z = Math.PI / 2 + sx * 0.14;
    brow.scale.set(1, 1, 0.55);
  });

  // 볼터치 — 은은한 살구빛 홍조
  const cheekGeo = new THREE.SphereGeometry(0.048, low ? 8 : 12, 8);
  [1, -1].forEach((sx) => {
    const cx = sx * 0.148, cy = 0.158;
    const cheek = add(head, cheekGeo, mat.cheek, cx, cy, faceZ(cx, cy) + 0.0005);
    cheek.scale.set(1.12, 0.64, 0.2);
    cheek.rotation.y = sx * 0.5;
  });

  // 작은 코
  const nose = add(head, new THREE.SphereGeometry(0.021, low ? 6 : 10, low ? 5 : 8), mat.skinNose, 0, 0.19, faceZ(0, 0.19) + 0.004);
  nose.scale.set(0.9, 0.8, 0.72);

  // 온화한 미소
  const smileR = gender === 'female' ? 0.034 : 0.038;
  const smile = add(head, new THREE.TorusGeometry(smileR, 0.0082, 6, low ? 10 : 16, Math.PI * 0.9), mat.mouth, 0, 0.15, faceZ(0, 0.15) + 0.004);
  smile.rotation.z = Math.PI * 1.05;
  // 이마 점 (백호) — 눈썹 사이 이마 표면 위에 작게
  add(head, new THREE.SphereGeometry(0.009, 8, 6), mat.gold, 0, 0.278, faceZ(0, 0.278) + 0.005);

  /* ── v3.7.0 꾸미기: 머리·모자 · 염주·소품 ── */
  const decoNames = [];
  if (av.hat === 'satgat') {
    // 스님 삿갓 — 대나무로 엮은 넓은 원뿔 삿갓
    const straw = new THREE.MeshStandardMaterial({ color: 0xd9c08a, roughness: 0.92, side: THREE.DoubleSide });
    const strawDark = new THREE.MeshStandardMaterial({ color: 0xb08e55, roughness: 0.95 });
    const hg = new THREE.Group();
    hg.name = 'deco-hat-satgat';
    add(hg, new THREE.ConeGeometry(0.54, 0.2, low ? 16 : 28, 1, true), straw, 0, 0.5, 0);
    const brim = add(hg, new THREE.TorusGeometry(0.54, 0.016, 6, low ? 16 : 28), strawDark, 0, 0.4, 0);
    brim.rotation.x = Math.PI / 2;
    add(hg, new THREE.SphereGeometry(0.036, 8, 6), strawDark, 0, 0.605, 0);
    // 삿갓 아래로 내려오는 턱끈 두 줄
    [-1, 1].forEach((sx) => {
      const cord = add(hg, new THREE.CylinderGeometry(0.009, 0.009, 0.26, 5), strawDark, sx * 0.2, 0.29, 0.02);
      cord.rotation.z = sx * 0.32;
    });
    head.add(hg);
    decoNames.push(hg.name);
  } else if (av.hat === 'lotus') {
    // 연꽃 머리장식 — 머리 위에 핀 작은 연꽃
    const pink = new THREE.MeshStandardMaterial({ color: 0xf7b6c6, roughness: 0.65, emissive: 0x5a2333, emissiveIntensity: 0.25 });
    const pinkDeep = new THREE.MeshStandardMaterial({ color: 0xec8fa8, roughness: 0.7, emissive: 0x4a1a28, emissiveIntensity: 0.25 });
    const lg = new THREE.Group();
    lg.name = 'deco-hat-lotus';
    lg.position.set(0, 0.43, 0.03);
    const petalGeo = new THREE.SphereGeometry(0.062, low ? 8 : 12, low ? 6 : 10);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = add(lg, petalGeo, i % 2 ? pinkDeep : pink, Math.cos(a) * 0.115, 0.055, Math.sin(a) * 0.115);
      petal.scale.set(0.55, 1.05, 0.32);
      petal.rotation.set(0.55, Math.PI / 2 - a, 0, 'YXZ');
    }
    const innerGeo = new THREE.SphereGeometry(0.045, low ? 6 : 10, low ? 5 : 8);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const petal = add(lg, innerGeo, pink, Math.cos(a) * 0.06, 0.075, Math.sin(a) * 0.06);
      petal.scale.set(0.55, 1, 0.32);
      petal.rotation.set(0.24, Math.PI / 2 - a, 0, 'YXZ');
    }
    add(lg, new THREE.SphereGeometry(0.042, 10, 8), mat.gold, 0, 0.085, 0);
    head.add(lg);
    decoNames.push(lg.name);
  } else if (av.hat === 'beadband') {
    // 염주 머리띠 — 이마 위로 두른 둥근 염주 띠
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.5 });
    const bg = new THREE.Group();
    bg.name = 'deco-hat-beadband';
    const beadGeo = new THREE.SphereGeometry(0.03, low ? 7 : 12, low ? 5 : 9);
    const N = low ? 14 : 20;
    const y0 = 0.36;
    const k = Math.sqrt(Math.max(0.05, 1 - ((y0 - HEAD_Y) / SK_Y) ** 2));
    const rx = SK_X * k + 0.022, rz = SK_Z * k + 0.022;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      add(bg, beadGeo, i === 0 ? mat.gold : wood, Math.cos(a) * rx, y0, Math.sin(a) * rz);
    }
    head.add(bg);
    decoNames.push(bg.name);
  }

  if (av.item === 'wrist') {
    // 손목 108염주 — 오른팔 손목에 두른 원목 염주
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.5 });
    const wg = new THREE.Group();
    wg.name = 'deco-item-wrist';
    const beadGeo = new THREE.SphereGeometry(0.021, low ? 6 : 10, low ? 4 : 8);
    const N = low ? 8 : 12;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      add(wg, beadGeo, i === 0 ? mat.gold : wood, Math.cos(a) * 0.086, 0, Math.sin(a) * 0.086);
    }
    wg.position.y = -0.345;
    armR.add(wg);
    decoNames.push(wg.name);
  } else if (av.item === 'lotuslamp') {
    // 작은 연꽃등 — 손에 든 은은한 연꽃등
    const lg = new THREE.Group();
    lg.name = 'deco-item-lotuslamp';
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x9a7a3c, roughness: 0.7 });
    add(lg, new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5), stemMat, 0, -0.5, 0);
    const glow = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa94d, emissiveIntensity: 0.95, roughness: 0.4 });
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xffa9c0, emissive: 0x8a2f4a, emissiveIntensity: 0.4, roughness: 0.6 });
    const bud = new THREE.Group();
    bud.position.y = -0.6;
    add(bud, new THREE.SphereGeometry(0.05, low ? 8 : 12, low ? 6 : 10), glow, 0, 0, 0);
    const pg = new THREE.SphereGeometry(0.045, low ? 6 : 10, low ? 5 : 8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = add(bud, pg, petalMat, Math.cos(a) * 0.045, -0.01, Math.sin(a) * 0.045);
      p.scale.set(0.55, 0.95, 0.3);
      p.rotation.set(0.5, Math.PI / 2 - a, 0, 'YXZ');
    }
    lg.add(bud);
    lg.position.set(0.02, 0, 0.05);
    armL.add(lg);
    decoNames.push(lg.name);
  } else if (av.item === 'moktak') {
    // 목탁 — 손에 든 나무 목탁과 작은 망치
    const woodM = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.45 });
    const darkM = new THREE.MeshStandardMaterial({ color: 0x3a2614, roughness: 0.7 });
    const mg = new THREE.Group();
    mg.name = 'deco-item-moktak';
    mg.position.set(0.02, -0.53, 0.04);
    const bodyM = add(mg, new THREE.SphereGeometry(0.085, low ? 10 : 16, low ? 8 : 12), woodM, 0, 0, 0);
    bodyM.scale.set(1.2, 0.95, 0.95);
    add(mg, new THREE.BoxGeometry(0.17, 0.02, 0.05), darkM, 0, -0.01, 0.07);
    const mal = new THREE.Group();
    add(mal, new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5), woodM, 0, 0.1, 0);
    add(mal, new THREE.SphereGeometry(0.032, 8, 6), woodM, 0, 0.21, 0);
    mal.position.set(0.07, -0.02, 0.06);
    mal.rotation.z = -0.5;
    mg.add(mal);
    armL.add(mg);
    decoNames.push(mg.name);
  }

  /* ── 바닥 이펙트 링 ── */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 40), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  root.add(ring);

  root.traverse((o) => { if (o.isMesh && !low) o.castShadow = true; });

  function dispose() {
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry && o.geometry.dispose) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { if (m && m.dispose) m.dispose(); });
    });
  }

  return { group: root, rig, body, head, armL, armR, legL, legR, ring, ringMat, mat, gender, low, avatar: av, decoNames, dispose };
}

/**
 * 플레이어 아바타 — 걷기 · 합장 · 큰절(오체투지 삼배) 애니메이션
 */
export function createMonk(THREE, opts = {}) {
  const fig = createFigure(THREE, { gender: opts.gender || 'male', detail: 'full', avatar: opts.avatar });
  const { group: root, rig, body, head, armL, armR, legL, legR, ring, ringMat } = fig;

  const act = { type: null, t: 0, dur: 0, fired: 0, cb: null, done: null };
  let phase = 0;
  let walkAmt = 0;
  let ringT = 99;
  let ringKind = 'soft';

  const BOW_SEG = 3.1;              // 한 배에 3.1초
  const BOW_DUR = BOW_SEG * 3;      // 삼배 = 9.3초

  /* ── v3.10.1: 사찰 공양간(연잎차 · 공양 한 그릇 · 쉼) · 야외 공양단(향 · 꽃 · 차) 3D 연출 소품 ── */
  const propMat = {
    porcelain: new THREE.MeshStandardMaterial({ color: 0xf2ecdd, roughness: 0.35, emissive: 0x3a2c12, emissiveIntensity: 0.16 }),
    tea: new THREE.MeshStandardMaterial({ color: 0xa9c45e, roughness: 0.25, emissive: 0x4a6a1a, emissiveIntensity: 0.5 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f9a5e, roughness: 0.6, emissive: 0x123a1c, emissiveIntensity: 0.25, side: THREE.DoubleSide }),
    wood: new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.55 }),
    stick: new THREE.MeshStandardMaterial({ color: 0x7c5a34, roughness: 0.85 }),
    ember: new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false }),
    petal: new THREE.MeshStandardMaterial({ color: 0xff9ec6, roughness: 0.55, emissive: 0x5a2038, emissiveIntensity: 0.35 }),
    petal2: new THREE.MeshStandardMaterial({ color: 0xf7c4d8, roughness: 0.6, emissive: 0x4a1a2c, emissiveIntensity: 0.3 }),
    stem: new THREE.MeshStandardMaterial({ color: 0x3f8d5a, roughness: 0.8 }),
    center: new THREE.MeshStandardMaterial({ color: 0xffd85e, roughness: 0.5, emissive: 0x6b4a10, emissiveIntensity: 0.4 })
  };
  const addP = (parent, geo, m, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  // ① 연잎찻잔 (오른손 · 손 위치에 붙어 팔을 따라 움직인다)
  const handCup = new THREE.Group(); handCup.name = 'rest-hand-cup';
  handCup.position.set(0, -0.415, 0); handCup.visible = false; armR.add(handCup);
  addP(handCup, new THREE.CylinderGeometry(0.066, 0.046, 0.085, 16), propMat.porcelain, 0, 0.052, 0);
  const hcRim = addP(handCup, new THREE.TorusGeometry(0.064, 0.007, 6, 18), propMat.porcelain, 0, 0.095, 0); hcRim.rotation.x = Math.PI / 2;
  const hcTea = addP(handCup, new THREE.CircleGeometry(0.057, 16), propMat.tea, 0, 0.087, 0); hcTea.rotation.x = -Math.PI / 2;
  const hcLeaf = addP(handCup, new THREE.SphereGeometry(0.026, 8, 6), propMat.leaf, 0.046, 0.092, 0.024); hcLeaf.scale.set(1.2, 0.22, 0.8);
  // ② 나무 숟가락 (오른손)
  const handSpoon = new THREE.Group(); handSpoon.name = 'rest-hand-spoon';
  handSpoon.position.set(0, -0.415, 0.02); handSpoon.visible = false; armR.add(handSpoon);
  addP(handSpoon, new THREE.CylinderGeometry(0.008, 0.011, 0.15, 6), propMat.wood, 0, 0.07, 0);
  const hsBowl = addP(handSpoon, new THREE.SphereGeometry(0.036, 10, 8), propMat.wood, 0, 0.155, 0.004); hsBowl.scale.set(0.92, 0.34, 1.2);
  // ③ 야외 공양단 — 두 손으로 드는 소품 (몸통 기준 · 양손이 모이는 자리)
  const carryBox = new THREE.Group(); carryBox.name = 'offer-carry'; body.add(carryBox);
  const carryIncense = new THREE.Group(); carryBox.add(carryIncense);
  [-0.052, 0, 0.052].forEach((sx, i) => {
    const st = addP(carryIncense, new THREE.CylinderGeometry(0.007, 0.009, 0.36, 6), propMat.stick, sx, 0.16, (i - 1) * 0.024);
    st.rotation.z = -sx * 0.5;
    addP(carryIncense, new THREE.SphereGeometry(0.017, 8, 6), propMat.ember, sx * 0.9, 0.345, (i - 1) * 0.024);
  });
  carryIncense.visible = false;
  const carryFlower = new THREE.Group(); carryBox.add(carryFlower);
  {
    addP(carryFlower, new THREE.CylinderGeometry(0.011, 0.013, 0.24, 6), propMat.stem, 0, 0.07, 0);
    const bloom = new THREE.Group(); bloom.position.set(0, 0.215, 0); carryFlower.add(bloom);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pt = addP(bloom, new THREE.ConeGeometry(0.042, 0.15, 5), i % 2 ? propMat.petal2 : propMat.petal, Math.cos(a) * 0.04, 0.05, Math.sin(a) * 0.04);
      pt.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    }
    addP(bloom, new THREE.SphereGeometry(0.036, 10, 8), propMat.center, 0, 0.075, 0);
    const lf = addP(carryFlower, new THREE.CircleGeometry(0.085, 12), propMat.leaf, 0.085, 0.115, 0.02); lf.rotation.set(-0.9, 0.4, 0.6);
  }
  carryFlower.visible = false;
  const carryTea = new THREE.Group(); carryBox.add(carryTea);
  {
    addP(carryTea, new THREE.CylinderGeometry(0.03, 0.022, 0.012, 12), propMat.wood, 0, 0.006, 0);
    addP(carryTea, new THREE.CylinderGeometry(0.068, 0.048, 0.088, 16), propMat.porcelain, 0, 0.058, 0);
    const rim = addP(carryTea, new THREE.TorusGeometry(0.066, 0.007, 6, 18), propMat.porcelain, 0, 0.102, 0); rim.rotation.x = Math.PI / 2;
    const tea = addP(carryTea, new THREE.CircleGeometry(0.059, 16), propMat.tea, 0, 0.094, 0); tea.rotation.x = -Math.PI / 2;
  }
  carryTea.visible = false;
  /* ── v3.11.1: 불전 올리기 — 두 손으로 드는 금빛 시주 봉투와 금화 ── */
  const carryDonate = new THREE.Group(); carryDonate.name = 'donate-carry';
  carryBox.add(carryDonate);
  {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd05a, metalness: 0.82, roughness: 0.28, emissive: 0x7a4c08, emissiveIntensity: 0.55 });
    const goldBright = new THREE.MeshStandardMaterial({ color: 0xffe9a6, metalness: 0.6, roughness: 0.24, emissive: 0x8a5a10, emissiveIntensity: 0.6 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb02a1e, roughness: 0.55, emissive: 0x3a0806, emissiveIntensity: 0.35 });
    // 시주 봉투 (금빛 봉투 · 붉은 테두리 · 금빛 둥근 문양)
    addP(carryDonate, new THREE.BoxGeometry(0.25, 0.17, 0.022), goldMat, 0, 0, 0);
    addP(carryDonate, new THREE.BoxGeometry(0.262, 0.02, 0.026), redMat, 0, 0.076, 0.001);
    addP(carryDonate, new THREE.BoxGeometry(0.262, 0.02, 0.026), redMat, 0, -0.076, 0.001);
    addP(carryDonate, new THREE.BoxGeometry(0.02, 0.17, 0.026), redMat, -0.122, 0, 0.001);
    addP(carryDonate, new THREE.BoxGeometry(0.02, 0.17, 0.026), redMat, 0.122, 0, 0.001);
    const emblem = addP(carryDonate, new THREE.CylinderGeometry(0.042, 0.042, 0.007, 14), goldBright, 0, 0.004, 0.014);
    emblem.rotation.x = Math.PI / 2;
    // 금화 세 닢 (봉투 앞아래·옆으로 살짝 겹쳐 든다)
    [[-0.072, -0.058, 0.024], [0.08, -0.052, 0.024], [0.006, -0.094, 0.034]].forEach(([x, y, z], i) => {
      const c = addP(carryDonate, new THREE.CylinderGeometry(0.042, 0.042, 0.014, 14), i === 1 ? goldBright : goldMat, x, y, z);
      c.rotation.x = 1.15 + i * 0.12;
    });
  }
  carryDonate.visible = false;
  function resetProps() {
    handCup.visible = false; handSpoon.visible = false;
    carryIncense.visible = false; carryFlower.visible = false; carryTea.visible = false;
    carryDonate.visible = false;
  }

  const REST_STAGES = {
    tea: [[0.95, 'pickup'], [1.72, 'sip'], [2.68, 'putdown']],
    bowl: [[0.80, 'greet'], [1.72, 'pickup'], [2.18, 'eat'], [2.82, 'putdown']],
    rest: [[0.85, 'breathe'], [1.65, 'breathe'], [2.45, 'breathe']]
  };
  const OFFER_STAGES = [[0.30, 'item'], [1.66, 'place'], [2.28, 'hapjang']];
  const VOW_STAGES = [[0.32, 'item'], [1.35, 'place'], [2.25, 'hapjang']];
  const DONATE_STAGES = [[0.30, 'item'], [1.72, 'place'], [2.42, 'hapjang']];

  function canAct() { return !act.type; }

  function playHapjang(onPeak) {
    if (act.type) return false;
    act.type = 'hapjang'; act.t = 0; act.dur = 1.35; act.fired = 0; act.cb = onPeak || null; act.done = null;
    ringT = 0; ringKind = 'soft';
    return true;
  }

  function playBow(onStep, onDone) {
    if (act.type) return false;
    act.type = 'bow'; act.t = 0; act.dur = BOW_DUR; act.fired = 0; act.cb = onStep || null; act.done = onDone || null;
    ringT = 0; ringKind = 'bow';
    return true;
  }

  /* v3.10.1 — 공양간 행동(앉아서): tea 연잎차 · bowl 공양 한 그릇 · rest 잠시 쉬어가기 */
  function playRest(kind, opts = {}) {
    if (act.type) return false;
    if (!REST_ACTION_DUR[kind]) return false;
    resetProps();
    act.type = 'rest'; act.restKind = kind; act.t = 0; act.dur = REST_ACTION_DUR[kind];
    act.stageI = 0; act.stages = REST_STAGES[kind] || [];
    act.cb = opts.onStage || null; act.done = opts.onDone || null;
    ringT = 0; ringKind = kind === 'rest' ? 'peace' : 'soft';
    ringMat.color.setHex(kind === 'rest' ? 0xb4f2c0 : 0xffe08a);
    return true;
  }

  /* v3.10.1 — 야외 공양단 행동(서서): incense 향 · flower 꽃 · tea 차 — 두 손으로 올린 뒤 합장 인사 */
  function playOffer(kind, opts = {}) {
    if (act.type) return false;
    if (kind !== 'incense' && kind !== 'flower' && kind !== 'tea') return false;
    resetProps();
    act.type = 'offer'; act.offerKind = kind; act.t = 0; act.dur = OFFER_ACTION_DUR;
    act.stageI = 0; act.stages = OFFER_STAGES;
    act.cb = opts.onStage || null; act.done = opts.onDone || null;
    ringT = 0; ringKind = 'soft';
    ringMat.color.setHex(0xffe08a);
    return true;
  }

  /* v3.11.0 — 광장 공동 발원(서서): 두 손을 가슴→이마로 모아 발원하고 합장 인사 (소품 없음) */
  function playVow(opts = {}) {
    if (act.type) return false;
    resetProps();
    act.type = 'offer'; act.offerKind = 'vow'; act.t = 0; act.dur = VOW_ACTION_DUR;
    act.stageI = 0; act.stages = VOW_STAGES;
    act.cb = opts.onStage || null; act.done = opts.onDone || null;
    ringT = 0; ringKind = 'soft';
    ringMat.color.setHex(0xffd27a);
    return true;
  }

  /* v3.11.1 — 불전 올리기(서서): 두 손으로 금빛 시주 봉투를 들어 불전함 투입구에 올린 뒤 합장·목례 */
  function playDonate(opts = {}) {
    if (act.type) return false;
    resetProps();
    act.type = 'donate'; act.t = 0; act.dur = DONATE_ACTION_DUR;
    act.stageI = 0; act.stages = DONATE_STAGES;
    act.cb = opts.onStage || null; act.done = opts.onDone || null;
    ringT = 0; ringKind = 'soft';
    ringMat.color.setHex(0xffd766);
    return true;
  }

  function cancel() {
    if (!act.type) return null;
    const was = act.type;
    act.type = null;
    resetProps();
    ringMat.color.setHex(0xffe08a); ringKind = 'soft';
    return was;
  }

  /* 한 배의 자세 값 (0~1) */
  function bowPose(u) {
    // 0.00–0.50 합장하며 무릎 꿇기
    // 0.50–0.85 방석 위에 앉기
    // 0.85–1.70 상체를 깊이 숙여 이마·손바닥이 방석에 (오체투지)
    // 1.70–2.50 0.8초 머무름
    // 2.50–2.85 다시 일어나 합장
    // 2.85–3.10 잠시 합장으로 서 있기
    const p = { kneel: 0, fold: 0, hapj: 0, extend: 0, head: 0 };
    if (u < 0.5) {
      const a = easeInOut(u / 0.5);
      p.kneel = 0.82 * a; p.hapj = a;
    } else if (u < 0.85) {
      const a = easeInOut((u - 0.5) / 0.35);
      p.kneel = 0.82 + 0.18 * a; p.hapj = 1;
    } else if (u < 1.7) {
      const a = easeInOut((u - 0.85) / 0.85);
      p.kneel = 1; p.hapj = 1 - a; p.fold = a; p.extend = a;
    } else if (u < 2.5) {
      p.kneel = 1; p.fold = 1; p.extend = 1; p.head = 1;
      // 아주 미세한 숨쉬기
      const b = Math.sin((u - 1.7) * 3.4);
      p.fold = 1 - 0.006 * (0.5 + 0.5 * b);
    } else if (u < 2.85) {
      const a = easeInOut((u - 2.5) / 0.35);
      p.kneel = 1; p.fold = 1 - a; p.extend = 1 - a; p.hapj = a;
    } else {
      const a = easeInOut((u - 2.85) / 0.25);
      p.kneel = 1; p.hapj = 1 - 0.9 * a; p.head = 0;
    }
    return p;
  }

  function applyPose(p, sw, walk) {
    // 다리 — 무릎을 꿇고 앉는다
    legL.rotation.x = sw + 1.15 * p.kneel;
    legR.rotation.x = -sw + 1.15 * p.kneel;
    legL.rotation.z = 0.28 * p.kneel;
    legR.rotation.z = -0.28 * p.kneel;
    // 몸통 — 무릎은 방석 위에, 엉덩이를 뒤로 빼고 상체를 숙여 이마·손바닥이 방석 윗면에 닿는다
    // (root y = 방석 윗면. 모든 관절 높이를 방석 위로 보정해 머리·몸통·팔이 바닥 아래로 파묻히지 않는다)
    rig.position.y = -0.155 * p.kneel;
    body.position.y = 0.46 - 0.02 * p.kneel + 0.035 * p.fold;
    body.position.z = -0.06 * p.kneel - 0.44 * p.fold;
    body.rotation.x = 1.50 * p.fold + 0.05 * p.kneel;
    body.rotation.z = 0;
    // 머리 — 합장할 때 살짝 숙이고, 엎드릴 때 이마가 방석에 닿도록
    head.rotation.x = 0.32 * p.hapj + 0.18 * p.fold + 0.06 * p.kneel;
    head.rotation.y = Math.sin(elapsedTime * 0.55) * 0.08 * (1 - walk) * (1 - p.fold) * (1 - p.kneel);
    // 팔 — 합장 → 앞으로 뻗어 손바닥을 방석에 짚기 (몸통이 누운 각도에 맞춰 팔 각도 보정)
    const armX = clamp01(p.hapj) === 0 && p.extend === 0
      ? 0.13
      : lerp(lerp(0.13, -1.28, p.hapj), -0.62, p.extend);
    const armZ = lerp(lerp(0.13, -0.5, p.hapj), -0.30, p.extend);
    armL.rotation.x = armX + (p.kneel > 0.05 && p.fold === 0 && p.extend === 0 ? 0 : -sw * 0.85 * (1 - p.kneel));
    armR.rotation.x = armX + (p.kneel > 0.05 && p.fold === 0 && p.extend === 0 ? 0 : sw * 0.85 * (1 - p.kneel));
    armL.rotation.z = armZ;
    armR.rotation.z = -armZ;
    // 뻗은 두 손바닥을 살짝 벌려 방석에 나란히
    if (p.extend > 0.6) {
      armL.rotation.z = lerp(armL.rotation.z, 0.1, (p.extend - 0.6) / 0.4);
      armR.rotation.z = -armL.rotation.z;
    }
  }

  let elapsedTime = 0;

  /* v3.10.1 — 키프레임 트랙 보간(구간별 smoothstep) · 0~1 범위 자르기 */
  const seg01 = (x) => Math.max(0, Math.min(1, x));
  function track(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        const k = easeInOut(seg01((t - a[0]) / Math.max(0.0001, b[0] - a[0])));
        return a[1] + (b[1] - a[1]) * k;
      }
    }
    return keys[keys.length - 1][1];
  }

  /* 공양간 — 방석에 앉아(큰절 자세와 같은 무릎 꿇은 다리) 연잎차 · 공양 · 쉼을 행한다 */
  function applyRestPose(kind, t, dur) {
    const sit = easeInOut(seg01(t / 0.40)) * easeInOut(seg01((dur - t) / 0.30));
    legL.rotation.x = 1.15 * sit; legR.rotation.x = 1.15 * sit;
    legL.rotation.z = 0.28 * sit; legR.rotation.z = -0.28 * sit;
    rig.position.y = -0.155 * sit;
    body.position.z = -0.06 * sit;
    body.rotation.z = 0;

    let aLx = -0.55, aLz = -0.10, aRx = -0.55, aRz = 0.10, headX = 0.08, lean = 0.05;
    let drink = 0, spTilt = 0, breatheY = 0, cupOn = false, spoonOn = false;

    if (kind === 'tea') {
      // 무릎 위 → 다과상의 연잎찻잔 집기 → 입가로 들어 올려 기울여 마시기 → 내려놓기 → 무릎 위
      aRx = track(t, [[0, -0.55], [0.50, -0.55], [0.95, -1.12], [1.50, -2.15], [2.25, -2.15], [2.68, -1.12], [3.10, -0.55]]);
      aRz = track(t, [[0, 0.10], [0.50, 0.10], [0.95, 0.16], [1.50, 0.52], [2.25, 0.52], [2.68, 0.16], [3.10, 0.10]]);
      headX = track(t, [[0, 0.08], [0.95, 0.14], [1.50, 0.02], [1.70, -0.10], [2.05, -0.10], [2.28, 0.06], [2.68, 0.10], [3.10, 0.08]]);
      lean = track(t, [[0, 0.05], [0.95, 0.08], [1.50, 0.0], [2.25, 0.0], [2.68, 0.06], [3.10, 0.05]]);
      drink = track(t, [[1.58, 0], [1.86, 0.85], [2.06, 0.85], [2.24, 0]]);
      cupOn = t >= 0.95 && t < 2.68;
    } else if (kind === 'bowl') {
      // 무릎 위 → 합장 인사 → 왼손으로 그릇 받치고 오른손 숟가락 → 고개 끄덕이며 공양 → 내려놓기 → 무릎 위
      aRx = track(t, [[0, -0.55], [0.45, -0.55], [0.85, -1.29], [1.15, -1.29], [1.45, -0.75], [1.72, -1.05], [2.10, -2.02], [2.45, -2.02], [2.80, -1.05], [3.15, -0.55]]);
      aRz = track(t, [[0, 0.10], [0.45, 0.10], [0.85, 0.49], [1.15, 0.49], [1.45, 0.14], [1.72, 0.16], [2.10, 0.50], [2.45, 0.50], [2.80, 0.16], [3.15, 0.10]]);
      aLx = track(t, [[0, -0.55], [0.45, -0.55], [0.85, -1.29], [1.15, -1.29], [1.58, -0.98], [2.68, -0.98], [3.05, -0.55]]);
      aLz = track(t, [[0, -0.10], [0.45, -0.10], [0.85, -0.49], [1.15, -0.49], [1.58, -0.06], [2.68, -0.06], [3.05, -0.10]]);
      headX = track(t, [[0, 0.08], [0.45, 0.08], [0.85, 0.34], [1.15, 0.34], [1.45, 0.10], [2.10, 0.20], [2.45, 0.20], [2.80, 0.14], [3.15, 0.12]]);
      if (t > 2.12 && t < 2.60) headX += 0.14 * Math.sin((t - 2.12) / 0.45 * Math.PI * 2) * (1 - (t - 2.12) / 0.62);
      lean = track(t, [[0, 0.05], [0.45, 0.05], [0.85, 0.12], [1.15, 0.12], [1.45, 0.06], [2.10, 0.09], [2.80, 0.06], [3.15, 0.05]]);
      spTilt = track(t, [[1.86, 0], [2.08, 0.55], [2.36, 0.55], [2.58, 0]]);
      spoonOn = t >= 1.72 && t < 2.80;
    } else {
      // 잠시 쉬어가기 — 두 손을 무릎에 올리고 조용히 숨을 고른다 (명상 자세)
      const br = Math.sin(t * 1.55);
      aLx = -0.70; aRx = -0.70;
      aLz = track(t, [[0, -0.10], [0.50, 0.26], [2.95, 0.26]]);
      aRz = -aLz;
      headX = 0.20 + 0.04 * br;
      lean = 0.08 + 0.018 * br;
      breatheY = 0.012 * br * sit;
    }

    armL.rotation.x = lerp(0.13, aLx, sit);
    armL.rotation.z = lerp(0.13, aLz, sit);
    armR.rotation.x = lerp(0.13, aRx, sit);
    armR.rotation.z = lerp(-0.13, aRz, sit);
    head.rotation.x = lerp(0, headX, sit);
    head.rotation.y = 0;
    body.position.y = 0.46 - 0.02 * sit + breatheY;
    body.rotation.x = lean * sit;
    if (kind === 'rest') body.rotation.z = 0.012 * Math.sin(t * 0.8) * sit;

    handCup.visible = cupOn && sit > 0.5;
    if (handCup.visible) {
      handCup.rotation.x = -(armR.rotation.x + body.rotation.x) - drink;
      handCup.rotation.z = -armR.rotation.z;
    }
    handSpoon.visible = spoonOn && sit > 0.5;
    if (handSpoon.visible) {
      handSpoon.rotation.x = -(armR.rotation.x + body.rotation.x) - spTilt;
      handSpoon.rotation.z = -armR.rotation.z;
    }
  }

  /* 야외 공양단 — 서서 두 손으로 공양을 올리고(가슴 → 이마 → 제단에 올림) 합장 인사 */
  function applyOfferPose(kind, t, dur) {
    const ax = track(t, [[0, 0.13], [0.42, -1.15], [0.95, -2.28], [1.25, -2.28], [1.66, -1.25], [1.95, -1.25], [2.25, -1.29], [2.95, -1.29], [dur, 0.13]]);
    const az = track(t, [[0, 0.13], [0.42, 0.62], [0.95, 0.74], [1.25, 0.74], [1.66, 0.60], [1.95, 0.56], [2.25, 0.49], [2.95, 0.49], [dur, 0.13]]);
    const lean = track(t, [[0, 0], [0.42, 0.04], [0.95, 0.0], [1.25, 0.02], [1.66, 0.34], [1.95, 0.32], [2.25, 0.10], [2.95, 0.09], [dur, 0]]);
    let headX = track(t, [[0, 0], [0.42, 0.08], [0.95, 0.20], [1.25, 0.20], [1.66, 0.04], [1.95, 0.06], [2.25, 0.32], [2.95, 0.30], [dur, 0]]);
    if (t > 2.30 && t < 2.95) headX += 0.10 * Math.sin((t - 2.30) * 5.2) * seg01((2.95 - t) / 0.5);
    armL.rotation.x = ax; armR.rotation.x = ax;
    armL.rotation.z = -az; armR.rotation.z = az;
    body.position.set(0, 0.46, 0);
    body.rotation.x = lean; body.rotation.z = 0;
    head.rotation.x = headX; head.rotation.y = 0;
    rig.position.y = 0;
    legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
    // 두 손이 모이는 자리에 공양 소품을 들고 있는다
    const hy = 0.475 - 0.415 * Math.cos(az) * Math.cos(ax);
    const hz = -0.415 * Math.cos(az) * Math.sin(ax);
    carryBox.position.set(0, hy - 0.02, hz + 0.03);
    const hold = t >= 0.30 && t < 1.66;
    carryIncense.visible = kind === 'incense' && hold;
    carryFlower.visible = kind === 'flower' && hold;
    carryTea.visible = kind === 'tea' && hold;
  }

  /* v3.11.1 — 불전 올리기: 두 손으로 금빛 시주 봉투를 들어(허리→가슴→불전함 투입구) 합장·목례 */
  function applyDonatePose(t, dur) {
    const ax = track(t, [[0, 0.13], [0.32, -1.05], [0.95, -1.15], [1.35, -2.15], [1.72, -2.42], [1.95, -2.34], [2.42, -1.29], [3.05, -1.29], [dur, 0.13]]);
    const az = track(t, [[0, 0.13], [0.32, 0.52], [0.95, 0.55], [1.35, 0.36], [1.72, 0.28], [1.95, 0.30], [2.42, 0.49], [3.05, 0.49], [dur, 0.13]]);
    const lean = track(t, [[0, 0], [0.32, 0.08], [0.95, 0.05], [1.35, 0.10], [1.72, 0.16], [1.95, 0.20], [2.42, 0.16], [2.75, 0.34], [3.05, 0.30], [dur, 0]]);
    let headX = track(t, [[0, 0], [0.32, 0.10], [0.95, 0.22], [1.35, 0.02], [1.72, -0.14], [1.95, -0.10], [2.42, 0.34], [3.05, 0.30], [dur, 0]]);
    if (t > 2.55 && t < 3.15) headX += 0.08 * Math.sin((t - 2.55) * 6.0) * seg01((3.15 - t) / 0.4);
    armL.rotation.x = ax; armR.rotation.x = ax;
    armL.rotation.z = -az; armR.rotation.z = az;
    body.position.set(0, 0.46, 0);
    body.rotation.x = lean; body.rotation.z = 0;
    head.rotation.x = headX; head.rotation.y = 0;
    rig.position.y = 0;
    legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
    // 두 손으로 받들어 올리는 자세 — 금빛 시주 봉투를 손 앞에 들어 뒤·측면에서도 봉투 면이 보이게 살짝 돌려 든다
    const hy = 0.475 - 0.415 * Math.cos(az) * Math.cos(ax);
    const hz = -0.415 * Math.cos(az) * Math.sin(ax);
    carryBox.position.set(0.13, hy - 0.02, hz + 0.08);
    carryDonate.rotation.set(-0.28, 2.0, 0);
    carryDonate.visible = t >= 0.30 && t < 1.72;
  }

  function update(dt, time, speed) {
    elapsedTime = time;
    const out = { step: null, done: null };

    // 걷기
    const moving = speed > 0.2;
    walkAmt += ((moving ? Math.min(1, speed / 3.2) : 0) - walkAmt) * Math.min(1, dt * 10);
    phase += dt * (moving ? speed * 3.4 : 0);
    const sw = Math.sin(phase) * 0.72 * walkAmt;

    // 기본 자세로 리셋
    legL.rotation.set(sw, 0, 0);
    legR.rotation.set(-sw, 0, 0);
    armL.rotation.set(0.13 - sw * 0.85, 0, 0.13);
    armR.rotation.set(0.13 + sw * 0.85, 0, -0.13);
    body.position.set(0, 0.46, 0);
    body.rotation.set(0.055 * walkAmt, 0, Math.sin(phase) * 0.035 * walkAmt);
    head.rotation.set(Math.sin(time * 1.1) * 0.025, Math.sin(time * 0.55) * 0.1 * (1 - walkAmt), 0);
    rig.position.set(0, Math.abs(Math.sin(phase)) * 0.045 * walkAmt + Math.sin(time * 1.9) * 0.008, 0);
    armL.rotation.z = 0.13 + Math.sin(time * 1.6) * 0.015;
    armR.rotation.z = -0.13 - Math.sin(time * 1.6 + 0.6) * 0.015;

    if (act.type) {
      act.t += dt;
      if (act.type === 'hapjang') {
        const t = act.t;
        let f = 0;
        if (t < 0.42) f = easeInOut(t / 0.42);
        else if (t < 0.78) f = 1;
        else if (t < 1.2) f = 1 - easeInOut((t - 0.78) / 0.42);
        if (!act.fired && t >= 0.42) {
          act.fired = 1;
          if (act.cb) act.cb();
        }
        armL.rotation.x = 0.13 - 1.42 * f;
        armR.rotation.x = 0.13 - 1.42 * f;
        armL.rotation.z = 0.13 - 0.62 * f;
        armR.rotation.z = -0.13 + 0.62 * f;
        head.rotation.x = 0.34 * f;
        body.rotation.x = 0.09 * f;
        rig.position.y = -0.015 * f;
        if (t >= act.dur) { act.type = null; out.done = 'hapjang'; }
      } else if (act.type === 'bow') {
        const k = Math.min(2, Math.floor(act.t / BOW_SEG));
        const u = act.t - k * BOW_SEG;
        const p = bowPose(u);
        applyPose(p, sw, walkAmt);
        // 한 배를 다 올린 순간(이마가 방석에 닿을 때) 목탁 · 공덕
        if (act.fired <= k && u >= 1.62) {
          act.fired = k + 1;
          out.step = k + 1;
          if (act.cb) act.cb(k + 1);
        }
        if (act.t >= act.dur) {
          act.type = null;
          out.done = 'bow';
          if (act.done) act.done();
        }
      } else if (act.type === 'rest' || act.type === 'offer' || act.type === 'donate') {
        if (act.type === 'rest') {
          applyRestPose(act.restKind, act.t, act.dur);
          if (act.restKind === 'rest' && ringKind === 'peace' && ringT >= 1.35) ringT = 0;   // 쉼 — 평온 파동 반복
        } else if (act.type === 'donate') {
          applyDonatePose(act.t, act.dur);
        } else {
          applyOfferPose(act.offerKind, act.t, act.dur);
        }
        const stages = act.stages || [];
        while (act.stageI < stages.length && act.t >= stages[act.stageI][0]) {
          const ev = stages[act.stageI][1];
          act.stageI += 1;
          if (act.cb) act.cb(ev);
        }
        if (act.t >= act.dur) {
          const was = act.type;
          out.done = was;
          act.type = null;
          resetProps();
          ringMat.color.setHex(0xffe08a); ringKind = 'soft';
          if (act.done) act.done();
        }
      }
    }

    // 이펙트 링
    if (ringT < 1.8) {
      ringT += dt;
      const p = ringT / (ringKind === 'bow' ? 1.6 : (ringKind === 'peace' ? 1.35 : 1.0));
      const pr = clamp01(p);
      ring.scale.setScalar(0.6 + pr * 1.4);
      ringMat.opacity = Math.max(0, 1 - pr) * 0.7;
    } else {
      ringMat.opacity = 0;
    }

    return out;
  }

  function restState() {
    return {
      action: act.type, kind: act.type === 'rest' ? act.restKind : (act.type === 'offer' ? act.offerKind : (act.type === 'donate' ? 'donate' : null)),
      t: Number(act.t.toFixed(2)), dur: act.dur,
      cup: handCup.visible, spoon: handSpoon.visible,
      incense: carryIncense.visible, flower: carryFlower.visible, tea: carryTea.visible,
      envelope: carryDonate.visible,
      armR: Number(armR.rotation.x.toFixed(2)), head: Number(head.rotation.x.toFixed(2)), ring: Number(ringMat.opacity.toFixed(2))
    };
  }

  return {
    group: root,
    ring,
    figure: fig,
    dispose: fig.dispose,
    update, playHapjang, playBow, playRest, playOffer, playVow, playDonate, cancel, canAct, restState,
    get busy() { return !!act.type; },
    get action() { return act.type; },
    get progress() { return act.type === 'bow' ? act.t / act.dur : 0; }
  };
}

/**
 * 도반(참배객) — 가벼운 SD 캐릭터. 자세는 게임 루프가 직접 제어한다.
 */
export function createDevotee(THREE, opts = {}) {
  const fig = createFigure(THREE, { gender: opts.gender || 'male', detail: 'low', avatar: opts.avatar });
  const { rig, armL, armR, legL, legR, body, head } = fig;

  /** @param {object} p {kneel, fold, hapj, extend, walkPhase, walkAmt, time} */
  function pose(p) {
    const kneel = p.kneel || 0;
    const fold = p.fold || 0;
    const hapj = p.hapj || 0;
    const extend = p.extend || 0;
    const sw = Math.sin(p.walkPhase || 0) * 0.66 * (p.walkAmt || 0);
    legL.rotation.set(sw + 1.15 * kneel, 0, 0.28 * kneel);
    legR.rotation.set(-sw + 1.15 * kneel, 0, -0.28 * kneel);
    // 큰절 자세 높이 보정 — 무릎·몸통·머리·손이 방석 윗면(root y=0) 아래로 파묻히지 않게
    rig.position.y = -0.155 * kneel + Math.abs(Math.sin(p.walkPhase || 0)) * 0.04 * (p.walkAmt || 0);
    body.position.set(0, 0.46 - 0.02 * kneel + 0.035 * fold, -0.06 * kneel - 0.44 * fold);
    body.rotation.set(1.50 * fold + 0.05 * kneel + 0.04 * (p.walkAmt || 0), 0, 0);
    head.rotation.set(0.3 * hapj + 0.18 * fold + 0.06 * kneel + Math.sin((p.time || 0) * 1.1) * 0.02, 0, 0);
    const armX = lerp(lerp(0.13, -1.28, hapj), -0.62, extend);
    const armZ = lerp(lerp(0.13, -0.5, hapj), -0.30, extend);
    armL.rotation.set(armX - sw * 0.8, 0, armZ);
    armR.rotation.set(armX + sw * 0.8, 0, -armZ);
  }

  return { group: fig.group, pose, figure: fig, dispose: fig.dispose };
}
