/* ============================================================
   온라인 사찰 — 3D 게임 월드 (Three.js)
   푸른 산사 · 기와 법당 · 금동불상 · 소원 연등 · 기원 촛불 · 범종
   ============================================================ */

import { LANTERN_TYPES, TYPE_ORDER, QUOTES } from './data.js';

/* ── 이동 가능 영역 / 충돌 상수 ── */
export const MAP = {
  court: { minX: -11.2, maxX: 11.2, minZ: -4.7, maxZ: 12.6 },
  path: { half: 2.35, minZ: 12.6, maxZ: 25.4 },
  hall: { floorY: 0.9, minX: -6.5, maxX: 6.5, frontZ: -4.7, minZ: -13.3 },
  steps: { half: 2.55, zTop: -4.7, zBottom: -3.35 },
  pond: { x: 8.2, z: 5.6, rx: 3.2, rz: 2.35 },
  bellBox: { minX: -10.7, maxX: -6.6, minZ: 2.3, maxZ: 6.5 },
  bellPos: { x: -8.65, z: 4.4 },
  stoneLanterns: [[4.9, -1.7], [-4.9, -1.7]],
  columns: [[2.9, -5.1], [-2.9, -5.1]],
  donation: { x: 2.75, z: -12.35 },
  spawn: { x: 0, z: 5.4 }
};

/* 방석 배치 — 좌우 3열 × 6행 (가운데 불단 통로 확보) */
export const CUSHION_GRID = {
  rows: 6,
  cols: 3,
  rowStartZ: -6.4,
  rowGap: 1.05,
  colX: [2.35, 3.45, 4.55],   // 오른쪽 3열(왼쪽은 부호 반전)
  y: 0.9
};

export function groundHeightAt(x, z) {
  if (z < MAP.hall.frontZ && Math.abs(x) <= MAP.hall.maxX) return MAP.hall.floorY;
  if (Math.abs(x) <= MAP.steps.half && z >= MAP.steps.zTop && z <= MAP.steps.zBottom) {
    const t = (MAP.steps.zBottom - z) / (MAP.steps.zBottom - MAP.steps.zTop);
    return MAP.hall.floorY * Math.max(0, Math.min(1, t));
  }
  return 0;
}

export function canStand(x, z) {
  const H = MAP.hall, C = MAP.court, S = MAP.steps, P = MAP.path;
  // 법당 안
  if (z < H.frontZ) {
    if (z < H.minZ || Math.abs(x) > H.maxX) return false;
    for (const [cx, cz] of MAP.columns) {
      if ((x - cx) * (x - cx) + (z - cz) * (z - cz) < 0.55 * 0.55) return false;
    }
    const dn = MAP.donation;
    if (dn && (x - dn.x) * (x - dn.x) + (z - dn.z) * (z - dn.z) < 0.62 * 0.62) return false;
    return true;
  }
  // 계단
  if (Math.abs(x) <= S.half && z <= S.zBottom + 0.02 && z >= H.frontZ) return true;
  // 마당
  if (x >= C.minX && x <= C.maxX && z >= C.minZ && z <= C.maxZ) {
    const pd = ((x - MAP.pond.x) / MAP.pond.rx) ** 2 + ((z - MAP.pond.z) / MAP.pond.rz) ** 2;
    if (pd < 1) return false;
    const b = MAP.bellBox;
    if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return false;
    for (const [sx, sz] of MAP.stoneLanterns) {
      if ((x - sx) ** 2 + (z - sz) ** 2 < 0.56 * 0.56) return false;
    }
    return true;
  }
  // 산책로
  if (Math.abs(x) <= P.half && z > C.maxZ && z <= P.maxZ) return true;
  return false;
}

/* ──────────────────────────────────────────────── */

export function createWorld(THREE, renderer) {
  const root = new THREE.Group();
  const hitMeshes = [];
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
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

  const texName = (name) => canvasTex(256, 92, (g, w, h) => {
    const r = 18;
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, r);
    g.fillStyle = '#fff8e6'; g.fill();
    g.lineWidth = 6; g.strokeStyle = '#d9a441'; g.stroke();
    g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 10);
    g.lineWidth = 2; g.strokeStyle = 'rgba(180,120,40,0.55)'; g.stroke();
    const s = String(name || '').trim().slice(0, 10) || '소원';
    let size = 46;
    g.font = `700 ${size}px "TempleSerif", "Noto Serif KR", serif`;
    while (g.measureText(s).width > w - 44 && size > 22) { size -= 3; g.font = `700 ${size}px "TempleSerif", "Noto Serif KR", serif`; }
    g.fillStyle = '#5a3a14';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, w / 2, h / 2 + 2);
  });

  const texPlaque = (name) => canvasTex(256, 84, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#ffe8a4'); gr.addColorStop(0.5, '#f3c766'); gr.addColorStop(1, '#d29a3a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.lineWidth = 5; g.strokeStyle = '#8a5a1b'; g.strokeRect(3, 3, w - 6, h - 6);
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(110,70,20,0.6)'; g.strokeRect(10, 10, w - 20, h - 20);
    const s = String(name || '').trim().slice(0, 8) || '기원';
    let size = 40;
    g.font = `700 ${size}px "TempleSerif", "Noto Serif KR", serif`;
    while (g.measureText(s).width > w - 40 && size > 20) { size -= 3; g.font = `700 ${size}px "TempleSerif", "Noto Serif KR", serif`; }
    g.fillStyle = '#3e2408';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, w / 2, h / 2 + 2);
  });

  /* ══════════ 하늘 · 환경 ══════════ */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x3f9de0) },
      mid: { value: new THREE.Color(0xa9dcf4) },
      bot: { value: new THREE.Color(0xeaf7ee) }
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
      void main(){
        float h = normalize(vPos).y;
        vec3 c = mix(bot, mid, smoothstep(-0.06, 0.20, h));
        c = mix(c, top, smoothstep(0.14, 0.78, h));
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
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x3f6b3c, 0.85);
  root.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.75);
  sun.position.set(22, 34, 20);
  sun.target.position.set(0, 0, -3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -20; sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -20;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  root.add(sun, sun.target);

  const hallLight = new THREE.PointLight(0xffc673, 26, 24, 1.5);
  hallLight.position.set(0, 5.6, -15.2);
  root.add(hallLight);
  const lanternLight = new THREE.PointLight(0xffd9a6, 10, 16, 1.7);
  lanternLight.position.set(0, 6.3, -8.4);
  root.add(lanternLight);
  const candleLight = new THREE.PointLight(0xffa64d, 2.4, 8, 1.7);
  candleLight.position.set(0, 2.6, -13.2);
  root.add(candleLight);
  const baseCandleLight = 2.4;

  /* 금빛 스포트라이트 3개 — 금동불좌상에 입체적인 금속 광택 */
  const buddhaSpots = [];
  [
    [-3.4, 7.0, -10.6, 130, 0xffd28a],
    [0, 7.2, -9.4, 150, 0xffe3b0],
    [3.4, 7.0, -10.6, 130, 0xffd28a]
  ].forEach(([x, y, z, power, color]) => {
    const sp = new THREE.SpotLight(color, power, 30, 0.5, 0.62, 1.35);
    sp.position.set(x, y, z);
    sp.target.position.set(0, 4.1, -15.9);
    sp.userData.base = power;
    root.add(sp, sp.target);
    buddhaSpots.push(sp);
  });
  // 후광 뒤 은은한 역광
  const backGlowLight = new THREE.PointLight(0xffbe62, 16, 12, 1.8);
  backGlowLight.position.set(0, 4.2, -17.2);
  root.add(backGlowLight);

  // 해 무렵 빛망울
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xfff3c8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunGlow.position.set(95, 105, 80);
  sunGlow.scale.set(46, 46, 1);
  root.add(sunGlow);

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

  /* ══════════ 땅 · 마당 · 연못 ══════════ */
  const grass = new THREE.Mesh(new THREE.CircleGeometry(95, 56), M.grass);
  texGrass.wrapS = texGrass.wrapT = THREE.RepeatWrapping;
  texGrass.repeat.set(26, 26);
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.03;
  grass.receiveShadow = true;
  root.add(grass);

  // 마당 돌바닥
  texStone.wrapS = texStone.wrapT = THREE.RepeatWrapping;
  texStone.repeat.set(8, 6);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(23.4, 17.8), M.stone);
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

  // 마당 테두리
  const borderMat = M.stoneDark;
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 17.9), borderMat); b1.position.set(11.7, 0.04, 4.05); root.add(b1);
  const b2 = b1.clone(); b2.position.x = -11.7; root.add(b2);
  const b3 = new THREE.Mesh(new THREE.BoxGeometry(23.4, 0.09, 0.4), borderMat); b3.position.set(0, 0.04, 12.95); root.add(b3);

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
    cz: -11.4, w: 14.4, d: 13.2, floorY: 0.9,
    frontZ: -4.8, backZ: -17.95, ceilY: 7.45, eaveY: 7.15, apexY: 11.0
  };
  const hall = new THREE.Group();
  root.add(hall);
  const HALL_Z = HALL.cz;

  // 기단 (돌 바닥)
  const platform = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.86, 13.6), new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95 }));
  platform.material.map.wrapS = platform.material.map.wrapT = THREE.RepeatWrapping;
  platform.material.map.repeat.set(6, 4.6);
  platform.material.map.needsUpdate = true;
  platform.position.set(0, 0.43, -11.3);
  platform.receiveShadow = true; platform.castShadow = true;
  hall.add(platform);

  // 마루
  texWood.wrapS = texWood.wrapT = THREE.RepeatWrapping;
  texWood.repeat.set(6, 5.2);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(HALL.w, 0.07, HALL.d), M.woodFloor);
  floor.position.set(0, 0.868, HALL.cz);
  floor.receiveShadow = true;
  hall.add(floor);

  // 계단 (3단)
  const stepMat = new THREE.MeshStandardMaterial({ map: texStone.clone(), roughness: 0.95, color: 0xd8d2c2 });
  stepMat.map.wrapS = stepMat.map.wrapT = THREE.RepeatWrapping;
  stepMat.map.repeat.set(2, 0.4);
  stepMat.map.needsUpdate = true;
  [[0.675, -4.49, 0.42], [0.45, -4.07, 0.42], [0.225, -3.65, 0.42]].forEach(([h, z, d]) => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(5.4, h, d), stepMat);
    st.position.set(0, h / 2, z);
    st.castShadow = true; st.receiveShadow = true;
    hall.add(st);
  });
  // 계단 양옆 돌난간
  [-1, 1].forEach((sx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.6, 0.3), M.stonePlain);
    rail.position.set(sx * 5.0, 1.2, -4.82);
    rail.castShadow = true;
    hall.add(rail);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.13, 0.44), M.stoneDark);
    cap.position.set(sx * 5.0, 1.56, -4.82);
    hall.add(cap);
  });

  // 기둥
  function makeColumn(x, z, topY = 6.9) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.41, 0.24, 14), M.stonePlain);
    base.position.y = 0.9 + 0.12; base.castShadow = true; base.receiveShadow = true;
    g.add(base);
    const shaftH = topY - (0.9 + 0.24);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.275, shaftH, 16), M.woodRed);
    shaft.position.y = 0.9 + 0.24 + shaftH / 2; shaft.castShadow = true;
    g.add(shaft);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.295, 0.24, 16), new THREE.MeshStandardMaterial({ color: 0x1f6a52, roughness: 0.7 }));
    band.position.y = topY - 0.18; g.add(band);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.035, 6, 16), M.gold);
    ring.rotation.x = Math.PI / 2; ring.position.y = topY - 0.44; g.add(ring);
    g.position.set(x, 0, z);
    hall.add(g);
  }
  [-6.9, -2.9, 2.9, 6.9].forEach((x) => makeColumn(x, -5.1));
  [-6.9, 6.9].forEach((x) => { makeColumn(x, -11.3); makeColumn(x, -17.4); });
  [-2.9, 2.9].forEach((x) => makeColumn(x, -17.4));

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
  beam(14.2, 0.52, 0.44, 0, 7.12, -5.1, 11);
  beam(14.2, 0.52, 0.44, 0, 7.12, -17.4, 11);
  beam(0.38, 0.5, 12.6, -6.92, 7.12, -11.3, 9);
  beam(0.38, 0.5, 12.6, 6.92, 7.12, -11.3, 9);
  beam(0.34, 0.42, 12.4, -2.9, 7.12, -11.3, 9);
  beam(0.34, 0.42, 12.4, 2.9, 7.12, -11.3, 9);
  beam(13.6, 0.32, 0.34, 0, 6.66, -5.1, 11);

  // 천장
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x7a5634, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x241407, emissiveIntensity: 0.35 });
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(13.9, 0.12, 12.8), ceilMat);
  ceiling.position.set(0, HALL.ceilY, HALL.cz);
  hall.add(ceiling);
  // 천장 단청 들보
  const ceilBeamMat = M.dancheong.clone();
  ceilBeamMat.map = texDancheong.clone();
  ceilBeamMat.map.wrapS = ceilBeamMat.map.wrapT = THREE.RepeatWrapping;
  ceilBeamMat.map.repeat.set(15, 1);
  ceilBeamMat.map.needsUpdate = true;
  ceilBeamMat.emissive = new THREE.Color(0x0c2a20);
  ceilBeamMat.emissiveIntensity = 0.5;
  for (const z of [-6.4, -8.0, -9.6, -11.2, -12.8, -14.4, -16.0, -17.4]) {
    const cb = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.22, 0.22), ceilBeamMat);
    cb.position.set(0, 7.28, z);
    hall.add(cb);
  }

  // 벽체 (뒤 · 좌 · 우)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14.6, 6.5, 0.3), M.plaster);
  backWall.position.set(0, 4.15, HALL.backZ);
  backWall.receiveShadow = true; backWall.castShadow = true;
  hall.add(backWall);
  [-1, 1].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 13.2), M.plaster);
    sw.position.set(sx * 7.15, 4.15, HALL.cz);
    sw.receiveShadow = true; sw.castShadow = true;
    hall.add(sw);
    const wp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, 13.2), M.woodDark);
    wp.position.set(sx * 7.13, 1.42, HALL.cz);
    hall.add(wp);
  });
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.95, 0.34), M.woodDark);
  backPanel.position.set(0, 1.42, HALL.backZ + 0.02);
  hall.add(backPanel);
  // 벽면 기둥선 · 가로 단청 띠 — 빈 벽이 허전하지 않게
  {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x8a3524, roughness: 0.72 });
    const bandMat = M.dancheong.clone();
    bandMat.map = texDancheong.clone();
    bandMat.map.wrapS = bandMat.map.wrapT = THREE.RepeatWrapping;
    bandMat.map.repeat.set(10, 1);
    bandMat.map.needsUpdate = true;
    for (const sx of [-1, 1]) {
      for (let z = -16.6; z <= -5.6; z += 2.2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.6, 0.34), postMat);
        post.position.set(sx * 7.0, 3.1, z);
        hall.add(post);
      }
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 12.6), bandMat);
      band.position.set(sx * 6.98, 5.6, HALL.cz);
      hall.add(band);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 12.6), M.woodDark);
      rail.position.set(sx * 6.97, 4.3, HALL.cz);
      hall.add(rail);
    }
    const bandB = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.42, 0.1), bandMat);
    bandB.position.set(0, 5.6, HALL.backZ + 0.2);
    hall.add(bandB);
  }

  // 앞쪽 좌우 창호
  [-1, 1].forEach((sx) => {
    const lattice = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 2.2), new THREE.MeshStandardMaterial({ color: 0xa33627, roughness: 0.75 }));
    lattice.position.set(sx * 6.05, 2.6, -5.25);
    hall.add(lattice);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.1), new THREE.MeshStandardMaterial({ color: 0xf3e6c4, roughness: 0.9, emissive: 0x33270f, emissiveIntensity: 0.25, side: THREE.DoubleSide }));
    paper.position.set(sx * 5.95, 2.6, -5.25);
    paper.rotation.y = sx * Math.PI / 2;
    hall.add(paper);
  });

  /* ── 후불탱화 (금빛 불화 · 대응전 뒷벽) ── */
  let taenghwaMesh = null;
  let taenghwaTex = null;
  {
    const size = { w: 11.6, h: 6.53 };
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x8d5a1c, metalness: 0.55, roughness: 0.55, emissive: 0x2a1705, emissiveIntensity: 0.3 });
    // 탱화 바탕(액자) — 이미지 로드 전에도 어둡지 않게
    const backing = new THREE.Mesh(new THREE.PlaneGeometry(size.w, size.h), new THREE.MeshStandardMaterial({ color: 0x7a4a18, roughness: 0.85, emissive: 0x2c1a06, emissiveIntensity: 0.4 }));
    backing.position.set(0, 4.15, HALL.backZ + 0.17);
    hall.add(backing);

    const frameT = new THREE.Mesh(new THREE.BoxGeometry(size.w + 0.34, 0.18, 0.1), frameMat);
    frameT.position.set(0, 4.15 + size.h / 2 + 0.09, HALL.backZ + 0.2); hall.add(frameT);
    const frameB = frameT.clone(); frameB.position.y = 4.15 - size.h / 2 - 0.09; hall.add(frameB);
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.18, size.h + 0.36, 0.1), frameMat);
    frameL.position.set(-size.w / 2 - 0.09, 4.15, HALL.backZ + 0.2); hall.add(frameL);
    const frameR2 = frameL.clone(); frameR2.position.x = size.w / 2 + 0.09; hall.add(frameR2);

    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.02, emissive: 0x2a1c0c, emissiveIntensity: 0.26 });
    taenghwaMesh = new THREE.Mesh(new THREE.PlaneGeometry(size.w, size.h), mat);
    taenghwaMesh.position.set(0, 4.15, HALL.backZ + 0.21);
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
        const x = u * (6.1 + 3.6 * Math.pow(v, 0.9));
        const z = HALL_Z + sign * (v * 7.4 + ax * ax * 0.5 * v * v);
        let y = HALL.apexY - (HALL.apexY - HALL.eaveY) * Math.pow(v, 0.82);
        y += 0.9 * Math.pow(ax, 2.4) * Math.pow(v, 2);
        pos.push(x, y, z);
        uvs.push((u * 0.5 + 0.5) * 3.6, v * 5.6);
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
      const x = u * 9.7;
      const z = HALL_Z + sign * (7.4 + ax * ax * 0.5);
      const y = HALL.eaveY + 0.9 * Math.pow(ax, 2.4);
      pos.push(x, y + 0.02, z, x, y - 0.22, z);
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
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.56, 0.64), M.roofRidge);
  ridge.position.set(0, HALL.apexY - 0.1, HALL_Z); hall.add(ridge);
  const ridgeTop = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.17, 0.32), new THREE.MeshStandardMaterial({ color: 0x4c565c, roughness: 0.8 }));
  ridgeTop.position.set(0, HALL.apexY + 0.2, HALL_Z); hall.add(ridgeTop);
  [-1, 1].forEach((sx) => {
    const orn = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.9, 6), M.roofRidge);
    orn.position.set(sx * 6.3, HALL.apexY + 0.36, HALL_Z);
    orn.rotation.z = -sx * 0.3;
    hall.add(orn);
    const orn2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.66), M.roofRidge);
    orn2.position.set(sx * 6.25, HALL.apexY + 0.12, HALL_Z); hall.add(orn2);
  });
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), M.gold);
  finial.position.set(0, HALL.apexY + 0.44, HALL_Z); hall.add(finial);
  const finialStem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.17, 0.36, 10), M.goldDark);
  finialStem.position.set(0, HALL.apexY + 0.25, HALL_Z); hall.add(finialStem);

  // 처마 서까래 (인스턴스) + 흰 끝
  {
    const n = 31;
    const rGeo = new THREE.CylinderGeometry(0.062, 0.062, 2.25, 6);
    const tipGeo = new THREE.CylinderGeometry(0.074, 0.074, 0.14, 8);
    const rafMat = new THREE.MeshStandardMaterial({ color: 0x2a6b58, roughness: 0.8 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xf1e7cf, roughness: 0.8 });
    const inst = new THREE.InstancedMesh(rGeo, rafMat, n);
    const tips = new THREE.InstancedMesh(tipGeo, tipMat, n);
    const dir = new THREE.Vector3(0, -Math.sin(0.42), Math.cos(0.42));
    for (let i = 0; i < n; i++) {
      const x = -7.0 + i * 0.4667;
      const cy = 7.24, cz = -4.35;
      dummy.position.set(x, cy, cz);
      dummy.rotation.set(1.99, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x + dir.x * 1.08, cy + dir.y * 1.08, cz + dir.z * 1.08);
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
  soffitMat.map.repeat.set(14, 1);
  soffitMat.map.needsUpdate = true;
  soffitMat.emissive = new THREE.Color(0x0d3327);
  soffitMat.emissiveIntensity = 0.55;
  soffitMat.color = new THREE.Color(0x9a9a9a);
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.09, 2.1), soffitMat);
  soffit.position.set(0, 7.14, -4.28);
  hall.add(soffit);

  // 대웅전 현판 (앞 들보 아래)
  {
    const pm = new THREE.MeshStandardMaterial({ map: texPlaque('대웅전'), roughness: 0.45, metalness: 0.4, emissive: 0x2a1a04, emissiveIntensity: 0.35 });
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.12, 0.14), pm);
    plaque.position.set(0, 6.32, -5.04);
    plaque.castShadow = true;
    hall.add(plaque);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.62, 1.3, 0.1), M.woodRedDark);
    frame.position.set(0, 6.32, -5.12);
    hall.add(frame);
    // 매단 줄
    [-1, 1].forEach((sx) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), M.woodDark);
      rope.position.set(sx * 1.3, 6.9, -5.06);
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

  // 불단 받침
  const altarBase = put(altar, new THREE.BoxGeometry(8.8, 0.66, 3.2), M.woodDark, 0, 1.23, -15.5);
  const altarFace = put(altar, new THREE.BoxGeometry(8.5, 0.44, 0.05), M.dancheong, 0, 1.22, -13.89);
  const altarTrim = put(altar, new THREE.BoxGeometry(8.9, 0.08, 3.28), M.gold, 0, 1.58, -15.5);
  // 불단 계단 (앞쪽 2단)
  put(altar, new THREE.BoxGeometry(7.2, 0.26, 0.7), M.woodRedDark, 0, 0.9 + 0.13, -13.55);
  put(altar, new THREE.BoxGeometry(6.4, 0.24, 0.6), M.woodRedDark, 0, 0.9 + 0.38, -13.85);

  const lotusGold = new THREE.MeshStandardMaterial({ color: 0xe7bb60, metalness: 0.8, roughness: 0.34, emissive: 0x4a2f08, emissiveIntensity: 0.28 });
  const lotusPetal = new THREE.MeshStandardMaterial({ color: 0xf3cd79, metalness: 0.78, roughness: 0.32, emissive: 0x53340a, emissiveIntensity: 0.3 });

  // 1단 — 아래 받침
  const dais1 = put(altar, new THREE.CylinderGeometry(2.05, 2.25, 0.26, 36), lotusGold, 0, 1.75, -15.6);
  // 2단 — 연꽃잎 1열 (24장)
  {
    const n = 24;
    const pg = new THREE.SphereGeometry(0.4, 10, 8);
    const inst = new THREE.InstancedMesh(pg, lotusPetal, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.92, 1.95, -15.6 + Math.sin(a) * 1.92);
      dummy.rotation.set(-0.16, -a + Math.PI / 2, 0);
      dummy.scale.set(0.95, 0.44, 0.34);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    }
    inst.castShadow = true;
    altar.add(inst);
  }
  const dais2 = put(altar, new THREE.CylinderGeometry(1.78, 2.0, 0.2, 36), lotusGold, 0, 2.1, -15.6);
  // 3단 — 연꽃잎 2열 (20장)
  {
    const n = 20;
    const pg = new THREE.SphereGeometry(0.34, 10, 8);
    const inst = new THREE.InstancedMesh(pg, lotusPetal, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.16;
      dummy.position.set(Math.cos(a) * 1.6, 2.26, -15.6 + Math.sin(a) * 1.6);
      dummy.rotation.set(-0.2, -a + Math.PI / 2, 0);
      dummy.scale.set(0.86, 0.4, 0.3);
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    }
    inst.castShadow = true;
    altar.add(inst);
  }
  const dais3 = put(altar, new THREE.CylinderGeometry(1.42, 1.72, 0.2, 36), lotusGold, 0, 2.4, -15.6);
  const daisTop = put(altar, new THREE.CylinderGeometry(1.34, 1.36, 0.08, 36), new THREE.MeshStandardMaterial({ color: 0xc79a44, metalness: 0.7, roughness: 0.4 }), 0, 2.53, -15.6);

  /* ══════════ 금동불좌상 (좌대 포함 약 5.3m급) ══════════ */
  const buddha = new THREE.Group();
  buddha.position.set(0, 2.57, -15.85);
  altar.add(buddha);
  buddha.rotation.y = 0.02;

  const GOLD = new THREE.MeshStandardMaterial({ color: 0xe6b24b, metalness: 0.94, roughness: 0.24, emissive: 0x3a2405, emissiveIntensity: 0.16, envMapIntensity: 1.25 });
  const GOLD_L = new THREE.MeshStandardMaterial({ color: 0xf7d487, metalness: 0.9, roughness: 0.2, emissive: 0x4c3209, emissiveIntensity: 0.2, envMapIntensity: 1.3 });
  const GOLD_D = new THREE.MeshStandardMaterial({ color: 0xb9833a, metalness: 0.86, roughness: 0.36, emissive: 0x2a1a04, emissiveIntensity: 0.14 });
  const ROBE = new THREE.MeshStandardMaterial({ color: 0xd6a04c, metalness: 0.72, roughness: 0.42, emissive: 0x2a1a05, emissiveIntensity: 0.12 });
  const FACE_DARK = new THREE.MeshStandardMaterial({ color: 0x3d2408, roughness: 0.5, metalness: 0.3 });

  // 결가부좌 — 무릎 · 발
  const lap = put(buddha, new THREE.SphereGeometry(1, 32, 22), ROBE, 0, 0.5, 0.08);
  lap.scale.set(1.34, 0.4, 0.9);
  [-1, 1].forEach((sx) => {
    const knee = put(buddha, new THREE.SphereGeometry(1, 26, 18), ROBE, sx * 1.0, 0.52, 0.16);
    knee.scale.set(0.56, 0.38, 0.52);
    // 법의 자락이 무릎 아래로 흐르는 주름
    const fold1 = put(buddha, new THREE.TorusGeometry(0.42, 0.075, 8, 20, Math.PI), ROBE, sx * 0.86, 0.36, 0.5);
    fold1.rotation.set(-1.28, sx * 0.2, 0);
    const fold2 = put(buddha, new THREE.TorusGeometry(0.5, 0.06, 8, 20, Math.PI), ROBE, sx * 0.95, 0.22, 0.18);
    fold2.rotation.set(-1.34, sx * 0.1, 0);
  });
  // 두 발 (발바닥이 위로)
  [1, -1].forEach((sx) => {
    const foot = put(buddha, new THREE.SphereGeometry(0.3, 18, 12), GOLD_L, sx * 0.3, 0.78, 0.52);
    foot.scale.set(0.9, 0.42, 1.25);
    const toes = put(buddha, new THREE.SphereGeometry(0.09, 10, 8), GOLD_L, sx * 0.3, 0.84, 0.82);
    toes.scale.set(1.6, 0.5, 0.7);
  });

  // 허리 · 가슴
  const waist = put(buddha, new THREE.CylinderGeometry(0.78, 1.02, 0.72, 28), ROBE, 0, 1.0, -0.02);
  const torso = put(buddha, new THREE.SphereGeometry(1, 34, 26), ROBE, 0, 1.62, -0.04);
  torso.scale.set(0.98, 0.86, 0.66);
  const chest = put(buddha, new THREE.SphereGeometry(1, 30, 22), GOLD, 0, 1.86, 0.16);
  chest.scale.set(0.72, 0.5, 0.36);
  // 가슴 위 법의 주름 (대각선)
  for (let i = 0; i < 4; i++) {
    const y = 1.18 + i * 0.19;
    const fr = put(buddha, new THREE.TorusGeometry(0.78 - i * 0.05, 0.045, 6, 24, Math.PI * 1.05), ROBE, 0, y, 0.06);
    fr.rotation.set(Math.PI / 2 - 0.16, 0, Math.PI * 0.45);
    fr.scale.set(1, 0.8, 1);
  }
  // 어깨 · 가사 자락
  const shoulders = put(buddha, new THREE.SphereGeometry(1, 30, 22), ROBE, 0, 2.12, -0.02);
  shoulders.scale.set(1.08, 0.52, 0.68);
  [-1, 1].forEach((sx) => {
    const cloth = put(buddha, new THREE.CapsuleGeometry(0.24, 1.0, 8, 16), ROBE, sx * 0.78, 1.62, 0.1);
    cloth.rotation.set(0.1, 0, sx * 0.22);
  });
  // 오른팔 — 항마촉지인 (무릎을 짚은 손)
  {
    const upper = put(buddha, new THREE.CapsuleGeometry(0.26, 0.66, 8, 18), GOLD, 0.92, 1.78, 0.16);
    upper.rotation.set(0.35, 0, 0.34);
    const fore = put(buddha, new THREE.CapsuleGeometry(0.2, 0.62, 8, 16), GOLD_L, 1.04, 1.16, 0.38);
    fore.rotation.set(-0.16, 0, 0.22);
    const hand = put(buddha, new THREE.SphereGeometry(0.28, 20, 14), GOLD_L, 1.06, 0.84, 0.56);
    hand.scale.set(0.95, 0.55, 1.25);
    const handBack = put(buddha, new THREE.SphereGeometry(0.2, 16, 12), GOLD_L, 1.06, 0.9, 0.4);
    handBack.scale.set(1.1, 0.6, 1.0);
  }
  // 왼팔 — 선정인 (무릎 위 단전에 모은 손)
  {
    const upper = put(buddha, new THREE.CapsuleGeometry(0.26, 0.64, 8, 18), GOLD, -0.92, 1.78, 0.14);
    upper.rotation.set(0.3, 0, -0.34);
    const fore = put(buddha, new THREE.CapsuleGeometry(0.2, 0.6, 8, 16), GOLD_L, -0.68, 1.14, 0.34);
    fore.rotation.set(-0.3, 0, -0.7);
    const hand = put(buddha, new THREE.SphereGeometry(0.28, 20, 14), GOLD_L, -0.2, 0.92, 0.46);
    hand.scale.set(1.15, 0.42, 0.95);
    const bowlHand = put(buddha, new THREE.SphereGeometry(0.2, 16, 12), GOLD_L, -0.2, 1.0, 0.44);
    bowlHand.scale.set(1.0, 0.5, 0.9);
  }

  // 목 · 삼도(三道)
  const neck = put(buddha, new THREE.CylinderGeometry(0.3, 0.4, 0.42, 20), GOLD_L, 0, 2.42, 0.0);
  [2.3, 2.4, 2.5].forEach((y, i) => {
    const line = put(buddha, new THREE.TorusGeometry(0.33 - i * 0.012, 0.017, 6, 26), GOLD_D, 0, y, 0.03);
    line.rotation.x = Math.PI / 2 - 0.06;
    line.scale.set(1, 1, 0.9);
  });

  // 머리
  const HEAD_Y = 2.92;
  const head = put(buddha, new THREE.SphereGeometry(0.62, 36, 28), GOLD_L, 0, HEAD_Y, 0.02);
  head.scale.set(0.94, 1.04, 0.95);
  // 나발 (머리카락 소라 모양) — 인스턴스
  {
    const n = 132;
    const bg = new THREE.SphereGeometry(0.082, 8, 6);
    const inst = new THREE.InstancedMesh(bg, GOLD_D, n);
    let i = 0;
    const rows = 9;
    for (let r = 0; r < rows && i < n; r++) {
      const phi = 0.12 + (r / rows) * 1.34;
      const count = Math.max(6, Math.round(Math.sin(phi) * 22));
      for (let k = 0; k < count && i < n; k++) {
        const theta = (k / count) * Math.PI * 2 + r * 0.4;
        const rr = 0.615;
        dummy.position.set(
          Math.sin(phi) * Math.cos(theta) * rr * 0.94,
          HEAD_Y + Math.cos(phi) * rr * 1.04,
          0.02 + Math.sin(phi) * Math.sin(theta) * rr * 0.95
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    inst.count = i;
    inst.castShadow = true;
    buddha.add(inst);
  }
  // 육계 (정수리의 혹)
  const ushnisha = put(buddha, new THREE.SphereGeometry(0.24, 20, 16), GOLD_L, 0, HEAD_Y + 0.66, -0.01);
  ushnisha.scale.set(1, 1.12, 1);
  put(buddha, new THREE.SphereGeometry(0.09, 12, 10), GOLD, 0, HEAD_Y + 0.87, -0.01);

  // 얼굴 — 반개한 눈 · 자비로운 미소 · 백호 · 긴 귀
  [-1, 1].forEach((sx) => {
    const eye = put(buddha, new THREE.SphereGeometry(0.1, 14, 10), FACE_DARK, sx * 0.24, HEAD_Y + 0.03, 0.607);
    eye.scale.set(1.35, 0.3, 0.28);
    eye.rotation.z = sx * -0.12;
    const brow = put(buddha, new THREE.TorusGeometry(0.13, 0.018, 6, 16, Math.PI), GOLD_D, sx * 0.24, HEAD_Y + 0.13, 0.6);
    brow.rotation.set(0, 0, sx * 0.1);
    brow.rotation.z = Math.PI + sx * 0.12;
  });
  const nose = put(buddha, new THREE.CapsuleGeometry(0.05, 0.16, 6, 10), GOLD_L, 0, HEAD_Y - 0.03, 0.635);
  nose.rotation.x = 0.18;
  const mouth = put(buddha, new THREE.TorusGeometry(0.12, 0.026, 6, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8f4a1c, roughness: 0.55 }), 0, HEAD_Y - 0.28, 0.612);
  mouth.rotation.z = Math.PI;
  const urna = put(buddha, new THREE.SphereGeometry(0.058, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff6cf }), 0, HEAD_Y + 0.26, 0.628);
  [-1, 1].forEach((sx) => {
    const ear = put(buddha, new THREE.CapsuleGeometry(0.075, 0.42, 6, 12), GOLD, sx * 0.6, HEAD_Y - 0.08, 0.02);
    ear.scale.set(0.62, 1, 0.9);
    const earTop = put(buddha, new THREE.SphereGeometry(0.075, 10, 8), GOLD, sx * 0.6, HEAD_Y + 0.16, 0.02);
  });

  /* ── 이중 광배 (두광 · 신광) ── */
  const haloGrp = new THREE.Group();
  haloGrp.position.set(0, 0, -0.55);
  buddha.add(haloGrp);
  // 신광 (몸 뒤 큰 원)
  const bodyHalo = new THREE.Mesh(new THREE.CircleGeometry(2.5, 56), new THREE.MeshBasicMaterial({ color: 0xffcf76, transparent: true, opacity: 0.16, toneMapped: false, depthWrite: false }));
  bodyHalo.position.set(0, 1.55, -0.12);
  haloGrp.add(bodyHalo);
  const bodyHaloRing = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.07, 8, 60), GOLD_L);
  bodyHaloRing.position.set(0, 1.55, -0.1);
  haloGrp.add(bodyHaloRing);
  // 두광 (머리 뒤 원)
  const headHalo = new THREE.Mesh(new THREE.CircleGeometry(1.36, 56), new THREE.MeshBasicMaterial({ color: 0xffe1a4, transparent: true, opacity: 0.2, toneMapped: false, depthWrite: false }));
  headHalo.position.set(0, HEAD_Y, 0.02);
  haloGrp.add(headHalo);
  const headHaloRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.055, 8, 56), GOLD_L);
  headHaloRing.position.set(0, HEAD_Y, 0.03);
  haloGrp.add(headHaloRing);
  const headHaloRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.03, 8, 48), GOLD);
  headHaloRing2.position.set(0, HEAD_Y, 0.04);
  haloGrp.add(headHaloRing2);
  // 광선 (연꽃잎 모양 광배)
  {
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.55, toneMapped: false, side: THREE.DoubleSide });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.1, i % 2 ? 0.5 : 0.8, 4), rayMat);
      const rr = 2.62;
      ray.position.set(Math.cos(a) * rr, 1.55 + Math.sin(a) * rr, -0.08);
      ray.rotation.z = a - Math.PI / 2;
      haloGrp.add(ray);
    }
  }
  const haloGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffd87a, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  haloGlow.scale.set(7.0, 7.0, 1);
  haloGlow.position.set(0, 1.85, -0.3);
  haloGrp.add(haloGlow);

  /* ══════════ 제단 (촛불 · 향로 · 꽃병) ══════════ */
  const table = new THREE.Group();
  hall.add(table);
  const tableTop = put(table, new THREE.BoxGeometry(8.0, 0.12, 1.05), M.woodRedDark, 0, 1.56, -13.35);
  const tableSkirt = put(table, new THREE.BoxGeometry(7.5, 0.5, 0.78), M.woodDark, 0, 1.25, -13.4);
  const tableCloth = put(table, new THREE.BoxGeometry(8.05, 0.05, 1.09), new THREE.MeshStandardMaterial({ color: 0x8e2824, roughness: 0.85, emissive: 0x2a0906, emissiveIntensity: 0.35 }), 0, 1.63, -13.35);
  const tableGoldEdge = put(table, new THREE.BoxGeometry(8.1, 0.035, 0.06), M.gold, 0, 1.66, -12.84);
  const tableGoldEdgeB = tableGoldEdge.clone(); tableGoldEdgeB.position.z = -13.86; table.add(tableGoldEdgeB);
  const tableDan = put(table, new THREE.BoxGeometry(7.0, 0.3, 0.04), M.dancheong, 0, 1.26, -13.02);
  [-1, 1].forEach((sx) => {
    put(table, new THREE.BoxGeometry(0.16, 0.74, 0.9), M.woodRedDark, sx * 3.7, 1.25, -13.35);
  });

  // 청동 향로 (삼족 · 연기 파티클)
  const incense = new THREE.Group();
  incense.position.set(0, 1.66, -13.15);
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
      pos[i * 3] = 0; pos[i * 3 + 1] = 1.66 + 0.64; pos[i * 3 + 2] = -13.15;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: texGlow, color: 0xdfe4ea, size: 0.5, transparent: true, opacity: 0.2,
      depthWrite: false, sizeAttenuation: true, blending: THREE.NormalBlending
    });
    smoke = new THREE.Points(geo, mat);
    smoke.userData = { seed, base: { x: 0, y: 1.66 + 0.64, z: -13.15 } };
    hall.add(smoke);
  }

  // 좌우 꽃병 (연꽃 가지)
  [-1, 1].forEach((sx) => {
    const vaseMat = new THREE.MeshStandardMaterial({ color: 0x2f6f66, metalness: 0.35, roughness: 0.4, emissive: 0x081f1b, emissiveIntensity: 0.3 });
    const pts = [
      new THREE.Vector2(0.02, 0), new THREE.Vector2(0.2, 0.02), new THREE.Vector2(0.24, 0.1),
      new THREE.Vector2(0.14, 0.26), new THREE.Vector2(0.1, 0.42), new THREE.Vector2(0.16, 0.5), new THREE.Vector2(0.13, 0.54)
    ];
    const vase = put(table, new THREE.LatheGeometry(pts, 20), vaseMat, sx * 3.15, 1.69, -13.45);
    [[0, -0.05, 0.02], [0.14, -0.02, -0.06], [-0.12, -0.02, 0.08]].forEach(([dx, dy, dz], i) => {
      const stem = put(table, new THREE.CylinderGeometry(0.012, 0.014, 0.52, 6), new THREE.MeshStandardMaterial({ color: 0x3f7a45, roughness: 0.85 }), sx * 3.15 + dx, 2.2 + dy, -13.45 + dz);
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
      flower.position.set(sx * 3.15 + dx * 1.9, 2.46 + dy, -13.45 + dz * 1.9);
      flower.scale.setScalar(0.8);
      table.add(flower);
    });
  });

  /* ══════════ 방석 36석 (멀티플레이 슬롯 구조) ══════════ */
  const cushionSlots = [];
  {
    const G = CUSHION_GRID;
    const geoTop = new THREE.BoxGeometry(0.64, 0.075, 0.64);
    const geoBase = new THREE.BoxGeometry(0.72, 0.065, 0.72);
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
        dummy.position.set(x, G.y + 0.033, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bases.setMatrixAt(i, dummy.matrix);
        dummy.position.set(x, G.y + 0.09, z);
        dummy.updateMatrix();
        tops.setMatrixAt(i, dummy.matrix);
        i++;
      }
    }
    hall.add(bases, tops);
    // 방석 앞 금빛 실 한 줄 (정갈한 느낌)
    const trimGeo = new THREE.BoxGeometry(0.5, 0.012, 0.03);
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xb99a4e, roughness: 0.7, metalness: 0.3 });
    const trims = new THREE.InstancedMesh(trimGeo, trimMat, n);
    i = 0;
    for (let r = 0; r < G.rows; r++) {
      const z = G.rowStartZ - r * G.rowGap;
      for (const x of cols) {
        dummy.position.set(x, G.y + 0.13, z + 0.3);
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
  const DONATE_POS = { x: 2.75, y: 0.9, z: -12.35 };
  const donationGroup = new THREE.Group();
  donationGroup.position.set(DONATE_POS.x, DONATE_POS.y, DONATE_POS.z);
  donationGroup.rotation.y = -0.3;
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
  const donateFx = { t: 99, points: null, light: null, seed: [] };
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
    const l = new THREE.PointLight(0xffc46a, 0, 5, 1.9);
    l.position.set(0, 1.35, 0);
    donationGroup.add(l);
    donateFx.points = pts; donateFx.light = l; donateFx.seed = seed;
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
  const lanternHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  const lanternHitGeo = new THREE.SphereGeometry(0.56, 8, 6);

  const lanternRoot = new THREE.Group();
  hall.add(lanternRoot);
  const lanterns = new Map(); // id -> record
  const lanternList = [];
  let UID = 0;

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

    // 이름표 (사용자 연등만)
    let tag = null;
    if (!isDefault && opts.name) {
      const tagTex = texName(opts.name);
      tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthWrite: false }));
      tag.position.set(0, -1.9, 0);
      tag.scale.set(0.6, 0.215, 1);
      g.add(tag);
    }

    // 클릭 판정 구
    const hit = new THREE.Mesh(lanternHitGeo, hitMat);
    hit.position.y = -1.0;
    hit.userData = { kind: 'lantern', id: opts.id || null, default: isDefault };
    g.add(hit);
    hitMeshes.push(hit);

    return { group: g, body, bodyMat, glow, glowMat: glow.material, hit, tag, tassel, baseEmissive: bodyMat.emissiveIntensity };
  }

  function addLanternMesh(item, slot, isDefault = false) {
    const rec = makeLantern(item.color, { name: item.name, id: item.id, isDefault });
    rec.group.position.set(slot.x, slot.y, slot.z);
    rec.phase = Math.random() * Math.PI * 2;
    rec.baseX = slot.x; rec.baseY = slot.y; rec.baseZ = slot.z;
    rec.pop = isDefault ? 0 : 1; // 새로 생성되면 팝 애니메이션
    rec.spot = 1;
    lanternRoot.add(rec.group);
    rec.id = item.id || ('D' + (UID++));
    rec.isDefault = isDefault;
    rec.item = item;
    lanterns.set(rec.id, rec);
    lanternList.push(rec);
    return rec;
  }
  // 기본 연등 (천장 7 + 처마 4)
  const DEFAULT_LANTERNS = [
    { x: -3.6, y: 6.9, z: -6.6, color: 'pink' },
    { x: -1.2, y: 6.9, z: -6.6, color: 'gold' },
    { x: 0.0, y: 6.98, z: -6.6, color: 'white' },
    { x: 1.2, y: 6.9, z: -6.6, color: 'pink' },
    { x: 3.6, y: 6.9, z: -6.6, color: 'blue' },
    { x: -3.6, y: 6.9, z: -8.3, color: 'gold' },
    { x: 3.6, y: 6.9, z: -8.3, color: 'pink' },
    { x: -7.3, y: 6.7, z: -4.1, color: 'gold' },
    { x: -5.0, y: 6.7, z: -4.1, color: 'pink' },
    { x: 5.0, y: 6.7, z: -4.1, color: 'blue' },
    { x: 7.3, y: 6.7, z: -4.1, color: 'gold' }
  ];
  (function seedDefaults() {
    DEFAULT_LANTERNS.forEach((d, i) => {
      const rec = makeLantern(d.color, { isDefault: true });
      rec.group.position.set(d.x, d.y, d.z);
      rec.phase = Math.random() * Math.PI * 2;
      rec.baseX = d.x; rec.baseY = d.y; rec.baseZ = d.z;
      rec.pop = 0; rec.spot = 0;
      rec.id = 'default-' + i;
      rec.isDefault = true;
      rec.item = { id: rec.id, name: '기본 연등', wish: '', color: d.color, ts: Date.now(), isDefault: true };
      rec.hit.userData.id = rec.id;
      lanternRoot.add(rec.group);
      lanterns.set(rec.id, rec);
      lanternList.push(rec);
    });
  })();

  // 사용자 연등 자리 (천장 3줄 × 9개 중 기본 7자리 제외 + 처마 2자리)
  const LANTERN_SLOTS = [];
  {
    const rows = [-6.6, -8.3, -10.0];
    const xs = [-4.8, -3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6, 4.8];
    const taken = new Set(['0:-3.6', '0:-1.2', '0:0', '0:1.2', '0:3.6', '1:-3.6', '1:3.6']);
    rows.forEach((z, ri) => {
      xs.forEach((x) => {
        if (taken.has(`${ri}:${x}`)) return;
        LANTERN_SLOTS.push({ x, y: 6.9, z });
      });
    });
    LANTERN_SLOTS.push({ x: -2.8, y: 6.7, z: -4.1 });
    LANTERN_SLOTS.push({ x: 2.8, y: 6.7, z: -4.1 });
  }
  function lanternSlotAt(i) {
    const n = LANTERN_SLOTS.length;
    const base = LANTERN_SLOTS[i % n];
    const lap = Math.floor(i / n);
    return { x: base.x, y: Math.max(5.5, base.y - lap * 0.16), z: base.z + (lap % 2 ? 0.35 : 0) };
  }

  function addUserLantern(item, index) {
    const slot = lanternSlotAt(index);
    const rec = makeLantern(item.color, { name: item.name, id: item.id });
    rec.group.position.set(slot.x, slot.y, slot.z);
    rec.group.scale.setScalar(0.01);
    rec.phase = Math.random() * Math.PI * 2;
    rec.baseX = slot.x; rec.baseY = slot.y; rec.baseZ = slot.z;
    rec.pop = 0.0001;
    rec.spot = 0;
    rec.id = item.id;
    rec.isDefault = false;
    rec.item = item;
    lanternRoot.add(rec.group);
    lanterns.set(rec.id, rec);
    lanternList.push(rec);
    rec.popActive = true;
    rec.spot = 1.0;
    return rec;
  }

  function removeLanternMesh(id) {
    const rec = lanterns.get(id);
    if (!rec || rec.isDefault) return;
    lanternRoot.remove(rec.group);
    const hi = hitMeshes.indexOf(rec.hit);
    if (hi >= 0) hitMeshes.splice(hi, 1);
    lanterns.delete(id);
    const li = lanternList.indexOf(rec);
    if (li >= 0) lanternList.splice(li, 1);
  }

  // 연등을 내린 뒤 남은 연등들이 자리(슬롯)를 빈틈없이 다시 채우도록
  function reflowLanterns(items) {
    (items || []).forEach((item, i) => {
      const rec = lanterns.get(item.id);
      if (!rec || rec.isDefault) return;
      const slot = lanternSlotAt(i);
      rec.baseX = slot.x; rec.baseY = slot.y; rec.baseZ = slot.z;
      rec.group.position.set(slot.x, slot.y, slot.z);
    });
  }

  /* ══════════ 촛불 (기본 + 사용자 수능기원 촛불) ══════════ */
  const candleHitGeo = new THREE.SphereGeometry(0.5, 8, 6);
  const candleRoot = new THREE.Group();
  hall.add(candleRoot);
  const candleRecs = new Map();
  const candleList = [];

  function makeCandle(opts = {}) {
    const g = new THREE.Group();
    const isDefault = !!opts.isDefault;
    const tall = !!opts.tall;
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
      const plqMat = new THREE.MeshStandardMaterial({ map: texPlaque(opts.name), roughness: 0.45, metalness: 0.35, emissive: 0x3a2608, emissiveIntensity: 0.35 });
      const plq = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.145, 0.024), plqMat);
      plq.position.set(0, 0.1, 0.2);
      plq.rotation.x = -0.32;
      g.add(plq);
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
    rec.group.position.set(sx * 2.35, 1.66, -13.45);
    rec.id = 'default-candle-' + (sx > 0 ? 'r' : 'l');
    rec.hit.userData.id = rec.id;
    rec.isDefault = true;
    rec.item = { id: rec.id, name: '기본 등불', wish: '', ts: Date.now(), isDefault: true };
    rec.base = rec.group.position.clone();
    candleRoot.add(rec.group);
    candleRecs.set(rec.id, rec);
    candleList.push(rec);
  });

  // 사용자 촛불 자리: 제단 2줄 × 10 + 앞단 추가
  const CANDLE_SLOTS = [];
  {
    const xs = [-1.9, -1.5, -1.1, -0.7, -0.3, 0.3, 0.7, 1.1, 1.5, 1.9];
    xs.forEach((x) => CANDLE_SLOTS.push({ x, y: 1.66, z: -13.05 }));
    xs.slice().reverse().forEach((x) => CANDLE_SLOTS.push({ x, y: 1.66, z: -13.64 }));
  }
  function candleSlotAt(i) {
    const n = CANDLE_SLOTS.length;
    const base = CANDLE_SLOTS[i % n];
    const lap = Math.floor(i / n);
    return { x: base.x + (lap % 2 ? 0.1 : -0.1), y: base.y, z: base.z - lap * 0.02 };
  }

  function addUserCandle(item, index) {
    const slot = candleSlotAt(index);
    const rec = makeCandle({ name: item.name, id: item.id });
    rec.group.position.set(slot.x, slot.y, slot.z);
    rec.group.rotation.y = (Math.random() - 0.5) * 0.4;
    rec.group.scale.setScalar(0.01);
    rec.popActive = true;
    rec.spot = 1.0;
    rec.id = item.id;
    rec.isDefault = false;
    rec.item = item;
    rec.base = rec.group.position.clone();
    candleRoot.add(rec.group);
    candleRecs.set(rec.id, rec);
    candleList.push(rec);
    return rec;
  }

  function removeCandleMesh(id) {
    const rec = candleRecs.get(id);
    if (!rec || rec.isDefault) return;
    candleRoot.remove(rec.group);
    const hi = hitMeshes.indexOf(rec.hit);
    if (hi >= 0) hitMeshes.splice(hi, 1);
    candleRecs.delete(id);
    const li = candleList.indexOf(rec);
    if (li >= 0) candleList.splice(li, 1);
  }

  function reflowCandles(items) {
    (items || []).forEach((item, i) => {
      const rec = candleRecs.get(item.id);
      if (!rec || rec.isDefault) return;
      const slot = candleSlotAt(i);
      rec.base.set(slot.x, slot.y, slot.z);
      rec.group.position.set(slot.x, slot.y, slot.z);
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
    [-13.5, -9], [-16, -17], [-8, -20.5], [0, -22.5], [8, -21.5], [15, -18], [20, -12],
    [-15, -2], [-18, 6], [-16, 14], [-19, 22], [-14, 18.5], [-22, -8], [-24, 12],
    [14, -3], [18, 4], [21, 11], [16, 17], [22, 24], [13.5, 21],
    [-6.5, 19], [-8.5, 25], [-9.5, 31.5], [7, 19], [8.5, 25], [9.5, 31.5], [4, 35], [-4, 35],
    [28, -2], [30, 14], [-28, 6], [-29, 19], [26, 28], [-25, 31], [34, -10], [-34, -14], [36, 22], [-36, 26]
  ];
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
      const [x, z] = pinePositions[i];
      const s = 0.82 + ((i * 37) % 10) / 10 * 0.55;
      const rot = (i * 1.7) % (Math.PI * 2);
      dummy.position.set(x, 0, z); dummy.rotation.set(0, rot, 0); dummy.scale.set(s, s, s);
      dummy.updateMatrix(); trunkInst.setMatrixAt(i, dummy.matrix);
      layers.forEach((l, li) => {
        dummy.position.set(x, l.y * s, z);
        dummy.rotation.set(0, rot + li, 0);
        dummy.scale.set(l.r * s, l.h * s, l.r * s);
        dummy.updateMatrix(); coneInsts[li].setMatrixAt(i, dummy.matrix);
        const hue = 0.38 + ((i + li) % 5) * 0.006;
        col.setHSL(hue, 0.42 + (i % 4) * 0.03, 0.2 + ((i + li) % 3) * 0.025);
        coneInsts[li].setColorAt(i, col);
      });
    }
    trunkInst.castShadow = true; trunkInst.receiveShadow = true;
    root.add(trunkInst);
    coneInsts.forEach((inst) => { inst.castShadow = true; inst.receiveShadow = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; root.add(inst); });
  }

  // 활엽수 (둥근 나무)
  const roundTrees = [
    [-24, -14, 1.2], [26, -16, 1.1], [30, 0, 1.3], [-32, -2, 1.2], [-27, 26, 1.1],
    [28, 32, 1.25], [-12.5, 34, 1.1], [12.5, 35, 1.2], [35, 20, 1.2], [-35, 22, 1.15],
    [42, -6, 1.4], [-42, 6, 1.35], [20, 43, 1.3], [-19, 44, 1.25]
  ];
  {
    const n = roundTrees.length;
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.34, 3.0, 8);
    trunkGeo.translate(0, 1.5, 0);
    const tInst = new THREE.InstancedMesh(trunkGeo, M.bark, n);
    const ballGeo = new THREE.IcosahedronGeometry(1, 1);
    const bInst = new THREE.InstancedMesh(ballGeo, M.leafRound.clone(), n * 3);
    const col = new THREE.Color();
    roundTrees.forEach(([x, z, s], i) => {
      dummy.position.set(x, 0, z); dummy.rotation.set(0, i, 0); dummy.scale.set(s, s, s);
      dummy.updateMatrix(); tInst.setMatrixAt(i, dummy.matrix);
      const parts = [[0, 3.7, 0, 1.75], [1.05, 3.1, 0.35, 1.2], [-0.95, 3.2, -0.4, 1.25]];
      parts.forEach(([dx, dy, dz, r], pi) => {
        dummy.position.set(x + dx * s, dy * s, z + dz * s);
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

  // 덤불 · 꽃灌木
  {
    const bushes = [];
    for (let z = -2; z <= 12; z += 1.6) { bushes.push([12.35 + Math.random() * 0.5, z + Math.random() * 0.5, 0]); bushes.push([-12.35 - Math.random() * 0.5, z + Math.random() * 0.5, 0]); }
    for (let x = -11; x <= 11; x += 1.7) {
      if (Math.abs(x) < 3.2) continue;
      bushes.push([x + Math.random() * 0.4, 13.45 + Math.random() * 0.4, 0]);
    }
    bushes.push([11.75, 8.6, 1], [11.9, 9.3, 1], [-8.3, -2.9, 0], [8.3, -2.9, 0], [-8.2, -6.5, 0], [8.2, -6.5, 0], [-8.4, -11.5, 0], [8.4, -11.5, 0]);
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

  // 앞마당 풀밭 돌멩이
  {
    const stones = [[-13.6, 3], [-12.8, 8.5], [13.4, -1], [13.8, 10.5], [-13.2, -3.5], [12.9, 13.8], [-6.8, 15.5], [6.4, 16.8], [-8.2, 21], [8.6, 23.6], [-4.2, 16.2], [5.2, 29]];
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

  // 먼 산봉우리
  {
    const mats = [0x6ea3ad, 0x7db0b3, 0x5f97a2, 0x88b7b6].map((c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    const peaks = [
      [0, -105, 62, 66, 0], [-48, -96, 48, 52, 1], [46, -98, 52, 56, 2],
      [100, -32, 46, 46, 1], [96, 32, 40, 46, 2], [-100, -28, 48, 50, 0], [-98, 34, 42, 46, 3],
      [52, 104, 44, 50, 2], [-46, 108, 40, 48, 1], [2, 118, 34, 58, 3], [135, 0, 50, 42, 0], [-135, 5, 52, 44, 2]
    ];
    peaks.forEach(([x, z, h, r, mi]) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), mats[mi]);
      m.position.set(x, h / 2 - 3, z);
      m.rotation.y = (x * 0.13) % 3;
      root.add(m);
    });
    const near = [0x4f8b7c, 0x568f7c, 0x478374].map((c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    [[62, -46, 14, 30], [-64, -42, 13, 30], [70, -6, 12, 28], [-72, 2, 13, 30], [64, 44, 12, 30], [-60, 46, 13, 32], [26, 72, 11, 28], [-28, 74, 11, 28], [0, -64, 13, 34]].forEach(([x, z, h, r], i) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), near[i % 3]);
      m.position.set(x, h / 2 - 1, z);
      root.add(m);
    });
  }

  // 구름
  const clouds = [];
  {
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    const cGeo = new THREE.SphereGeometry(1, 10, 8);
    const defs = [[-55, 42, -70, 7], [30, 48, -85, 9], [75, 40, -40, 6], [-80, 44, 20, 8], [60, 46, 50, 7], [-20, 50, 80, 8], [10, 40, -110, 11], [-90, 38, -10, 6]];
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
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = 0.4 + Math.random() * 6.5;
      pos[i * 3 + 2] = -12 + Math.random() * 34;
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

  function ringBell() {
    bellSwingT = 0;
    bellSwingAmp = 0.34;
  }

  function update(time, dt) {
    // 연등 흔들림 · 팝 · 스포트라이트
    for (const rec of lanternList) {
      const grp = rec.group;
      grp.rotation.z = Math.sin(time * 1.25 + rec.phase) * 0.055;
      grp.rotation.x = Math.cos(time * 0.95 + rec.phase * 1.3) * 0.035;
      grp.position.y = rec.baseY + Math.sin(time * 1.6 + rec.phase) * 0.012;
      if (rec.popActive) {
        const s = grp.scale.x + (1 - grp.scale.x) * Math.min(1, dt * 5.5);
        grp.scale.setScalar(s);
        if (Math.abs(1 - s) < 0.02) { grp.scale.setScalar(1); rec.popActive = false; }
      }
      if (rec.spot > 0) {
        rec.spot = Math.max(0, rec.spot - dt * 0.45);
        rec.bodyMat.emissiveIntensity = rec.baseEmissive + rec.spot * 1.3;
        rec.glowMat.opacity = 0.55 + rec.spot * 0.4;
        rec.glow.scale.setScalar(1.5 + rec.spot * 1.6);
      }
      if (rec.tag) rec.tag.material.opacity = 0.92;
    }

    // 촛불 일렁임
    for (const rec of candleList) {
      const t = time * 1.0 + rec.phase;
      rec.inner.scale.y = 1.9 * (1 + 0.14 * Math.sin(time * 11 + rec.phase) + 0.07 * Math.sin(time * 23 + rec.phase * 2));
      rec.inner.scale.x = 0.82 + 0.05 * Math.sin(time * 9 + rec.phase);
      rec.inner.scale.z = rec.inner.scale.x;
      rec.inner.position.x = 0.012 * Math.sin(time * 8.5 + rec.phase);
      rec.outer.scale.y = 2.05 * (1 + 0.18 * Math.sin(time * 12 + rec.phase + 1.1) + 0.08 * Math.sin(time * 19 + rec.phase));
      rec.outer.position.x = 0.014 * Math.sin(time * 7.5 + rec.phase);
      rec.glow.material.opacity = 0.66 + 0.18 * Math.sin(time * 13 + rec.phase) * 0.6;
      if (rec.popActive) {
        const s = rec.group.scale.x + (1 - rec.group.scale.x) * Math.min(1, dt * 7);
        rec.group.scale.setScalar(s);
        if (1 - s < 0.015) { rec.group.scale.setScalar(1); rec.popActive = false; }
      }
      if (rec.spot > 0) {
        rec.spot = Math.max(0, rec.spot - dt * 0.4);
        rec.glow.scale.setScalar(1.05 + rec.spot * 1.0);
      }
    }

    // 촛불 빛 · 법당 빛 미세한 일렁임
    candleLight.intensity = baseCandleLight * (0.86 + 0.12 * Math.sin(time * 8.7) + 0.06 * Math.sin(time * 15.3 + 1.2));
    hallLight.intensity = 26 * (0.95 + 0.05 * Math.sin(time * 1.1));
    haloGlow.material.opacity = 0.74 + 0.1 * Math.sin(time * 1.4);
    bodyHalo.material.opacity = 0.2 + 0.05 * Math.sin(time * 1.1 + 0.6);
    headHalo.material.opacity = 0.46 + 0.07 * Math.sin(time * 1.6 + 1.2);
    for (let i = 0; i < buddhaSpots.length; i++) {
      buddhaSpots[i].intensity = buddhaSpots[i].userData.base * (0.96 + 0.04 * Math.sin(time * 1.7 + i * 1.3));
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

    // 불전함 — 금빛 빛망울 · 공덕 파티클
    if (donateFx.t < 2.8) {
      donateFx.t += dt;
      const t = donateFx.t;
      const arr = donateFx.points.geometry.attributes.position.array;
      for (let i = 0; i < donateFx.seed.length; i++) {
        const s = donateFx.seed[i];
        const k = Math.max(0, t - s.delay);
        arr[i * 3] = Math.cos(s.a) * (s.r + k * 0.18);
        arr[i * 3 + 1] = 1.15 + k * s.up;
        arr[i * 3 + 2] = Math.sin(s.a) * (s.r + k * 0.18);
      }
      donateFx.points.geometry.attributes.position.needsUpdate = true;
      donateFx.points.material.opacity = Math.max(0, 1 - t / 2.8) * 0.95;
      donateFx.light.intensity = Math.max(0, 1 - t / 1.4) * 9;
    } else if (donateFx.points && donateFx.points.material.opacity !== 0) {
      donateFx.points.material.opacity = 0;
      donateFx.light.intensity = 0;
    }

    // 범종 흔들림
    if (bellSwingT < 7) {
      bellSwingT += dt;
      if (bellPivot) {
        bellPivot.rotation.x = Math.sin(bellSwingT * 3.4) * bellSwingAmp * Math.exp(-bellSwingT * 0.55);
        bellPivot.rotation.z = Math.sin(bellSwingT * 2.6 + 0.6) * bellSwingAmp * 0.6 * Math.exp(-bellSwingT * 0.55);
      }
    } else if (bellPivot) {
      bellPivot.rotation.x *= 0.9; bellPivot.rotation.z *= 0.9;
    }

    // 연못 · 구름 · 꽃가루
    water.position.y = 0.05 + Math.sin(time * 0.9) * 0.005;
    for (const c of clouds) {
      c.g.position.x = c.x0 + ((time * c.speed) % 140) - 20;
    }
    if (motes) {
      motes.rotation.y = time * 0.018;
      motes.position.y = Math.sin(time * 0.45) * 0.28;
    }
  }

  function counts() {
    return {
      lanterns: lanternList.filter((r) => !r.isDefault).length,
      candles: candleList.filter((r) => !r.isDefault).length,
      defaultLanterns: lanternList.filter((r) => r.isDefault).length,
      defaultCandles: candleList.filter((r) => r.isDefault).length,
      hitMeshes: hitMeshes.length
    };
  }

  return {
    root,
    envMap: makeEnvCube(),
    lanterns: { add: addUserLantern, remove: removeLanternMesh, reflow: reflowLanterns, get: (id) => lanterns.get(id) },
    candles: { add: addUserCandle, remove: removeCandleMesh, reflow: reflowCandles, get: (id) => candleRecs.get(id) },
    cushions,
    donation: { group: donationGroup, pos: DONATE_POS, burst: donateBurst },
    hitMeshes,
    ringBell,
    update,
    counts,
    lights: { hallLight, lanternLight, candleLight, sun, hemi, buddhaSpots, backGlowLight },
    hall: { group: hall, HALL },
    taenghwa: { mesh: taenghwaMesh, get texture() { return taenghwaTex; } },
    smoke,
    lanternList, candleList,
    bellPivot, buddha, haloGrp, bodyHalo, headHalo, water, roofFront, roofBack
  };
}
