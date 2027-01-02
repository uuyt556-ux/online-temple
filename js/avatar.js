/* ============================================================
   용궁사 — 3D SD 아바타 (남자 · 여자 / 관절 애니메이션)
   걷기 · 합장 · 삼배(오체투지 큰절) · 방석 자세 · 이펙트 링
   v3.7.0 — 아바타 꾸미기(법복 색 · 가사 색 · 머리/모자 · 염주/소품)
   ============================================================ */

import { normalizeAvatar, ROBE_COLORS, SASH_COLORS } from './deco.js?v=3.18.1';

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
/* v3.12.0 — 전수 3D 모션: 소원 연꽃 띄우기 · 인연의 쉼터 · 수능 촛불 · 소원 연등 · 범종(산언덕·마당) · 동전 던지기 · 소원 돌탑 · 12지신 참배 · 대불 참배 · 소원등 띄우기 */
export const SEEK_ACTION_DUR = {
  lotus: 3.30, shelter: 4.40, candle: 3.30, lantern: 4.70, bell3: 2.90, bell1: 2.50,
  coin: 2.60, tower: 3.05, zodiac: 2.90, healworship: 3.45, wish: 3.20, ablution: 4.35
};

/**
 * SD 체형 인물을 만든다. (플레이어 · 도반 공용)
 * @param {object} THREE three 모듈
 * @param {{gender?:'male'|'female', detail?:'full'|'low'}} opts
 */
/* v3.14.10 — 일반폰 최적화: 한 골격(그룹) 안에 정적으로 붙은 같은 재질의 부품 메시를 하나로 합친다.
   도반 1명당 메시 40개 → 약 25개(드로우콜 약 37% 절감). 그룹의 이동·회전(걷기·합장·큰절·고개)은
   그대로 그룹 단위로 움직이므로 모습과 애니메이션은 바뀌지 않는다. */
function mergeStaticGroup(THREE, group) {
  const buckets = new Map();
  for (const ch of group.children) {
    if (!ch.isMesh || ch.isInstancedMesh || Array.isArray(ch.material)) continue;
    if (!ch.geometry || !ch.geometry.attributes || !ch.geometry.attributes.position) continue;
    let arr = buckets.get(ch.material);
    if (!arr) { arr = []; buckets.set(ch.material, arr); }
    arr.push(ch);
  }
  const removed = [];
  for (const [mat, arr] of buckets) {
    if (arr.length < 2) continue;
    const ref = arr[0].geometry;
    const attrs = Object.keys(ref.attributes).sort().join(',');
    let ok = true;
    for (const m of arr) {
      const g = m.geometry;
      if (Object.keys(g.attributes).sort().join(',') !== attrs || (!!g.index !== !!ref.index)) { ok = false; break; }
      if (!g.attributes.normal || !g.attributes.uv) { ok = false; break; }
    }
    if (!ok) continue;
    const pos = [], nor = [], uvs = [], idx = [];
    let vOff = 0;
    for (const m of arr) {
      m.updateMatrix();
      const g = m.geometry.clone();
      g.applyMatrix4(m.matrix);
      const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv.array;
      for (let i = 0; i < p.length; i++) pos.push(p[i]);
      for (let i = 0; i < n.length; i++) nor.push(n[i]);
      for (let i = 0; i < uv.length; i++) uvs.push(uv[i]);
      if (g.index) { const ia = g.index.array; for (let i = 0; i < ia.length; i++) idx.push(ia[i] + vOff); }
      vOff += g.attributes.position.count;
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (ref.index) geo.setIndex(vOff > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    const merged = new THREE.Mesh(geo, mat);
    merged.castShadow = arr.some((m) => m.castShadow);
    merged.receiveShadow = arr.some((m) => m.receiveShadow);
    merged.name = 'merged-' + (mat.type || 'part');
    for (const m of arr) { group.remove(m); removed.push(m.geometry); }
    group.add(merged);
  }
  return removed;
}

function compactFigure(THREE, root, groups) {
  const removed = [];
  for (const g of groups) { if (g) removed.push(...mergeStaticGroup(THREE, g)); }
  if (!removed.length) return;
  // 합쳐서 장면에서 빠진 원래 지오메트리 중, 아직 다른 메시가 쓰지 않는 것만 정리한다
  const inUse = new Set();
  root.traverse((o) => { if (o.isMesh && o.geometry) inUse.add(o.geometry); });
  for (const g of removed) { if (g && !inUse.has(g) && g.dispose) g.dispose(); }
}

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
  /* ── v3.13.0 머리모양 (기본 · 상투 · 쪽머리 · 긴 생머리 · 양갈래 · 웨이브 · 포니테일 · 단발) ── */
  const hairGroup = new THREE.Group();
  hairGroup.name = 'deco-hair-' + av.hair;
  head.add(hairGroup);
  const H_SEG = low ? 12 : 24, H_SEG2 = low ? 8 : 16;
  const addHairCap = (r, phi, rotX) => { const c = add(hairGroup, new THREE.SphereGeometry(r, H_SEG, H_SEG2, 0, Math.PI * 2, 0, phi), mat.hair, 0, HEAD_Y, -0.006); c.rotation.x = rotX; return c; };
  const addFringe = () => {
    const fg = new THREE.SphereGeometry(0.1, low ? 8 : 14, low ? 6 : 10);
    [1, -1].forEach((sx) => { const f = add(hairGroup, fg, mat.hair, sx * 0.108, 0.368, 0.16); f.scale.set(0.95, 0.56, 0.62); f.rotation.z = sx * -0.3; });
  };
  const addShortBase = () => {
    addHairCap(0.268, 1.6, -0.62);
    const sg = new THREE.SphereGeometry(0.085, low ? 8 : 12, low ? 6 : 8);
    [1, -1].forEach((sx) => { const s = add(hairGroup, sg, mat.hair, sx * 0.205, 0.245, -0.075); s.scale.set(0.5, 0.95, 1.2); });
  };
  const addSideLocks = (len = 0.16, r = 0.042) => {
    [1, -1].forEach((sx) => { const lk = add(hairGroup, new THREE.CapsuleGeometry(r, len, 4, low ? 8 : 10), mat.hair, sx * 0.238, 0.11 - len * 0.35, 0.045); lk.rotation.z = sx * 0.16; });
  };
  if (av.hair === 'topknot') {
    addShortBase();
    const knot = add(hairGroup, new THREE.CapsuleGeometry(0.062, 0.05, 4, low ? 8 : 12), mat.hair, 0, 0.56, -0.02);
    knot.scale.set(0.9, 1.05, 0.9);
    const tie = add(hairGroup, new THREE.TorusGeometry(0.05, 0.014, 6, low ? 10 : 16), mat.gold, 0, 0.51, -0.02); tie.rotation.x = Math.PI / 2;
    const pin = add(hairGroup, new THREE.CylinderGeometry(0.011, 0.011, 0.24, 6), mat.gold, 0, 0.56, -0.02);
    pin.rotation.z = Math.PI / 2; pin.rotation.y = 0.25;
  } else if (av.hair === 'bun') {
    addShortBase();
    const bun2 = add(hairGroup, new THREE.SphereGeometry(0.115, low ? 10 : 16, low ? 8 : 12), mat.hair, 0, 0.2, -0.27);
    bun2.scale.set(1.12, 1, 0.86);
    const pin2 = add(hairGroup, new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6), mat.gold, 0, 0.215, -0.28);
    pin2.rotation.z = Math.PI / 2; pin2.rotation.y = 0.18;
    add(hairGroup, new THREE.SphereGeometry(0.026, 8, 6), mat.gold, 0.15, 0.215, -0.275);
    addSideLocks(0.16);
  } else if (av.hair === 'long') {
    addHairCap(0.272, 1.62, -0.5);
    addFringe();
    const back = add(hairGroup, new THREE.CapsuleGeometry(0.2, 0.42, 5, low ? 10 : 16), mat.hair, 0, -0.12, -0.15);
    back.scale.set(1.02, 1, 0.62);
    const back2 = add(hairGroup, new THREE.SphereGeometry(0.17, low ? 8 : 14, low ? 6 : 10), mat.hair, 0, -0.4, -0.12);
    back2.scale.set(1.1, 0.7, 0.55);
    addSideLocks(0.22, 0.045);
  } else if (av.hair === 'twin') {
    addHairCap(0.272, 1.62, -0.52);
    addFringe();
    addSideLocks(0.1, 0.038);
    const tg = new THREE.CapsuleGeometry(0.068, 0.3, 5, low ? 8 : 12);
    const tieM = new THREE.MeshStandardMaterial({ color: 0xe8a0a8, roughness: 0.6 });
    [1, -1].forEach((sx) => {
      const tail = add(hairGroup, tg, mat.hair, sx * 0.31, 0.1, -0.07);
      tail.rotation.z = sx * 0.32;
      const tie2 = add(hairGroup, new THREE.TorusGeometry(0.06, 0.018, 6, low ? 10 : 14), tieM, sx * 0.262, 0.28, -0.06);
      tie2.rotation.z = sx * 1.1;
    });
  } else if (av.hair === 'wave') {
    addHairCap(0.274, 1.62, -0.5);
    addFringe();
    const wg = new THREE.SphereGeometry(0.13, low ? 8 : 14, low ? 6 : 10);
    [[0, 0.27, -0.16, 1.25, 0.8], [0.05, 0.13, -0.2, 1.15, 0.9], [-0.05, -0.01, -0.19, 1.1, 1], [0.05, -0.15, -0.16, 1, 1.05], [-0.04, -0.29, -0.13, 0.86, 1.05], [0.03, -0.41, -0.09, 0.68, 1]].forEach(([x, y, z, sx, sy]) => {
      const w = add(hairGroup, wg, mat.hair, x, y, z);
      w.scale.set(sx, sy * 1.35, 0.62);
    });
    [1, -1].forEach((sx) => {
      [[0.22, 0.18], [0.255, 0.02], [0.225, -0.13]].forEach(([x, y]) => {
        const c = add(hairGroup, new THREE.SphereGeometry(0.075, low ? 6 : 10, low ? 5 : 8), mat.hair, sx * x, y, 0.02);
        c.scale.set(0.8, 1.15, 0.7);
      });
    });
  } else if (av.hair === 'pony') {
    addShortBase();
    addFringe();
    const tie3 = add(hairGroup, new THREE.TorusGeometry(0.055, 0.016, 6, low ? 10 : 16), mat.gold, 0, 0.41, -0.2); tie3.rotation.x = 0.5;
    const tail3 = add(hairGroup, new THREE.CapsuleGeometry(0.075, 0.34, 5, low ? 8 : 12), mat.hair, 0, 0.17, -0.37);
    tail3.rotation.x = 0.5;
    const tip = add(hairGroup, new THREE.CapsuleGeometry(0.05, 0.16, 4, low ? 8 : 10), mat.hair, 0, -0.06, -0.5);
    tip.rotation.x = 0.22;
  } else if (av.hair === 'bob') {
    addHairCap(0.276, 1.85, -0.35);
    addFringe();
    const bgS = new THREE.CapsuleGeometry(0.175, 0.14, 4, low ? 10 : 14);
    const back3 = add(hairGroup, bgS, mat.hair, 0, 0.02, -0.13); back3.scale.set(1.06, 1, 0.62);
    [1, -1].forEach((sx) => {
      const flap = add(hairGroup, new THREE.SphereGeometry(0.08, low ? 8 : 12, low ? 6 : 8), mat.hair, sx * 0.225, 0.11, -0.02);
      flap.scale.set(0.55, 1.35, 0.85);
    });
  } else if (gender === 'male') {
    // 동자승 — 단정한 짧은 머리 (기본)
    addShortBase();
  } else {
    // 단아한 쪽머리 (기본) — 이마 위로 올린 앞머리선 + 갈라진 앞머리 + 옆머리 + 쪽머리 + 비녀
    addHairCap(0.272, 1.62, -0.52);
    addFringe();
    const bun = add(hairGroup, new THREE.SphereGeometry(0.115, low ? 10 : 16, low ? 8 : 12), mat.hair, 0, 0.2, -0.26);
    bun.scale.set(1.12, 1, 0.86);
    const pin = add(hairGroup, new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6), mat.gold, 0, 0.215, -0.27);
    pin.rotation.z = Math.PI / 2; pin.rotation.y = 0.18;
    add(hairGroup, new THREE.SphereGeometry(0.026, 8, 6), mat.gold, 0.15, 0.215, -0.265);
    addSideLocks(0.16);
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

  /* ── v3.7.0 → v3.13.0 꾸미기: 법복·의상 · 머리모양 · 머리·모자 · 염주·소품 ── */
  const decoNames = [];
  if (av.hair !== 'basic') decoNames.push(hairGroup.name);

  /* ── v3.13.0 법복 · 의상: 색 외에 3D 의상 특징(긴 자락 · 깃 · 넓은 소매 · 무늬) ── */
  if (av.robe !== 'basic' && ROBE_COLORS[av.robe]) {
    decoNames.push('deco-robe-' + av.robe);
    const rc = ROBE_COLORS[av.robe];
    const trimM = new THREE.MeshStandardMaterial({ color: rc.trim != null ? rc.trim : rc.light, roughness: 0.55, emissive: 0x1a1408, emissiveIntensity: 0.12 });
    const goldM = new THREE.MeshStandardMaterial({ color: 0xe8c25a, roughness: 0.32, metalness: 0.55, emissive: 0x6a4408, emissiveIntensity: 0.3 });
    const inkM = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.85, transparent: true, opacity: 0.68 });
    const longSkirt = (top, bottom, h, y, hemMat) => {
      const sk = add(body, new THREE.CylinderGeometry(top, bottom, h, low ? 12 : 20), mat.robe, 0, y, 0);
      sk.scale.set(1, 1, 0.94);
      if (hemMat) { const hem = add(body, new THREE.TorusGeometry(bottom + 0.005, 0.02, 6, low ? 16 : 24), hemMat, 0, y - h / 2, 0); hem.rotation.x = Math.PI / 2; }
      return sk;
    };
    const collarV = (m) => {
      [1, -1].forEach((sx) => {
        const c = add(body, new THREE.BoxGeometry(0.06, 0.34, 0.03), m, sx * 0.075, 0.41, 0.195);
        c.rotation.z = sx * 0.42;
      });
      add(body, new THREE.BoxGeometry(0.03, 0.44, 0.028), m, 0, 0.25, 0.207);
    };
    const wideSleeves = (m, cuffM) => {
      [armL, armR].forEach((arm) => {
        const sl = add(arm, new THREE.CylinderGeometry(0.1, 0.158, 0.3, low ? 8 : 12), m, 0, -0.2, 0);
        sl.scale.set(1, 1, 0.9);
        const cf = add(arm, new THREE.TorusGeometry(0.152, 0.017, 6, low ? 10 : 14), cuffM, 0, -0.345, 0);
        cf.rotation.x = Math.PI / 2; cf.scale.set(1, 0.9, 1);
      });
    };
    if (av.robe === 'jangsam') {
      longSkirt(0.25, 0.34, 0.52, -0.24, trimM);
      collarV(trimM);
      wideSleeves(mat.robe, trimM);
    } else if (av.robe === 'dopo') {
      longSkirt(0.25, 0.355, 0.46, -0.21, trimM);
      collarV(trimM);
      wideSleeves(mat.robe, trimM);
    } else if (av.robe === 'durumagi') {
      longSkirt(0.26, 0.35, 0.5, -0.23, mat.robeDark);
      collarV(trimM);
      const blob = new THREE.SphereGeometry(0.085, low ? 6 : 10, low ? 5 : 8);
      [[0.12, 0.3, 0.19, 0.9, 0.55], [-0.13, 0.16, 0.19, 0.75, 0.5], [0.06, -0.1, 0.27, 1.1, 0.6], [-0.1, -0.3, 0.3, 0.85, 0.55]].forEach(([x, y, z, sx, sy]) => {
        const b2 = add(body, blob, inkM, x, y, z); b2.scale.set(sx, sy, 0.12);
      });
    } else if (av.robe === 'hanbok') {
      longSkirt(0.24, 0.4, 0.56, -0.26, goldM);
      collarV(goldM);
      wideSleeves(mat.robe, goldM);
      const ribbonM = new THREE.MeshStandardMaterial({ color: 0xe8c36a, roughness: 0.5, emissive: 0x4a3408, emissiveIntensity: 0.25 });
      const r1 = add(body, new THREE.BoxGeometry(0.05, 0.22, 0.025), ribbonM, 0.07, 0.2, 0.215); r1.rotation.z = 0.28;
      const r2 = add(body, new THREE.BoxGeometry(0.05, 0.2, 0.025), ribbonM, -0.05, 0.18, 0.215); r2.rotation.z = -0.3;
      add(body, new THREE.SphereGeometry(0.035, 8, 6), ribbonM, 0.01, 0.31, 0.22);
    } else if (av.robe === 'kasaya') {
      longSkirt(0.25, 0.35, 0.5, -0.23, goldM);
      collarV(goldM);
      wideSleeves(mat.robe, goldM);
      [0.14, 0.26, 0.38].forEach((y) => add(body, new THREE.BoxGeometry(0.46, 0.02, 0.03), goldM, 0, y, 0.2));
      [-0.1, 0.1].forEach((x) => add(body, new THREE.BoxGeometry(0.02, 0.3, 0.03), goldM, x, 0.26, 0.2));
      [0.03, 0.28].forEach((y) => add(body, new THREE.SphereGeometry(0.03, 8, 6), goldM, 0, y, 0.225));
      add(body, new THREE.BoxGeometry(0.42, 0.02, 0.03), goldM, 0, 0.28, -0.2);
    }
  }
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
  } else if (av.hat === 'dugeon') {
    // 두건 — 이마를 감싸 매듭지은 천 두건
    const cloth = new THREE.MeshStandardMaterial({ color: 0x3d5a80, roughness: 0.85 });
    const clothDark = new THREE.MeshStandardMaterial({ color: 0x2c4464, roughness: 0.9 });
    const dg = new THREE.Group(); dg.name = 'deco-hat-dugeon';
    const cap2 = add(dg, new THREE.SphereGeometry(0.28, low ? 12 : 24, low ? 8 : 16, 0, Math.PI * 2, 0, 1.72), cloth, 0, HEAD_Y, -0.004); cap2.rotation.x = -0.46;
    const band2 = add(dg, new THREE.TorusGeometry(0.255, 0.03, 6, low ? 16 : 24), clothDark, 0, 0.352, 0.005);
    band2.rotation.x = Math.PI / 2 - 0.16; band2.scale.set(1.02, 0.96, 1);
    add(dg, new THREE.SphereGeometry(0.06, low ? 8 : 12, low ? 6 : 8), clothDark, 0.16, 0.3, -0.22);
    [1, -1].forEach((sx) => { const tl = add(dg, new THREE.CapsuleGeometry(0.032, 0.16, 4, low ? 6 : 8), cloth, sx * 0.06, 0.13, -0.27); tl.rotation.z = sx * 0.18; tl.rotation.x = -0.12; });
    head.add(dg); decoNames.push(dg.name);
  } else if (av.hat === 'julip') {
    // 죽립 삿갓 — 납작하게 엮은 푸른 대나무 삿갓
    const bamboo = new THREE.MeshStandardMaterial({ color: 0xb7c48a, roughness: 0.9, side: THREE.DoubleSide });
    const bambooD = new THREE.MeshStandardMaterial({ color: 0x7f8c55, roughness: 0.92 });
    const jg = new THREE.Group(); jg.name = 'deco-hat-julip';
    add(jg, new THREE.ConeGeometry(0.52, 0.13, low ? 16 : 30, 1, true), bamboo, 0, 0.485, 0);
    const brim2 = add(jg, new THREE.TorusGeometry(0.52, 0.015, 6, low ? 16 : 30), bambooD, 0, 0.42, 0); brim2.rotation.x = Math.PI / 2;
    const ring2 = add(jg, new THREE.TorusGeometry(0.3, 0.011, 5, low ? 14 : 24), bambooD, 0, 0.49, 0); ring2.rotation.x = Math.PI / 2;
    add(jg, new THREE.CylinderGeometry(0.03, 0.045, 0.06, 8), bambooD, 0, 0.575, 0);
    [-1, 1].forEach((sx) => { const cord = add(jg, new THREE.CylinderGeometry(0.008, 0.008, 0.25, 5), bambooD, sx * 0.19, 0.3, 0.02); cord.rotation.z = sx * 0.3; });
    head.add(jg); decoNames.push(jg.name);
  } else if (av.hat === 'beanie') {
    // 털 비니 — 방울 달린 포근한 털모자
    const knit = new THREE.MeshStandardMaterial({ color: 0xc96a3a, roughness: 0.95 });
    const knitB = new THREE.MeshStandardMaterial({ color: 0x9c4f26, roughness: 0.95 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf2e6cf, roughness: 0.95 });
    const bn = new THREE.Group(); bn.name = 'deco-hat-beanie';
    const cap3 = add(bn, new THREE.SphereGeometry(0.282, low ? 12 : 24, low ? 8 : 16, 0, Math.PI * 2, 0, 1.58), knit, 0, HEAD_Y + 0.005, -0.004); cap3.rotation.x = -0.26;
    const rim = add(bn, new THREE.TorusGeometry(0.238, 0.048, 8, low ? 16 : 24), knitB, 0, 0.342, 0.004); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 0.96, 1);
    add(bn, new THREE.SphereGeometry(0.065, low ? 8 : 12, low ? 6 : 10), cream, 0, 0.545, -0.01);
    head.add(bn); decoNames.push(bn.name);
  } else if (av.hat === 'yugeon') {
    // 선비 유건 — 검은 천으로 지은 선비의 관
    const black = new THREE.MeshStandardMaterial({ color: 0x23252b, roughness: 0.8 });
    const blackL = new THREE.MeshStandardMaterial({ color: 0x34373f, roughness: 0.8 });
    const yg = new THREE.Group(); yg.name = 'deco-hat-yugeon';
    add(yg, new THREE.BoxGeometry(0.44, 0.2, 0.44), black, 0, 0.42, 0);
    add(yg, new THREE.BoxGeometry(0.3, 0.13, 0.3), blackL, 0, 0.58, 0);
    add(yg, new THREE.BoxGeometry(0.07, 0.3, 0.47), blackL, 0, 0.44, 0);
    add(yg, new THREE.BoxGeometry(0.46, 0.03, 0.07), blackL, 0, 0.33, 0.15);
    [-1, 1].forEach((sx) => { const strap = add(yg, new THREE.BoxGeometry(0.035, 0.22, 0.02), blackL, sx * 0.2, 0.22, -0.05); strap.rotation.z = sx * 0.06; });
    head.add(yg); decoNames.push(yg.name);
  } else if (av.hat === 'gatblack' || av.hat === 'gatwhite') {
    // 전통 흑립 갓 · 백립 갓 — 넓은 대나무 챙과 둥근 관모
    const isWhite = av.hat === 'gatwhite';
    const bodyM = new THREE.MeshStandardMaterial({ color: isWhite ? 0xe9e5da : 0x1e1c1c, roughness: 0.6 });
    const bandM = new THREE.MeshStandardMaterial({ color: isWhite ? 0x7fb7a4 : 0xc9a24a, roughness: 0.45, metalness: 0.35, emissive: 0x1a1408, emissiveIntensity: 0.15 });
    const gt = new THREE.Group(); gt.name = 'deco-hat-' + av.hat;
    add(gt, new THREE.CylinderGeometry(0.62, 0.62, 0.022, low ? 18 : 36), bodyM, 0, 0.425, 0);
    const rimT = add(gt, new THREE.TorusGeometry(0.615, 0.014, 6, low ? 18 : 36), bandM, 0, 0.425, 0); rimT.rotation.x = Math.PI / 2;
    add(gt, new THREE.CylinderGeometry(0.175, 0.225, 0.25, low ? 12 : 20), bodyM, 0, 0.56, 0);
    const band4 = add(gt, new THREE.TorusGeometry(0.215, 0.02, 6, low ? 12 : 20), bandM, 0, 0.47, 0); band4.rotation.x = Math.PI / 2;
    add(gt, new THREE.CylinderGeometry(0.06, 0.09, 0.03, 10), bandM, 0, 0.695, 0);
    [-1, 1].forEach((sx) => { const cord2 = add(gt, new THREE.CylinderGeometry(0.008, 0.008, 0.3, 5), bodyM, sx * 0.2, 0.27, 0.02); cord2.rotation.z = sx * 0.3; });
    head.add(gt); decoNames.push(gt.name);
  } else if (av.hat === 'lotuscrown') {
    // 금빛 연꽃관 — 황금 연꽃잎으로 빚은 관
    const goldC = new THREE.MeshStandardMaterial({ color: 0xe8c25a, roughness: 0.3, metalness: 0.6, emissive: 0x7a5208, emissiveIntensity: 0.4 });
    const gemM = new THREE.MeshStandardMaterial({ color: 0xd94f6a, roughness: 0.25, emissive: 0x6a1024, emissiveIntensity: 0.5 });
    const lc = new THREE.Group(); lc.name = 'deco-hat-lotuscrown';
    const band5 = add(lc, new THREE.TorusGeometry(0.24, 0.032, 8, low ? 16 : 28), goldC, 0, 0.375, 0); band5.rotation.x = Math.PI / 2; band5.scale.set(1, 0.96, 1);
    const petalG = new THREE.SphereGeometry(0.075, low ? 8 : 12, low ? 6 : 10);
    [[0, 0.2], [0.58, 0.82], [-0.58, 0.82], [1.15, 0.42], [-1.15, 0.42], [2.3, 0.42], [-2.3, 0.42]].forEach(([a, tilt]) => {
      const px = Math.sin(a) * 0.2, pz = Math.cos(a) * 0.2;
      const pt = add(lc, petalG, goldC, px, 0.47, pz);
      pt.scale.set(0.62, 1.28, 0.34);
      pt.rotation.set(tilt * 0.9, a, 0, 'YXZ');
    });
    add(lc, new THREE.SphereGeometry(0.036, 10, 8), gemM, 0, 0.435, 0.235);
    head.add(lc); decoNames.push(lc.name);
  } else if (av.hat === 'hwagwan') {
    // 꽃 화관 — 들꽃을 엮어 두른 화관
    const hw = new THREE.Group(); hw.name = 'deco-hat-hwagwan';
    const cols = [0xf2a3b8, 0xf5d36a, 0xffffff, 0xe86a7a, 0xc9a3e0];
    const petalM = cols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
    const leafM = new THREE.MeshStandardMaterial({ color: 0x5a9a5e, roughness: 0.8 });
    const centerG = new THREE.SphereGeometry(0.028, low ? 6 : 10, low ? 5 : 8);
    const petG = new THREE.SphereGeometry(0.024, low ? 6 : 8, low ? 5 : 6);
    const NF = low ? 8 : 12;
    for (let i = 0; i < NF; i++) {
      const a = (i / NF) * Math.PI * 2;
      const cx = Math.cos(a) * 0.235, cz = Math.sin(a) * 0.235, cy = 0.35 + Math.sin(a * 2) * 0.012;
      add(hw, centerG, mat.gold, cx, cy, cz);
      for (let k = 0; k < 4; k++) {
        const pa = (k / 4) * Math.PI * 2 + i;
        const p2 = add(hw, petG, petalM[(i + k) % petalM.length], cx + Math.cos(pa) * 0.035, cy + Math.sin(a) * 0.03, cz - Math.sin(pa) * 0.02 * Math.cos(a));
        p2.scale.set(1, 1, 0.6);
      }
      if (i % 2 === 0) { const lf = add(hw, petG, leafM, Math.cos(a + 0.26) * 0.26, cy + 0.02, Math.sin(a + 0.26) * 0.26); lf.scale.set(1.1, 0.7, 0.5); }
    }
    head.add(hw); decoNames.push(hw.name);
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
  } else if (av.item === 'pouch') {
    // 복주머니 — 허리춤에 찬 붉은 복주머니
    const silk = new THREE.MeshStandardMaterial({ color: 0xc8433c, roughness: 0.5, emissive: 0x4a1210, emissiveIntensity: 0.22 });
    const pg2 = new THREE.Group(); pg2.name = 'deco-item-pouch';
    pg2.position.set(0.2, 0.07, 0.15);
    const bag = add(pg2, new THREE.SphereGeometry(0.085, low ? 8 : 14, low ? 6 : 10), silk, 0, -0.1, 0);
    bag.scale.set(1, 1.1, 0.85);
    const neckT = add(pg2, new THREE.TorusGeometry(0.05, 0.014, 6, low ? 10 : 16), mat.gold, 0, 0.0, 0); neckT.rotation.x = Math.PI / 2;
    add(pg2, new THREE.SphereGeometry(0.048, low ? 8 : 12, low ? 6 : 8), silk, 0, 0.055, 0);
    add(pg2, new THREE.CylinderGeometry(0.008, 0.008, 0.12, 5), mat.gold, 0, 0.06, 0);
    add(pg2, new THREE.SphereGeometry(0.028, 8, 6), mat.gold, 0.06, -0.02, 0.01);
    body.add(pg2); decoNames.push(pg2.name);
  } else if (av.item === 'gourd') {
    // 호리병 — 손에 든 조롱박 호리병
    const gourdM = new THREE.MeshStandardMaterial({ color: 0xc9a15a, roughness: 0.55 });
    const cordM = new THREE.MeshStandardMaterial({ color: 0xc8433c, roughness: 0.7 });
    const gd = new THREE.Group(); gd.name = 'deco-item-gourd';
    gd.position.set(0.01, -0.63, 0.05);
    const lowB = add(gd, new THREE.SphereGeometry(0.085, low ? 8 : 14, low ? 6 : 10), gourdM, 0, 0, 0); lowB.scale.set(1, 0.95, 1);
    add(gd, new THREE.SphereGeometry(0.055, low ? 8 : 12, low ? 6 : 8), gourdM, 0, 0.1, 0);
    add(gd, new THREE.CylinderGeometry(0.02, 0.03, 0.05, 8), gourdM, 0, 0.155, 0);
    add(gd, new THREE.CylinderGeometry(0.016, 0.02, 0.03, 8), cordM, 0, 0.19, 0);
    const tie4 = add(gd, new THREE.TorusGeometry(0.048, 0.01, 5, low ? 10 : 14), cordM, 0, 0.07, 0); tie4.rotation.x = Math.PI / 2;
    add(gd, new THREE.CylinderGeometry(0.006, 0.006, 0.1, 5), cordM, 0, 0.25, 0);
    armL.add(gd); decoNames.push(gd.name);
  } else if (av.item === 'fan') {
    // 접이식 부채 — 손에 든 흰 접이식 부채
    const paperM = new THREE.MeshStandardMaterial({ color: 0xf2ead6, roughness: 0.7, side: THREE.DoubleSide });
    const ribM = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.55 });
    const fg = new THREE.Group(); fg.name = 'deco-item-fan';
    fg.position.set(-0.02, -0.44, 0.13);
    fg.rotation.set(0.12, 0.18, -0.55);
    add(fg, new THREE.CircleGeometry(0.27, low ? 10 : 18, Math.PI * 0.12, Math.PI * 0.78), paperM, 0, 0.06, 0);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.12 + (i / 4) * Math.PI * 0.78;
      const rib = add(fg, new THREE.BoxGeometry(0.012, 0.28, 0.008), ribM, Math.cos(a) * 0.13, 0.06 + Math.sin(a) * 0.13, 0.004);
      rib.rotation.z = a - Math.PI / 2;
    }
    add(fg, new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6), ribM, 0, 0.02, 0);
    armR.add(fg); decoNames.push(fg.name);
  } else if (av.item === 'scroll') {
    // 두루마리 — 손에 든 경전 두루마리
    const paperS = new THREE.MeshStandardMaterial({ color: 0xefe3c4, roughness: 0.75 });
    const rodM = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.5 });
    const tieM = new THREE.MeshStandardMaterial({ color: 0xc8433c, roughness: 0.7 });
    const scg = new THREE.Group(); scg.name = 'deco-item-scroll';
    scg.position.set(0.0, -0.45, 0.05);
    scg.rotation.z = 0.55;
    const roll = add(scg, new THREE.CylinderGeometry(0.04, 0.04, 0.4, low ? 8 : 12), paperS, 0, 0, 0); roll.rotation.z = Math.PI / 2;
    [1, -1].forEach((sx) => { const cap4 = add(scg, new THREE.CylinderGeometry(0.047, 0.047, 0.035, low ? 8 : 12), rodM, sx * 0.21, 0, 0); cap4.rotation.z = Math.PI / 2; });
    const tie5 = add(scg, new THREE.TorusGeometry(0.043, 0.008, 5, low ? 10 : 14), tieM, 0, 0, 0); tie5.rotation.y = Math.PI / 2;
    armL.add(scg); decoNames.push(scg.name);
  } else if (av.item === 'mala') {
    // 108염주 목걸이 — 가슴깊이 늘어뜨린 긴 염주
    const beadM = new THREE.MeshStandardMaterial({ color: 0x7a4a22, roughness: 0.45 });
    const mlg = new THREE.Group(); mlg.name = 'deco-item-mala';
    const beadG = new THREE.SphereGeometry(0.023, low ? 6 : 10, low ? 4 : 8);
    const NM = low ? 14 : 24;
    for (let i = 0; i <= NM; i++) {
      const a = -Math.PI * 0.12 + (i / NM) * Math.PI * 1.24;
      const x = Math.cos(a) * 0.185;
      const y = 0.3 + Math.sin(a) * 0.23;
      const z = 0.205 + Math.cos(a) * 0.035;
      add(mlg, beadG, i === Math.round(NM / 2) ? mat.gold : beadM, x, y, z);
    }
    add(mlg, new THREE.SphereGeometry(0.04, 10, 8), mat.gold, 0, 0.065, 0.24);
    add(mlg, new THREE.CylinderGeometry(0.012, 0.02, 0.12, 6), new THREE.MeshStandardMaterial({ color: 0xc8433c, roughness: 0.7 }), 0, -0.02, 0.24);
    body.add(mlg); decoNames.push(mlg.name);
  } else if (av.item === 'staff') {
    // 육환장 — 고리가 여섯 개 달린 수행 지팡이
    const shaftM = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.5 });
    const stf = new THREE.Group(); stf.name = 'deco-item-staff';
    stf.position.set(0, -0.3, 0.07);
    add(stf, new THREE.CylinderGeometry(0.02, 0.022, 1.3, low ? 6 : 10), shaftM, 0, 0, 0);
    add(stf, new THREE.SphereGeometry(0.046, low ? 8 : 12, low ? 6 : 8), mat.gold, 0, 0.67, 0);
    add(stf, new THREE.ConeGeometry(0.03, 0.09, low ? 6 : 10), mat.gold, 0, 0.735, 0);
    const holder = add(stf, new THREE.TorusGeometry(0.075, 0.012, 6, low ? 10 : 16), mat.gold, 0, 0.62, 0); holder.rotation.y = 0.2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ring3 = add(stf, new THREE.TorusGeometry(0.032, 0.007, 5, low ? 8 : 10), mat.gold, Math.cos(a) * 0.06, 0.56, Math.sin(a) * 0.06);
      ring3.rotation.y = a; ring3.rotation.x = 0.3;
    }
    armR.add(stf); decoNames.push(stf.name);
  }

  /* ── 바닥 이펙트 링 ── */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 40), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.visible = false;   // v3.14.10 — 링 연출이 시작될 때만 보이게(불필요한 투명 드로우콜 제거)
  root.add(ring);

  root.traverse((o) => { if (o.isMesh && !low) o.castShadow = true; });
  // v3.14.10 — 정적 부품 메시 병합 (드로우콜 절감 · 모습/애니메이션 동일)
  try { compactFigure(THREE, root, [legL, legR, body, armL, armR, head, ...head.children.filter((c) => c && c.isGroup)]); } catch (e) { /* 병합 실패 시 원본 유지 */ }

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
  /* v3.14.8 — 앉아있기 상태 (on: 앉기/일어서기 목표 · amt: 0 서 있음 → 1 단정히 앉음 보간값) */
  const sit = { on: false, amt: 0 };
  /* v3.15.0 — 탑돌이: 합장한 두 손을 가슴에 모은 채로 걷는 자세 (걷기 위에 합장 팔을 덧입힌다) */
  const tapdol = { on: false, amt: 0 };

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
  /* ── v3.12.0: 전수 3D 모션 소품 — 연꽃 · 촛불 · 연등 · 동전 · 돌 · 소원등 ── */
  /* ── v3.12.0: 전수 3D 모션 소품 — 연꽃 · 촛불 · 연등 · 동전 · 돌 · 소원등 ── */
  const glowTexSeek = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();
  const seekMat = {
    petal: new THREE.MeshStandardMaterial({ color: 0xffb0cc, roughness: 0.55, emissive: 0x8a3550, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
    petalPale: new THREE.MeshStandardMaterial({ color: 0xffe6ee, roughness: 0.6, emissive: 0x7a4a55, emissiveIntensity: 0.35, side: THREE.DoubleSide }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f9a5e, roughness: 0.75, emissive: 0x123a1c, emissiveIntensity: 0.25, side: THREE.DoubleSide }),
    wax: new THREE.MeshStandardMaterial({ color: 0xfff6e6, roughness: 0.5, emissive: 0x6a5a3a, emissiveIntensity: 0.25 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xbdb5a2, roughness: 0.95, flatShading: true }),
    goldC: new THREE.MeshStandardMaterial({ color: 0xffd05a, metalness: 0.85, roughness: 0.25, emissive: 0x7a4c08, emissiveIntensity: 0.55 }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffc24a, toneMapped: false }),
    paper: new THREE.MeshStandardMaterial({ color: 0xffd9a0, roughness: 0.6, emissive: 0xff9a3c, emissiveIntensity: 0.95, side: THREE.DoubleSide }),
    pinkBody: new THREE.MeshStandardMaterial({ color: 0xff8fb4, roughness: 0.5, emissive: 0xc8507a, emissiveIntensity: 0.75, side: THREE.DoubleSide })
  };
  // ① 소원 연꽃 (분홍 8잎 + 연노랑 안잎 + 금빛 꽃술 + 연잎)
  const carryLotus = new THREE.Group(); carryLotus.name = 'seek-lotus'; carryBox.add(carryLotus);
  {
    const pad = addP(carryLotus, new THREE.CylinderGeometry(0.2, 0.2, 0.018, 16), seekMat.leaf, 0, -0.05, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pt = addP(carryLotus, new THREE.ConeGeometry(0.055, 0.19, 5), i % 2 ? seekMat.petal : seekMat.petalPale, Math.cos(a) * 0.075, 0.03, Math.sin(a) * 0.075);
      pt.rotation.set(Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.35;
      const pt = addP(carryLotus, new THREE.ConeGeometry(0.042, 0.14, 5), seekMat.petal, Math.cos(a) * 0.035, 0.075, Math.sin(a) * 0.035);
      pt.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    }
    addP(carryLotus, new THREE.SphereGeometry(0.045, 10, 8), seekMat.goldC, 0, 0.09, 0);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexSeek, color: 0xffc6de, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.set(0.75, 0.75, 1); gl.position.y = 0.05; carryLotus.add(gl);
  }
  carryLotus.visible = false;
  // ② 촛불 (흰 초 + 촛불 + 작은 빛망울)
  const carryCandleW = new THREE.Group(); carryCandleW.name = 'seek-candle'; carryBox.add(carryCandleW);
  {
    addP(carryCandleW, new THREE.CylinderGeometry(0.05, 0.058, 0.22, 14), seekMat.wax, 0, 0.11, 0);
    addP(carryCandleW, new THREE.SphereGeometry(0.035, 10, 8), seekMat.flame, 0, 0.27, 0).scale.set(0.8, 1.7, 0.8);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexSeek, color: 0xffb055, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.set(0.7, 0.7, 1); gl.position.y = 0.27; carryCandleW.add(gl);
  }
  carryCandleW.visible = false;
  // ③ 소원 연등 (분홍 연등 몸통 + 금빛 캡 + 빛망울)
  const carryLanternW = new THREE.Group(); carryLanternW.name = 'seek-lantern'; carryBox.add(carryLanternW);
  {
    const body = addP(carryLanternW, new THREE.SphereGeometry(0.16, 14, 10), seekMat.pinkBody, 0, 0.02, 0); body.scale.set(1, 1.22, 1);
    addP(carryLanternW, new THREE.CylinderGeometry(0.07, 0.09, 0.04, 12), seekMat.goldC, 0, 0.215, 0);
    addP(carryLanternW, new THREE.CylinderGeometry(0.09, 0.07, 0.04, 12), seekMat.goldC, 0, -0.175, 0);
    addP(carryLanternW, new THREE.ConeGeometry(0.045, 0.16, 8), seekMat.petal, 0, -0.27, 0);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexSeek, color: 0xffb3c8, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.set(0.95, 0.95, 1); gl.position.y = 0.02; carryLanternW.add(gl);
  }
  carryLanternW.visible = false;
  // ④ 금화 한 닢
  const carryCoinW = new THREE.Group(); carryCoinW.name = 'seek-coin'; carryBox.add(carryCoinW);
  {
    const c = addP(carryCoinW, new THREE.CylinderGeometry(0.075, 0.075, 0.022, 16), seekMat.goldC, 0, 0, 0);
    c.rotation.x = Math.PI / 2;
  }
  carryCoinW.visible = false;
  // ⑤ 소원 돌 (회강암 돌 하나)
  const carryStoneW = new THREE.Group(); carryStoneW.name = 'seek-stone'; carryBox.add(carryStoneW);
  {
    const st = addP(carryStoneW, new THREE.DodecahedronGeometry(0.15, 0), seekMat.stone, 0, 0, 0);
    st.scale.set(1.15, 0.82, 1.0);
  }
  carryStoneW.visible = false;
  // ⑥ 소원등 (하늘로 오를 종이 소원등)
  const carrySkyLanternW = new THREE.Group(); carrySkyLanternW.name = 'seek-skylantern'; carryBox.add(carrySkyLanternW);
  {
    const b = addP(carrySkyLanternW, new THREE.CylinderGeometry(0.13, 0.17, 0.3, 12, 1, true), seekMat.paper, 0, 0.02, 0);
    b.scale.set(1, 1, 1);
    addP(carrySkyLanternW, new THREE.CylinderGeometry(0.17, 0.17, 0.02, 12), seekMat.goldC, 0, -0.13, 0);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexSeek, color: 0xffc27a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.set(0.95, 0.95, 1); gl.position.y = 0.0; carrySkyLanternW.add(gl);
  }
  carrySkyLanternW.visible = false;
  // ⑦ 감로수 국자 (나무 손잡이 · 금빛 국자 통 · 맑은 감로수) — v3.14.0 관불의식(욕불)
  const carryLadle = new THREE.Group(); carryLadle.name = 'seek-ladle'; carryBox.add(carryLadle);
  {
    const woodL = new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.55, metalness: 0.08, emissive: 0x2a1a08, emissiveIntensity: 0.3 });
    const goldL = new THREE.MeshStandardMaterial({ color: 0xffd76a, metalness: 0.85, roughness: 0.24, emissive: 0x6a4208, emissiveIntensity: 0.55, side: THREE.DoubleSide });
    const handle = addP(carryLadle, new THREE.CylinderGeometry(0.022, 0.030, 0.46, 10), woodL, 0, 0, -0.14);
    handle.rotation.x = Math.PI / 2;
    [0.07, -0.33].forEach((hz) => { addP(carryLadle, new THREE.TorusGeometry(0.028, 0.011, 6, 12), goldL, 0, 0, hz); });
    addP(carryLadle, new THREE.SphereGeometry(0.03, 8, 6), goldL, 0, 0, -0.375).scale.set(1, 1, 0.7);
    addP(carryLadle, new THREE.SphereGeometry(0.115, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), goldL, 0, 0.05, 0.20);
    const cr = addP(carryLadle, new THREE.TorusGeometry(0.115, 0.012, 6, 20), goldL, 0, 0.05, 0.20); cr.rotation.x = Math.PI / 2;
    const cw = addP(carryLadle, new THREE.CircleGeometry(0.102, 16), new THREE.MeshStandardMaterial({ color: 0xa8ecf6, transparent: true, opacity: 0.88, roughness: 0.1, emissive: 0x2b7f90, emissiveIntensity: 0.55, side: THREE.DoubleSide }), 0, 0.036, 0.20);
    cw.rotation.x = -Math.PI / 2;
  }
  carryLadle.visible = false;
  function resetProps() {
    handCup.visible = false; handSpoon.visible = false;
    carryIncense.visible = false; carryFlower.visible = false; carryTea.visible = false;
    carryDonate.visible = false;
    carryLotus.visible = false; carryCandleW.visible = false; carryLanternW.visible = false;
    carryCoinW.visible = false; carryStoneW.visible = false; carrySkyLanternW.visible = false; carryLadle.visible = false;
  }

  const REST_STAGES = {
    tea: [[0.95, 'pickup'], [1.72, 'sip'], [2.68, 'putdown']],
    bowl: [[0.80, 'greet'], [1.72, 'pickup'], [2.18, 'eat'], [2.82, 'putdown']],
    rest: [[0.85, 'breathe'], [1.65, 'breathe'], [2.45, 'breathe']]
  };
  const OFFER_STAGES = [[0.30, 'item'], [1.66, 'place'], [2.28, 'hapjang']];
  const VOW_STAGES = [[0.32, 'item'], [1.35, 'place'], [2.25, 'hapjang']];
  const DONATE_STAGES = [[0.30, 'item'], [1.72, 'place'], [2.42, 'hapjang']];
  /* v3.12.0 — 전수 3D 모션 이벤트 타임라인 */
  const SEEK_STAGES = {
    lotus: [[0.32, 'item'], [1.38, 'place'], [2.30, 'hapjang']],
    shelter: [[0.55, 'sit'], [1.25, 'breathe'], [2.15, 'breathe'], [3.05, 'breathe'], [3.78, 'rise']],
    candle: [[0.32, 'item'], [1.52, 'place'], [2.35, 'hapjang']],
    lantern: [[0.32, 'item'], [1.46, 'hang'], [2.30, 'hapjang']],
    bell3: [[0.36, 'grab'], [1.22, 'push'], [1.66, 'hapjang']],
    bell1: [[0.30, 'grab'], [1.05, 'push'], [1.48, 'hapjang']],
    coin: [[0.30, 'item'], [1.14, 'throw'], [1.80, 'hapjang']],
    tower: [[0.32, 'pickup'], [1.40, 'place'], [2.12, 'hapjang']],
    zodiac: [[0.34, 'hapjang'], [1.42, 'bow'], [2.30, 'rise']],
    healworship: [[0.34, 'hapjang'], [1.62, 'bow'], [2.72, 'rise']],
    wish: [[0.32, 'item'], [1.24, 'release'], [2.02, 'watch']],
    ablution: [[0.34, 'grab'], [1.35, 'pour'], [3.20, 'endpour'], [3.48, 'hapjang']]
  };

  function canAct() { return !act.type; }

  /* v3.14.8 — 앉아있기 / 일어서기 (걷기·합장·큰절 등 다른 동작 중에는 앉지 않는다) */
  function setSitting(on) {
    if (on && act.type) return false;
    sit.on = !!on;
    return true;
  }

  /* v3.15.0 — 탑돌이 합장 보행 */
  function setTapdol(on) { tapdol.on = !!on; return tapdol.on; }

  /* 앉은 자세 — 큰절의 무릎 꿇은 다리(seiza)로 방석·벤치·바닥에 단정히 앉아
     상체를 곧게 세우고 두 손을 무릎 위에 올린다. 잔잔한 호흡(br)과 머리의 작은 움직임(sway),
     걷기·서기 자세와는 sit.amt 로 부드럽게 이어진다(앉기 약 0.4초 · 일어서기 약 0.3초). */
  function applySitPose(a, time) {
    const br = Math.sin(time * 1.55);
    const sway = Math.sin(time * 0.42);
    legL.rotation.x = lerp(legL.rotation.x, 1.15, a);
    legR.rotation.x = lerp(legR.rotation.x, 1.15, a);
    legL.rotation.z = lerp(legL.rotation.z, 0.28, a);
    legR.rotation.z = lerp(legR.rotation.z, -0.28, a);
    rig.position.y = lerp(rig.position.y, -0.155, a);
    body.position.y = lerp(body.position.y, 0.46 - 0.02 + 0.010 * br, a);
    body.position.z = lerp(body.position.z, -0.06, a);
    body.rotation.x = lerp(body.rotation.x, 0.055 + 0.018 * br, a);
    body.rotation.z = lerp(body.rotation.z, 0, a);
    head.rotation.x = lerp(head.rotation.x, 0.14 + 0.03 * br, a);
    head.rotation.y = lerp(head.rotation.y, 0.085 * sway * (1 - walkAmt), a);
    armL.rotation.x = lerp(armL.rotation.x, -0.70, a);
    armR.rotation.x = lerp(armR.rotation.x, -0.70, a);
    armL.rotation.z = lerp(armL.rotation.z, 0.26, a);
    armR.rotation.z = lerp(armR.rotation.z, -0.26, a);
  }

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

  /* v3.12.0 — 전수 3D 모션(서서/앉아서): 소원 연꽃 · 인연의 쉼터 · 촛불 · 연등 · 범종 · 동전 · 돌탑 · 12지신 · 대불 · 소원등 */
  function playSeek(kind, opts = {}) {
    if (act.type) return false;
    if (!SEEK_ACTION_DUR[kind]) return false;
    resetProps();
    act.type = 'seek'; act.seekKind = kind; act.t = 0; act.dur = SEEK_ACTION_DUR[kind];
    act.stageI = 0; act.stages = SEEK_STAGES[kind] || [];
    act.cb = opts.onStage || null; act.done = opts.onDone || null;
    ringT = 0; ringKind = kind === 'shelter' ? 'peace' : 'soft';
    ringMat.color.setHex(kind === 'shelter' ? 0xffd6e6 : (kind === 'lotus' ? 0xffc4dc : (kind === 'ablution' ? 0xb9f0ff : 0xffe08a)));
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

  /* ══════════ v3.12.0 — 전수 3D 모션 포즈 ══════════
     두 손이 모이는 자리에 소품(carryBox)을 들어 주는 공통 도구 */
  function placeSeekCarry(dy = -0.02, dz = 0.03, dx = 0) {
    const az = Math.abs(armR.rotation.z);
    const ax = armL.rotation.x;
    const hy = 0.475 - 0.415 * Math.cos(az) * Math.cos(ax);
    const hz = -0.415 * Math.cos(az) * Math.sin(ax);
    carryBox.position.set(dx, hy + dy, hz + dz);
  }

  function applySeekPose(kind, t, dur) {
    const K = (x, keys) => track(x, keys);
    let ax = 0.13, az = 0.13, lean = 0, headX = 0, headY = 0, rigY = 0, kneel = 0, bodyZ = 0, bodyDy = 0, bodyRz = 0, armRx = null, armLz = null, armRz = null, legX = 0, legZ = 0.28;
    const tail = [dur, 0.13];
    if (kind === 'lotus') {
      // 소원 연꽃 — 연못가로 몸을 숙여(무릎을 굽혀) 두 손으로 연꽃을 수면에 살포시 내려놓고 합장
      kneel = easeInOut(seg01(t / 0.58)) * easeInOut(seg01((dur - t) / 0.50));
      ax = K(t, [[0, 0.13], [0.38, -1.02], [0.85, -1.08], [1.16, -1.36], [1.52, -1.22], [1.95, -1.26], [2.30, -1.29], [2.96, -1.29], tail]);
      az = K(t, [[0, 0.13], [0.38, 0.52], [0.85, 0.46], [1.16, 0.30], [1.52, 0.34], [1.95, 0.42], [2.30, 0.49], [2.96, 0.49], tail]);
      lean = K(t, [[0, 0], [0.38, 0.30], [0.85, 0.42], [1.16, 0.64], [1.52, 0.74], [1.95, 0.56], [2.30, 0.10], [2.96, 0.09], tail]);
      headX = K(t, [[0, 0], [0.38, 0.18], [0.85, 0.28], [1.16, 0.40], [1.52, 0.46], [1.95, 0.30], [2.30, 0.32], [2.96, 0.30], tail]);
      if (t > 2.36 && t < 3.0) headX += 0.09 * Math.sin((t - 2.36) * 5.0) * seg01((3.0 - t) / 0.5);
      rigY = -0.155 * kneel; bodyZ = -0.06 * kneel; bodyDy = -0.02 * kneel; legX = 1.15 * kneel; bodyRz = 0;
      legZ = 0.28 * kneel;
    } else if (kind === 'shelter') {
      // 인연의 쉼터 — 보리수 아래 벤치에 앉아 고개를 들어 잎을 바라보며 두 손 모아 기도(호흡)
      kneel = easeInOut(seg01(t / 0.62)) * easeInOut(seg01((dur - t) / 0.55));
      const br = Math.sin(t * 1.45);
      const pray = easeInOut(seg01((t - 0.45) / 0.55)) * easeInOut(seg01((dur - t - 0.72) / 0.45));
      ax = lerp(0.13, -1.16, pray) + 0.02 * br * kneel;
      az = lerp(0.13, 0.46, pray);
      lean = lerp(0.06, -0.05, pray) * kneel + 0.015 * br * kneel;
      headX = lerp(0.12, -0.42, pray) + 0.03 * Math.sin(t * 0.9) * pray;
      headY = 0.10 * Math.sin(t * 0.55) * pray;
      rigY = -0.155 * kneel; bodyZ = -0.06 * kneel; bodyDy = -0.02 * kneel + 0.012 * br * kneel; legX = 1.15 * kneel; legZ = 0.28 * kneel;
      bodyRz = 0.012 * Math.sin(t * 0.7) * kneel;
    } else if (kind === 'candle') {
      // 수능 촛불 — 두 손으로 촛불을 받들어 불단에 올리고 합장·목례
      ax = K(t, [[0, 0.13], [0.34, -1.12], [0.95, -1.32], [1.28, -1.38], [1.55, -1.26], [1.92, -1.18], [2.30, -1.29], [2.98, -1.29], tail]);
      az = K(t, [[0, 0.13], [0.34, 0.52], [0.95, 0.44], [1.28, 0.38], [1.55, 0.36], [1.92, 0.44], [2.30, 0.49], [2.98, 0.49], tail]);
      lean = K(t, [[0, 0], [0.34, 0.06], [0.95, 0.04], [1.28, 0.30], [1.55, 0.44], [1.92, 0.34], [2.30, 0.10], [2.98, 0.10], tail]);
      headX = K(t, [[0, 0], [0.34, 0.12], [0.95, 0.04], [1.28, 0.10], [1.55, 0.24], [1.92, 0.20], [2.30, 0.34], [2.98, 0.32], tail]);
      if (t > 2.38 && t < 3.04) headX += 0.08 * Math.sin((t - 2.38) * 5.6) * seg01((3.04 - t) / 0.45);
    } else if (kind === 'lantern') {
      // 소원 연등 — 두 손으로 연등을 높이 받들어 천장에 달고(1.46s hang) 합장으로 소원등 상승(약 2.4초)을 올려다본 뒤 마무리 (v3.16.1 이벤트 모션에 맞춰 3.30→4.70s)
      ax = K(t, [[0, 0.13], [0.36, -1.10], [0.80, -2.35], [1.20, -2.62], [1.48, -2.52], [1.86, -2.25], [2.30, -1.29], [3.95, -1.29], tail]);
      az = K(t, [[0, 0.13], [0.36, 0.52], [0.80, 0.42], [1.20, 0.34], [1.48, 0.32], [1.86, 0.40], [2.30, 0.49], [3.95, 0.49], tail]);
      lean = K(t, [[0, 0], [0.36, 0.04], [0.80, -0.10], [1.20, -0.16], [1.48, -0.12], [1.86, -0.04], [2.30, 0.10], [3.95, 0.10], tail]);
      headX = K(t, [[0, 0], [0.36, 0.04], [0.80, -0.36], [1.20, -0.46], [1.48, -0.42], [1.86, -0.30], [2.30, 0.32], [3.45, 0.24], [3.92, -0.20], [4.25, 0.06], [4.42, 0.06], tail]);
      if (t > 2.4 && t < 3.95) headX += 0.06 * Math.sin((t - 2.4) * 5.0) * seg01((3.95 - t) / 0.4);
    } else if (kind === 'bell3' || kind === 'bell1') {
      // 범종 타종 — 산언덕 큰 범종은 당목 뒤쪽 끝을 두 손으로 잡아 뒤로 당겼다 앞으로 밀어 당목 끝면이 당좌를 정면 타격
      const fast = kind === 'bell1';
      const tPush = fast ? 1.05 : 1.22, tHap = fast ? 1.48 : 1.70, tEnd = fast ? 2.10 : 2.62;
      const axLift = fast ? -1.45 : -2.30, axPush = fast ? -1.72 : -2.04, azHold = fast ? 0.30 : 0.20;
      ax = K(t, [[0, 0.13], [0.40, axLift], [tPush - 0.24, axLift + 0.14], [tPush + 0.08, axPush], [tPush + 0.30, axPush + 0.18], [tHap, -1.29], [tEnd, -1.29], tail]);
      az = K(t, [[0, 0.13], [0.40, azHold], [tPush - 0.24, azHold], [tPush + 0.08, azHold + 0.06], [tHap, 0.49], [tEnd, 0.49], tail]);
      lean = K(t, [[0, 0], [0.40, 0.06], [tPush - 0.24, -0.12], [tPush + 0.08, 0.28], [tPush + 0.30, 0.20], [tHap, 0.10], [tEnd, 0.09], tail]);
      headX = K(t, [[0, 0], [0.40, -0.14], [tPush - 0.24, -0.04], [tPush + 0.08, 0.14], [tPush + 0.30, 0.08], [tHap, 0.32], [tEnd, 0.30], tail]);
    } else if (kind === 'coin') {
      // 행운의 소원 연못 — 동전을 오른손에 쥐고 뒤로 당겼다 가볍게 던지고 합장
      const aL = K(t, [[0, 0.13], [0.32, -0.55], [0.95, -0.50], [1.12, -0.85], [1.40, -0.60], [1.80, -1.29], [2.36, -1.29], tail]);
      const aR = K(t, [[0, 0.13], [0.32, -1.05], [0.78, 0.55], [1.04, 0.72], [1.20, -2.05], [1.40, -1.85], [1.80, -1.29], [2.36, -1.29], tail]);
      const zL = K(t, [[0, 0.13], [0.32, 0.30], [1.40, 0.30], [1.80, 0.49], [2.36, 0.49], tail]);
      const zR = K(t, [[0, 0.13], [0.32, 0.42], [0.78, 0.30], [1.04, 0.24], [1.20, 0.28], [1.40, 0.34], [1.80, 0.49], [2.36, 0.49], tail]);
      lean = K(t, [[0, 0], [0.32, 0.04], [0.80, -0.10], [1.04, -0.14], [1.22, 0.24], [1.45, 0.16], [1.80, 0.10], [2.36, 0.10], tail]);
      headX = K(t, [[0, 0], [0.32, 0.12], [0.80, 0.0], [1.22, 0.10], [1.80, 0.32], [2.36, 0.30], tail]);
      armLz = -zL; armRz = zR; armRx = aR;
      ax = aL; az = 0;
      armL.rotation.x = aL; armR.rotation.x = aR;
      armL.rotation.z = -zL; armR.rotation.z = zR;
      body.position.set(0, 0.46, 0); body.rotation.set(lean, 0, 0);
      head.rotation.set(headX, 0, 0);
      rig.position.y = 0; legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
      const hy = 0.475 - 0.415 * Math.cos(zR) * Math.cos(aR);
      const hz = -0.415 * Math.cos(zR) * Math.sin(aR);
      carryBox.position.set(-0.24, hy + 0.02, hz + 0.03);
      carryCoinW.visible = t >= 0.28 && t < 1.12;
      carryCoinW.rotation.set(t * 2.5, 0, 0.5);
      return;
    } else if (kind === 'tower') {
      // 소원 돌탑 — 몸을 굽혀 돌을 집어 들어 탑 위에 조심히 올리고 합장
      kneel = K(t, [[0, 0], [0.34, 0.78], [0.72, 0.82], [1.10, 0.30], [1.40, 0.16], [1.75, 0.05], [2.3, 0], tail]);
      ax = K(t, [[0, 0.13], [0.34, -0.86], [0.66, -0.92], [1.02, -1.22], [1.40, -1.58], [1.66, -1.44], [2.10, -1.29], [2.82, -1.29], tail]);
      az = K(t, [[0, 0.13], [0.34, 0.34], [0.66, 0.32], [1.02, 0.42], [1.40, 0.34], [1.66, 0.36], [2.10, 0.49], [2.82, 0.49], tail]);
      lean = K(t, [[0, 0], [0.34, 0.80], [0.66, 0.84], [1.02, 0.46], [1.40, 0.30], [1.66, 0.34], [2.10, 0.10], [2.82, 0.10], tail]);
      headX = K(t, [[0, 0], [0.34, 0.30], [0.66, 0.34], [1.02, 0.16], [1.40, 0.14], [1.66, 0.20], [2.10, 0.32], [2.82, 0.30], tail]);
      rigY = -0.155 * kneel; bodyZ = -0.06 * kneel; bodyDy = -0.02 * kneel; legX = 1.15 * kneel; legZ = 0.28 * kneel;
    } else if (kind === 'zodiac' || kind === 'healworship') {
      // 12지신 참배 · 대불 참배 — 두 손 모아 합장하고 깊이 목례(배)
      const tEnd = kind === 'zodiac' ? 2.50 : 2.96;
      const hapj = easeInOut(seg01((t - 0.26) / 0.42)) * easeInOut(seg01((tEnd + 0.10 - t) / 0.42));
      const bow = K(t, [[0.62, 0], [1.32, 1], [kind === 'zodiac' ? 1.84 : 2.28, 1], [2.34, 0], [dur, 0]]);
      ax = lerp(0.13, -1.29, hapj);
      az = lerp(0.13, 0.49, hapj);
      lean = 0.09 * hapj + 0.40 * bow;
      headX = 0.34 * hapj + 0.26 * bow;
    } else if (kind === 'wish') {
      // 소원등 띄우기 — 두 손으로 소원등을 받들어 올리고 하늘로 보내며 합장
      ax = K(t, [[0, 0.13], [0.34, -1.10], [0.96, -1.16], [1.24, -1.95], [1.55, -2.55], [1.86, -2.45], [2.16, -1.29], [2.86, -1.29], tail]);
      az = K(t, [[0, 0.13], [0.34, 0.50], [0.96, 0.48], [1.24, 0.40], [1.55, 0.34], [1.86, 0.36], [2.16, 0.49], [2.86, 0.49], tail]);
      lean = K(t, [[0, 0], [0.34, 0.10], [0.96, 0.14], [1.24, 0.02], [1.55, -0.10], [1.86, -0.08], [2.16, 0.10], [2.86, 0.10], tail]);
      headX = K(t, [[0, 0], [0.34, 0.22], [0.96, 0.24], [1.24, 0.0], [1.55, -0.38], [1.86, -0.36], [2.16, 0.32], [2.86, 0.30], tail]);
    } else if (kind === 'ablution') {
      // v3.14.0 관불의식 — 수반 테두리의 국자를 들어 아기 부처님께 감로수를 붓고 합장·목례
      ax = K(t, [[0, 0.13], [0.34, -1.16], [0.86, -1.58], [1.35, -2.32], [3.20, -2.32], [3.46, -1.29], [4.02, -1.29], tail]);
      az = K(t, [[0, 0.13], [0.34, 0.30], [0.86, 0.34], [1.35, 0.30], [3.20, 0.30], [3.46, 0.49], [4.02, 0.49], tail]);
      lean = K(t, [[0, 0], [0.34, 0.15], [0.86, 0.10], [1.35, 0.13], [2.10, 0.17], [3.20, 0.13], [3.48, 0.10], [3.74, 0.32], [4.02, 0.12], tail]);
      headX = K(t, [[0, 0], [0.34, 0.16], [0.86, 0.30], [1.35, 0.37], [2.10, 0.34], [3.20, 0.35], [3.48, 0.34], [3.74, 0.46], [4.02, 0.30], tail]);
      if (t > 1.45 && t < 3.16) {
        headX += 0.04 * Math.sin((t - 1.45) * 3.1);
        ax += 0.025 * Math.sin((t - 1.45) * 2.4);
      }
    }
    armL.rotation.x = ax; armR.rotation.x = ax;
    armL.rotation.z = -az; armR.rotation.z = az;
    body.position.set(0, 0.46 + bodyDy, bodyZ);
    body.rotation.set(lean, 0, bodyRz);
    head.rotation.set(headX, headY, 0);
    rig.position.y = rigY;
    legL.rotation.set(legX, 0, legZ); legR.rotation.set(legX, 0, -legZ);
    // 소품이 두 손에 쥐어지는 위치 + 표시 구간
    placeSeekCarry(-0.02, 0.04);
    if (kind === 'ablution') placeSeekCarry(-0.02, 0.05, -0.10);
    if (kind === 'lotus') { carryLotus.visible = t >= 0.30 && t < 1.40; carryLotus.rotation.set(-0.22, 0.4 * Math.sin(t * 1.1), 0); }
    else if (kind === 'candle') { carryCandleW.visible = t >= 0.32 && t < 1.55; carryCandleW.rotation.set(-lean * 0.8, 0, 0); }
    else if (kind === 'lantern') { carryLanternW.visible = t >= 0.34 && t < 1.50; carryLanternW.rotation.set(0, 0.5 * Math.sin(t * 1.2), 0); }
    else if (kind === 'tower') { carryStoneW.visible = t >= 0.30 && t < 1.42; carryStoneW.rotation.set(t * 0.8, t * 1.1, 0); }
    else if (kind === 'wish') { carrySkyLanternW.visible = t >= 0.30 && t < 1.30; carrySkyLanternW.rotation.set(0, 0.3 * Math.sin(t * 1.3), 0); }
    else if (kind === 'ablution') {
      carryLadle.visible = t >= 0.34 && t < 3.36;
      let tip = K(t, [[0.34, -0.06], [0.90, -0.10], [1.12, -0.16], [1.42, -0.82], [2.95, -0.82], [3.20, -0.70], [3.34, -0.10]]);
      if (t > 1.42 && t < 3.02) tip = -0.82 + 0.10 * Math.sin((t - 1.42) * 7.2);
      carryLadle.rotation.set(tip, 0, 0.06 * Math.sin(t * 2.1));
    }
  }

  function update(dt, time, speed) {
    elapsedTime = time;
    const out = { step: null, done: null };

    // v3.14.8 — 앉아있기 자세 보간 (앉기 · 일어서기)
    sit.amt += ((sit.on ? 1 : 0) - sit.amt) * Math.min(1, dt * (sit.on ? 7.5 : 11));
    if (sit.amt < 0.001) sit.amt = 0;
    if (sit.amt > 0.999) sit.amt = 1;
    // v3.15.0 — 탑돌이 합장 보간
    tapdol.amt += ((tapdol.on ? 1 : 0) - tapdol.amt) * Math.min(1, dt * 6.5);
    if (tapdol.amt < 0.001) tapdol.amt = 0;
    if (tapdol.amt > 0.999) tapdol.amt = 1;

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

    // v3.15.0 — 탑돌이: 걷는 동안 두 손을 가슴에 모아 합장 (다른 동작이 없을 때만)
    if (tapdol.amt > 0.001 && !act.type && !sit.amt) {
      const f = tapdol.amt;
      armL.rotation.x = lerp(armL.rotation.x, -1.29, f);
      armR.rotation.x = lerp(armR.rotation.x, -1.29, f);
      armL.rotation.z = lerp(armL.rotation.z, -0.49, f);
      armR.rotation.z = lerp(armR.rotation.z, 0.49, f);
      head.rotation.x = lerp(head.rotation.x, 0.30, f);
      body.rotation.x = lerp(body.rotation.x, 0.07, f);
    }

    if (act.type) {
      // 다른 동작(합장·큰절·연출)이 시작되면 앉아있기 상태는 정리한다
      if (sit.on || sit.amt) { sit.on = false; sit.amt = 0; }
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
      } else if (act.type === 'rest' || act.type === 'offer' || act.type === 'donate' || act.type === 'seek') {
        if (act.type === 'rest') {
          applyRestPose(act.restKind, act.t, act.dur);
          if (act.restKind === 'rest' && ringKind === 'peace' && ringT >= 1.35) ringT = 0;   // 쉼 — 평온 파동 반복
        } else if (act.type === 'donate') {
          applyDonatePose(act.t, act.dur);
        } else if (act.type === 'seek') {
          applySeekPose(act.seekKind, act.t, act.dur);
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

    // v3.14.8 — 앉아있기 자세 (다른 동작이 없을 때 걷기/서기 자세 위에 부드럽게 덧입힌다)
    if (!act.type && sit.amt > 0) applySitPose(sit.amt, time);

    // 이펙트 링
    if (ringT < 1.8) {
      ring.visible = true;
      ringT += dt;
      const p = ringT / (ringKind === 'bow' ? 1.6 : (ringKind === 'peace' ? 1.35 : 1.0));
      const pr = clamp01(p);
      ring.scale.setScalar(0.6 + pr * 1.4);
      ringMat.opacity = Math.max(0, 1 - pr) * 0.7;
    } else {
      if (ring.visible) ring.visible = false;
      ringMat.opacity = 0;
    }

    return out;
  }

  function restState() {
    return {
      action: act.type, kind: act.type === 'rest' ? act.restKind : (act.type === 'offer' ? act.offerKind : (act.type === 'donate' ? 'donate' : (act.type === 'seek' ? act.seekKind : null))),
      sitting: sit.on, sitAmt: Number(sit.amt.toFixed(3)), tapdol: tapdol.on, tapAmt: Number(tapdol.amt.toFixed(3)),
      t: Number(act.t.toFixed(2)), dur: act.dur,
      cup: handCup.visible, spoon: handSpoon.visible,
      incense: carryIncense.visible, flower: carryFlower.visible, tea: carryTea.visible,
      envelope: carryDonate.visible,
      lotus: carryLotus.visible, candle: carryCandleW.visible, lantern: carryLanternW.visible, coin: carryCoinW.visible, stone: carryStoneW.visible, skylantern: carrySkyLanternW.visible, ladle: carryLadle.visible,
      armR: Number(armR.rotation.x.toFixed(2)), armL: Number(armL.rotation.x.toFixed(2)), armRz: Number(armR.rotation.z.toFixed(2)), head: Number(head.rotation.x.toFixed(2)), legL: Number(legL.rotation.x.toFixed(2)), rigY: Number(rig.position.y.toFixed(3)), ring: Number(ringMat.opacity.toFixed(2))
    };
  }

  /* v3.14.0 — 관불의식 국자 끝(감로수가 흐르는 자리)의 월드 좌표 — 물줄기 시작점 */
  const ladleTipV = new THREE.Vector3();
  function ladleTip() {
    if (!carryLadle.visible) return null;
    try {
      carryLadle.updateWorldMatrix(true, false);
      ladleTipV.set(0, 0.05, 0.24);
      carryLadle.localToWorld(ladleTipV);
      return { x: +ladleTipV.x.toFixed(3), y: +ladleTipV.y.toFixed(3), z: +ladleTipV.z.toFixed(3) };
    } catch (e) { return null; }
  }

  return {
    group: root,
    ring,
    figure: fig,
    dispose: fig.dispose,
    update, playHapjang, playBow, playRest, playOffer, playVow, playDonate, playSeek, cancel, canAct, restState, ladleTip,
    setSitting, setTapdol,
    get busy() { return !!act.type; },
    get action() { return act.type; },
    get sitting() { return sit.on; },
    get sitAmt() { return Number(sit.amt.toFixed(3)); },
    get progress() { return act.type === 'bow' ? act.t / act.dur : 0; }
  };
}

/**
 * 도반(참배객) — 가벼운 SD 캐릭터. 자세는 게임 루프가 직접 제어한다.
 */
export function createDevotee(THREE, opts = {}) {
  const fig = createFigure(THREE, { gender: opts.gender || 'male', detail: 'low', avatar: opts.avatar });
  const { rig, armL, armR, legL, legR, body, head } = fig;

  /** @param {object} p {kneel, fold, hapj, extend, sit, walkPhase, walkAmt, time} */
  function pose(p) {
    const kneel = p.kneel || 0;
    const fold = p.fold || 0;
    const hapj = p.hapj || 0;
    const extend = p.extend || 0;
    const sitAmt = p.sit || 0;
    const sw = Math.sin(p.walkPhase || 0) * 0.66 * (p.walkAmt || 0);
    legL.rotation.set(sw + 1.15 * kneel, 0, 0.28 * kneel);
    legR.rotation.set(-sw + 1.15 * kneel, 0, -0.28 * kneel);
    // 큰절 자세 높이 보정 — 무릎·몸통·머리·손이 방석 윗면(root y=0) 아래로 파묻히지 않게
    rig.position.y = -0.155 * kneel + Math.abs(Math.sin(p.walkPhase || 0)) * 0.04 * (p.walkAmt || 0);
    let armX = lerp(lerp(0.13, -1.28, hapj), -0.62, extend);
    let armZ = lerp(lerp(0.13, -0.5, hapj), -0.30, extend);
    let headX = 0.3 * hapj + 0.18 * fold + 0.06 * kneel + Math.sin((p.time || 0) * 1.1) * 0.02;
    let bodyX = 1.50 * fold + 0.05 * kneel + 0.04 * (p.walkAmt || 0);
    let bodyY = 0.46 - 0.02 * kneel + 0.035 * fold;
    if (sitAmt > 0) {
      // v3.14.8 — 다른 참배객이 앉아있는 모습: 두 손을 무릎 위에 올리고 곧게 앉아 잔잔히 호흡
      const br = Math.sin((p.time || 0) * 1.55);
      armX = lerp(armX, -0.70, sitAmt);
      armZ = lerp(armZ, 0.26, sitAmt);
      headX = lerp(headX, 0.14 + 0.03 * br, sitAmt);
      bodyX = lerp(bodyX, 0.055 + 0.018 * br, sitAmt);
      bodyY = lerp(bodyY, 0.46 - 0.02 + 0.010 * br, sitAmt);
    }
    body.position.set(0, bodyY, -0.06 * kneel - 0.44 * fold);
    body.rotation.set(bodyX, 0, 0);
    head.rotation.set(headX, 0, 0);
    armL.rotation.set(armX - sw * 0.8, 0, armZ);
    armR.rotation.set(armX + sw * 0.8, 0, -armZ);
  }

  return { group: fig.group, pose, figure: fig, dispose: fig.dispose };
}
