/* ============================================================
   온라인 사찰 — 3D 동자승 아바타 (관절 애니메이션)
   걷기 · 합장 · 삼배(큰절) · 염주/행동 이펙트 링
   ============================================================ */

export function createMonk(THREE) {
  const root = new THREE.Group();
  root.name = 'monk';

  const rig = new THREE.Group();
  root.add(rig);

  const mat = {
    robe: new THREE.MeshStandardMaterial({ color: 0x8b939a, roughness: 0.85 }),
    robeDark: new THREE.MeshStandardMaterial({ color: 0x767e85, roughness: 0.9 }),
    sash: new THREE.MeshStandardMaterial({ color: 0x8a5a2f, roughness: 0.8 }),
    belt: new THREE.MeshStandardMaterial({ color: 0x5a3a1f, roughness: 0.8 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xf6cda6, roughness: 0.75 }),
    cheek: new THREE.MeshStandardMaterial({ color: 0xff9d96, roughness: 0.8, transparent: true, opacity: 0.7 }),
    hair: new THREE.MeshStandardMaterial({ color: 0x35302d, roughness: 0.9 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.4 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x8a3a30, roughness: 0.7 }),
    shoe: new THREE.MeshStandardMaterial({ color: 0x3d3f45, roughness: 0.85 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffd36b, roughness: 0.35, metalness: 0.5, emissive: 0x6a4408, emissiveIntensity: 0.4 }),
    beads: new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.6 })
  };

  function add(parent, geo, m, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /* ── 다리 ── */
  const legGeo = new THREE.CapsuleGeometry(0.098, 0.22, 5, 12);
  const footGeo = new THREE.SphereGeometry(0.1, 12, 10);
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

  const torsoGeo = new THREE.CylinderGeometry(0.2, 0.275, 0.5, 20);
  add(body, torsoGeo, mat.robe, 0, 0.27, 0);
  const shoulderGeo = new THREE.SphereGeometry(0.29, 18, 12);
  const shoulders = add(body, shoulderGeo, mat.robe, 0, 0.47, 0);
  shoulders.scale.set(1.02, 0.62, 0.86);
  const hipCap = add(body, new THREE.SphereGeometry(0.26, 16, 10), mat.robeDark, 0, 0.03, 0);
  hipCap.scale.set(1, 0.55, 0.95);

  // 가사(승복 띠) — 가슴 대각선 띠
  const sash = add(body, new THREE.BoxGeometry(0.52, 0.085, 0.05), mat.sash, 0, 0.34, 0.195);
  sash.rotation.z = 0.78;
  const sashShoulder = add(body, new THREE.BoxGeometry(0.075, 0.36, 0.4), mat.sash, 0.205, 0.46, 0);
  sashShoulder.rotation.z = -0.28;
  // 허리띠
  const belt = add(body, new THREE.TorusGeometry(0.235, 0.026, 8, 22), mat.belt, 0, 0.07, 0);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.95, 1);
  // 염주 목걸이
  const neckBeads = add(body, new THREE.TorusGeometry(0.17, 0.024, 6, 20, Math.PI * 1.05), mat.beads, 0, 0.44, 0.075);
  neckBeads.rotation.set(Math.PI / 2 - 0.55, 0, Math.PI * 0.975);
  add(body, new THREE.SphereGeometry(0.038, 10, 8), mat.gold, 0, 0.3, 0.235);

  /* ── 팔 ── */
  const armGeo = new THREE.CapsuleGeometry(0.083, 0.22, 5, 12);
  const handGeo = new THREE.SphereGeometry(0.078, 12, 10);
  function makeArm(sx) {
    const g = new THREE.Group();
    g.position.set(sx * 0.285, 0.475, 0);
    add(g, armGeo, mat.robe, 0, -0.19, 0);
    // 소매 끝 단
    const cuff = add(g, new THREE.TorusGeometry(0.082, 0.018, 6, 14), mat.robeDark, 0, -0.335, 0);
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

  const neck = add(head, new THREE.CylinderGeometry(0.095, 0.11, 0.12, 12), mat.skin, 0, 0.0, 0);

  const headBall = add(head, new THREE.SphereGeometry(0.26, 26, 20), mat.skin, 0, 0.22, 0);
  headBall.scale.set(1, 1.02, 0.96);

  // 깎은 동자 머리카락 윗부분
  const hairGeo = new THREE.SphereGeometry(0.268, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const hairCap = add(head, hairGeo, mat.hair, 0, 0.22, -0.005);
  hairCap.rotation.x = 0.42;

  // 귀
  const earGeo = new THREE.SphereGeometry(0.062, 12, 10);
  const earL = add(head, earGeo, mat.skin, 0.252, 0.2, 0); earL.scale.set(0.55, 1, 0.8);
  const earR = add(head, earGeo, mat.skin, -0.252, 0.2, 0); earR.scale.set(0.55, 1, 0.8);

  // 눈
  const eyeGeo = new THREE.SphereGeometry(0.032, 12, 10);
  const eyeL = add(head, eyeGeo, mat.eye, 0.095, 0.235, 0.232); eyeL.scale.set(1, 1.25, 0.5);
  const eyeR = add(head, eyeGeo, mat.eye, -0.095, 0.235, 0.232); eyeR.scale.set(1, 1.25, 0.5);
  const glintGeo = new THREE.SphereGeometry(0.011, 8, 6);
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  add(head, glintGeo, glintMat, 0.103, 0.25, 0.246);
  add(head, glintGeo, glintMat, -0.087, 0.25, 0.246);

  // 눈썹
  const browGeo = new THREE.BoxGeometry(0.065, 0.014, 0.02);
  const browL = add(head, browGeo, mat.hair, 0.095, 0.3, 0.226); browL.rotation.z = -0.18;
  const browR = add(head, browGeo, mat.hair, -0.095, 0.3, 0.226); browR.rotation.z = 0.18;

  // 볼
  const cheekGeo = new THREE.SphereGeometry(0.05, 10, 8);
  const cheekL = add(head, cheekGeo, mat.cheek, 0.15, 0.15, 0.212); cheekL.scale.set(1, 0.62, 0.3);
  const cheekR = add(head, cheekGeo, mat.cheek, -0.15, 0.15, 0.212); cheekR.scale.set(1, 0.62, 0.3);

  // 미소
  const smile = add(head, new THREE.TorusGeometry(0.045, 0.012, 6, 14, Math.PI), mat.mouth, 0, 0.145, 0.236);
  smile.rotation.z = Math.PI;
  // 이마 백호(금빛 점)
  add(head, new THREE.SphereGeometry(0.018, 8, 6), mat.gold, 0, 0.3, 0.24);

  /* ── 바닥 이펙트 링 ── */
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 40), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  root.add(ring);

  /* ── 상태 ── */
  const act = { type: null, t: 0, dur: 0, fired: 0, cb: null, done: null };
  let phase = 0;
  let walkAmt = 0;
  let ringT = 99;
  let ringKind = 'soft';

  const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  function canAct() { return !act.type; }

  function playHapjang(onPeak) {
    if (act.type) return false;
    act.type = 'hapjang'; act.t = 0; act.dur = 1.35; act.fired = 0; act.cb = onPeak || null; act.done = null;
    ringT = 0; ringKind = 'soft';
    return true;
  }

  function playBow(onStep, onDone) {
    if (act.type) return false;
    act.type = 'bow'; act.t = 0; act.dur = 4.7; act.fired = 0; act.cb = onStep || null; act.done = onDone || null;
    ringT = 0; ringKind = 'bow';
    return true;
  }

  function cancel() { act.type = null; }

  function basePose() {
    armL.rotation.set(0.13, 0, 0.13);
    armR.rotation.set(0.13, 0, -0.13);
    legL.rotation.set(0, 0, 0);
    legR.rotation.set(0, 0, 0);
    body.position.set(0, 0.46, 0);
    body.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    rig.position.set(0, 0, 0);
  }

  /**
   * @param {number} dt
   * @param {number} time
   * @param {number} speed  현재 이동 속도 (m/s)
   * @returns {{step:number|null, done:string|null}}
   */
  function update(dt, time, speed) {
    const out = { step: null, done: null };
    basePose();

    // 걷기
    const moving = speed > 0.2;
    walkAmt += ((moving ? Math.min(1, speed / 3.2) : 0) - walkAmt) * Math.min(1, dt * 10);
    phase += dt * (moving ? speed * 3.4 : 0);
    const sw = Math.sin(phase) * 0.72 * walkAmt;

    legL.rotation.x = sw;
    legR.rotation.x = -sw;
    armL.rotation.x = 0.13 - sw * 0.85;
    armR.rotation.x = 0.13 + sw * 0.85;
    body.rotation.x = 0.055 * walkAmt;
    body.rotation.z = Math.sin(phase) * 0.035 * walkAmt;
    rig.position.y = Math.abs(Math.sin(phase)) * 0.045 * walkAmt + Math.sin(time * 1.9) * 0.008;
    head.rotation.y = Math.sin(time * 0.55) * 0.1 * (1 - walkAmt);
    head.rotation.x = Math.sin(time * 1.1) * 0.025;
    armL.rotation.z = 0.13 + Math.sin(time * 1.6) * 0.015;
    armR.rotation.z = -0.13 - Math.sin(time * 1.6 + 0.6) * 0.015;

    // 행동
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
        // 두 손 모아 합장
        armL.rotation.x = 0.13 - 1.42 * f;
        armR.rotation.x = 0.13 - 1.42 * f;
        armL.rotation.z = 0.13 - 0.62 * f;
        armR.rotation.z = -0.13 + 0.62 * f;
        head.rotation.x = 0.34 * f;
        body.rotation.x = 0.09 * f;
        rig.position.y = -0.015 * f;
        if (t >= act.dur) { act.type = null; out.done = 'hapjang'; }
      } else if (act.type === 'bow') {
        const seg = 1.56;
        const k = Math.min(2, Math.floor(act.t / seg));
        const local = act.t - k * seg;
        let f = 0;
        if (local < 0.55) f = easeInOut(local / 0.55);
        else if (local < 1.0) f = 1;
        else if (local < 1.42) f = 1 - easeInOut((local - 1.0) / 0.42);
        // 각 배의 목탁 타이밍
        if (act.fired <= k && local >= 0.6) {
          act.fired = k + 1;
          out.step = k + 1;
          if (act.cb) act.cb(k + 1);
        }
        legL.rotation.x = sw + 1.25 * f;
        legR.rotation.x = -sw + 1.25 * f;
        legL.rotation.z = 0.22 * f;
        legR.rotation.z = -0.22 * f;
        rig.position.y = -0.2 * f;
        body.position.y = 0.46 - 0.17 * f;
        body.rotation.x = 1.28 * f;
        armL.rotation.x = 0.13 - 2.05 * f;
        armR.rotation.x = 0.13 - 2.05 * f;
        armL.rotation.z = 0.13 - 0.42 * f;
        armR.rotation.z = -0.13 + 0.42 * f;
        head.rotation.x = 0.42 * f;
        if (act.t >= act.dur) {
          act.type = null;
          out.done = 'bow';
          if (act.done) act.done();
        }
      }
    }

    // 이펙트 링
    if (ringT < 1.6) {
      ringT += dt;
      const p = ringT / (ringKind === 'bow' ? 1.5 : 1.0);
      const pr = clamp01(p);
      ring.scale.setScalar(0.6 + pr * 1.4);
      ringMat.opacity = Math.max(0, (1 - pr)) * 0.75;
    } else {
      ringMat.opacity = 0;
    }

    return out;
  }

  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  return {
    group: root,
    ring,
    update, playHapjang, playBow, cancel, canAct,
    get busy() { return !!act.type; },
    get action() { return act.type; }
  };
}
