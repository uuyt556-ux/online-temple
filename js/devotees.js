/* ============================================================
   용궁사 — 도반(참배객) AI
   대웅전 방석에 앉아 각자 리듬으로 합장·큰절을 하거나 마당을 거닌다.
   추후 실시간 멀티플레이 유저를 같은 구조로 연결할 수 있도록
   좌석(방석 슬롯) · 아바타 · 상태를 분리해 두었다.
   ============================================================ */

import { createDevotee } from './avatar.js?v=3.14.11';

const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* 걷는 도반의 순찰 경로 (마당 · 법당 중앙 통로) */
const WALK_PATHS = [
  { y: 0, points: [[-6.2, 3.4], [6.2, 3.4], [6.0, 8.0], [-3.6, 8.0]] },          // 마당 한 바퀴 (v3.9.0: 야외 공양단 자리를 비켜 돈다)
  { y: 0, points: [[-4.2, 11.6], [-1.0, 8.0], [3.6, 10.6], [7.0, 6.2]] },          // 마당 사선
  { y: 0.9, points: [[0, -6.5], [-0.9, -10.0], [0.6, -14.2], [0, -9.0]] },          // 법당 중앙 통로
  { y: 0, points: [[0, 16.4], [0, 6.0], [1.6, 3.0], [-1.4, 8.4]] },                 // 산책로 → 마당
  { y: 0, points: [[24.6, 1.5], [28.0, 2.3], [30.0, 4.0], [30.5, 6.5], [33.0, 7.4], [30.0, 4.6], [27.0, 2.8]] } // 섬 광장 → 제2대웅전 앞
];

/**
 * @param {object} THREE
 * @param {object} world createWorld() 결과 (cushions API 사용)
 * @param {{names: string[], count?: number}} opts
 */
export function createDevotees(THREE, world, opts = {}) {
  const names = (opts.names || []).slice();
  const count = Math.min(opts.count || 10, names.length);
  const root = new THREE.Group();
  root.name = 'devotees';
  const list = [];

  const cushions = (world.cushions && world.cushions.list) || [];

  // 앉을 방석 고르기 — 좌우·앞뒤로 고르게 (8열 × 8행 격자)
  const seatIndexes = [];
  const cols = 8;
  const wanted = [
    [1, 0], [5, 0], [2, 1], [6, 1], [0, 2], [4, 2], [7, 2],
    [1, 4], [5, 4], [3, 5], [0, 6], [6, 6], [2, 7], [5, 7]
  ];
  wanted.forEach(([c, r]) => {
    const idx = r * cols + c;
    if (cushions[idx]) seatIndexes.push(idx);
  });

  const usedNames = new Set();
  function nextName() {
    for (let i = 0; i < names.length; i++) {
      const n = names[i];
      if (!usedNames.has(n)) { usedNames.add(n); return n; }
    }
    return '도반';
  }

  const walkerCount = Math.max(3, Math.min(4, count - seatIndexes.length));

  for (let i = 0; i < count; i++) {
    const name = nextName();
    const gender = i % 2 === 0 ? 'male' : 'female';
    const dev = createDevotee(THREE, { gender });
    const person = { name, gender, obj: dev, kind: 'walk', state: 'idle', t: 0 };

    if (i < seatIndexes.length && i < count - walkerCount) {
      const slot = cushions[seatIndexes[i]];
      person.kind = 'seated';
      person.seat = slot;
      person.group = dev.group;
      dev.group.position.set(slot.x, slot.y + 0.1425, slot.z);
      dev.group.rotation.y = Math.PI; // 불상 쪽(-Z)을 바라보고 앉는다
      person.cycle = rand(11, 19);
      person.t = rand(0, person.cycle);
      person.tempo = rand(0.85, 1.15);
      if (world.cushions.occupy) world.cushions.occupy(slot.id, { kind: 'ai', name });
    } else {
      const path = WALK_PATHS[(i - seatIndexes.length + walkerCount) % (WALK_PATHS.length - 1)];
      person.kind = 'walk';
      person.path = path;
      person.wp = Math.floor(rand(0, path.points.length));
      person.group = dev.group;
      const p0 = path.points[person.wp];
      dev.group.position.set(p0[0], path.y, p0[1]);
      person.speed = rand(0.55, 0.95);
      person.pause = rand(0, 2.2);
      person.phase = rand(0, Math.PI * 2);
      person.walkAmt = 0;
      person.rot = 0;
    }

    list.push(person);
    root.add(dev.group);
  }

  /* ── 앉은 도반의 절 리듬 ── */
  function seatedPose(person, time) {
    const c = person.cycle;
    const u = ((person.t % c) + c) % c;
    let fold = 0, hapj = 0;
    const bowStart = c * 0.35;
    const bowEnd = bowStart + 3.0;
    if (u < bowStart) {
      hapj = 0.55 + 0.45 * Math.sin(time * 0.7 + person.phase0);
      if (hapj < 0) hapj = 0;
    } else if (u < bowStart + 0.9) {
      const a = (u - bowStart) / 0.9;
      hapj = 1 - a;
      fold = a;
    } else if (u < bowEnd - 0.6) {
      fold = 1;
    } else if (u < bowEnd) {
      const a = (u - (bowEnd - 0.6)) / 0.6;
      fold = 1 - a;
      hapj = a;
    } else {
      hapj = 0.6 + 0.4 * Math.sin(time * 0.55 + person.phase0);
      if (hapj < 0) hapj = 0;
    }
    return { kneel: 1, fold, hapj, extend: fold, walkPhase: 0, walkAmt: 0, time };
  }

  /* ── 걷는 도반 ── */
  function walkPose(person, dt, time) {
    const path = person.path;
    const target = path.points[person.wp];
    const g = person.group;
    if (person.pause > 0) {
      person.pause -= dt;
      person.walkAmt += (0 - person.walkAmt) * Math.min(1, dt * 6);
      const h = Math.max(0, Math.sin(time * 0.8 + person.phase))
        * (person.state === 'greet' ? 1 : 0.35);
      return { kneel: 0, fold: 0, hapj: h, extend: 0, walkPhase: person.phase, walkAmt: person.walkAmt, time };
    }
    const dx = target[0] - g.position.x;
    const dz = target[1] - g.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) {
      person.wp = (person.wp + 1) % path.points.length;
      person.pause = rand(1.4, 4.6);
      person.state = Math.random() < 0.45 ? 'greet' : 'idle';
      return { kneel: 0, fold: 0, hapj: person.state === 'greet' ? 1 : 0, extend: 0, walkPhase: person.phase, walkAmt: person.walkAmt, time };
    }
    const nx = dx / dist, nz = dz / dist;
    const step = person.speed * dt;
    g.position.x += nx * Math.min(step, dist);
    g.position.z += nz * Math.min(step, dist);
    const targetRot = Math.atan2(nx, nz);
    let diff = targetRot - person.rot;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    person.rot += diff * Math.min(1, dt * 5);
    g.rotation.y = person.rot;
    person.phase += dt * person.speed * 6.2;
    person.walkAmt += (1 - person.walkAmt) * Math.min(1, dt * 6);
    return { kneel: 0, fold: 0, hapj: 0, extend: 0, walkPhase: person.phase, walkAmt: person.walkAmt, time };
  }

  /* ── v3.3.0: 제2대웅전(삼존불) 방석 도반 4명 + 섬 광장 산책 도반 1명 ── */
  {
    const seat2 = cushions.filter((c) => c.id.startsWith('cushion2'));
    [1, 6, 10, 13].forEach((idx) => {
      const slot = seat2[idx];
      if (!slot) return;
      const name = nextName();
      const gender = list.length % 2 === 0 ? 'male' : 'female';
      const dev = createDevotee(THREE, { gender });
      const person = { name, gender, obj: dev, kind: 'seated', state: 'idle', t: 0, seat: slot, group: dev.group };
      dev.group.position.set(slot.x, slot.y + 0.1425, slot.z);
      dev.group.rotation.y = Math.PI;          // 삼존불(-Z)을 바라보고 앉는다
      person.cycle = rand(12, 20); person.t = rand(0, person.cycle); person.tempo = rand(0.85, 1.15);
      if (world.cushions.occupy) world.cushions.occupy(slot.id, { kind: 'ai', name });
      list.push(person);
      root.add(dev.group);
    });
    const path2 = WALK_PATHS[WALK_PATHS.length - 1];
    const name = nextName();
    const dev = createDevotee(THREE, { gender: list.length % 2 === 0 ? 'male' : 'female' });
    const person = {
      name, gender: dev.gender, obj: dev, kind: 'walk', state: 'idle', t: 0, path: path2, wp: 0,
      group: dev.group, speed: rand(0.55, 0.85), pause: rand(0, 2), phase: rand(0, Math.PI * 2), walkAmt: 0, rot: 0
    };
    dev.group.position.set(path2.points[0][0], 0, path2.points[0][1]);
    list.push(person);
    root.add(dev.group);
  }

  /* ── v3.11.0: 제3대웅전(2층 중층 전각) 방석 도반 5명 — 부처님 계신 동쪽(+x)을 바라보고 앉는다 ── */
  {
    const seat3 = cushions.filter((c) => c.id.startsWith('cushion3'));
    [2, 11, 20, 29, 34].forEach((idx) => {
      const slot = seat3[idx];
      if (!slot) return;
      const name = nextName();
      const gender = list.length % 2 === 0 ? 'male' : 'female';
      const dev = createDevotee(THREE, { gender });
      const person = { name, gender, obj: dev, kind: 'seated', state: 'idle', t: 0, seat: slot, group: dev.group };
      dev.group.position.set(slot.x, slot.y + 0.1425, slot.z);
      dev.group.rotation.y = Math.PI / 2;       // 제3대웅전은 서쪽을 향해 서 있어 동쪽(+x) 부처님을 바라본다
      person.cycle = rand(12, 20); person.t = rand(0, person.cycle); person.tempo = rand(0.85, 1.15);
      if (world.cushions.occupy) world.cushions.occupy(slot.id, { kind: 'ai', name });
      list.push(person);
      root.add(dev.group);
    });
  }

  /* ── v3.8.0: 공양품점 안내 도반 — 상점 앞에 서서 손님을 맞는다 ── */
  {
    const S = world && world.shop ? world.shop : null;
    const ax = S && S.attendee ? S.attendee.x : 6.6;
    const az = S && S.attendee ? S.attendee.z : 12.3;
    const arot = S && S.attendee && typeof S.attendee.rot === 'number' ? S.attendee.rot : -2.2;
    const dev = createDevotee(THREE, { gender: list.length % 2 === 0 ? 'female' : 'male' });
    const person = {
      name: '공양품점 안내 도반', gender: dev.gender, obj: dev, kind: 'walk', state: 'greet', t: 0,
      path: { y: 0, points: [[ax, az]] }, wp: 0, group: dev.group,
      speed: 0.6, pause: 2.6, phase: rand(0, Math.PI * 2), walkAmt: 0, rot: arot
    };
    dev.group.position.set(ax, 0, az);
    dev.group.rotation.y = arot;
    list.push(person);
    root.add(dev.group);
  }

  /* ── v3.9.0: 공양간 도반 — 사찰 공양간 툇마루 앞에서 차를 대접한다 ── */
  {
    const Rs = world && world.rest ? world.rest : null;
    const ax = Rs && Rs.attendee ? Rs.attendee.x : 6.65;
    const az = Rs && Rs.attendee ? Rs.attendee.z : 20.35;
    const arot = Rs && Rs.attendee && typeof Rs.attendee.rot === 'number' ? Rs.attendee.rot : 2.5;
    const dev = createDevotee(THREE, { gender: list.length % 2 === 0 ? 'male' : 'female' });
    const person = {
      name: '공양간 도반', gender: dev.gender, obj: dev, kind: 'walk', state: 'greet', t: 0,
      path: { y: 0, points: [[ax, az]] }, wp: 0, group: dev.group,
      speed: 0.6, pause: 2.8, phase: rand(0, Math.PI * 2), walkAmt: 0, rot: arot
    };
    dev.group.position.set(ax, 0, az);
    dev.group.rotation.y = arot;
    list.push(person);
    root.add(dev.group);
  }

  list.forEach((p) => { p.phase0 = rand(0, Math.PI * 2); });

  let acc = 0;
  function update(time, dt) {
    acc += dt;
    for (const person of list) {
      person.t += dt * (person.tempo || 1);
      const pose = person.kind === 'seated'
        ? seatedPose(person, time)
        : walkPose(person, dt, time);
      person.obj.pose(pose);
      if (person.kind === 'seated') {
        // 앉은 채로 아주 조금씩 몸을 흔들어 살아 있는 느낌
        person.group.position.y = (person.seat ? person.seat.y + 0.1425 : 0.9)
          + Math.sin(time * 0.9 + person.phase0) * 0.006;
      }
    }
  }

  /** 잠깐 합장 인사를 하는 도반 하나 고르기 */
  function pickGreeter() {
    const pool = list.filter((p) => p.kind === 'walk');
    const who = pool.length ? pickOne(pool) : pickOne(list);
    if (who && who.kind === 'walk') {
      who.state = 'greet';
      who.pause = Math.max(who.pause, 1.8);
    }
    return who ? who.name : null;
  }

  return {
    root,
    list,
    update,
    pickGreeter,
    dispose() {
      list.forEach((p) => { if (p.seat && world.cushions.release) world.cushions.release(p.seat.id); });
    }
  };
}
