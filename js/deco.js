/* ============================================================
   용궁사 — 아바타 꾸미기 (v3.7.0 → v3.13.0 대폭 확장)
   법복 · 의상 / 가사 · 띠 / 머리모양 / 머리 · 모자 / 염주 · 소품
   - 각 부위별 기본 1~2종은 공덕 0(무료), 나머지는 공덕으로 해금
   - state.avatar = { robe, sash, hair, hat, item, owned: ['robe:ochre', ...] }
   - 서버(Worker users.avatar) · 실시간 참배객(join/pos/hb/state)에 함께 동기화
   ============================================================ */

export const DECO_SLOTS = [
  { key: 'robe', label: '법복 · 의상', icon: '🧥' },
  { key: 'sash', label: '가사 · 띠', icon: '🎀' },
  { key: 'hair', label: '머리모양', icon: '💇' },
  { key: 'hat', label: '머리 · 모자', icon: '👒' },
  { key: 'item', label: '염주 · 소품', icon: '📿' }
];

export const DECO_ITEMS = {
  /* ── 법복 · 의상 (11종) ── */
  robe: [
    { id: 'basic', name: '기본 법복', desc: '동자승 회색 · 동녀승 연옥색', cost: 0, swatch: ['#8b939a', '#c2d6ca'] },
    { id: 'navy', name: '남색 법복', desc: '단정한 쪽빛 승복', cost: 0, swatch: ['#2e4168'] },
    { id: 'pink', name: '연분홍 법복', desc: '봄꽃 같은 연분홍', cost: 60, swatch: ['#e8b7b4'] },
    { id: 'mugwort', name: '쑥색 법복', desc: '산사의 쑥빛', cost: 90, swatch: ['#8d9c6e'] },
    { id: 'ochre', name: '황토색 법복', desc: '따뜻한 황토빛', cost: 120, swatch: ['#c79a5b'] },
    { id: 'white', name: '흰색 법복', desc: '맑고 정갈한 백의', cost: 160, swatch: ['#eef0ea'] },
    { id: 'jangsam', name: '수행자 장삼', desc: '긴 자락과 흰 깃의 장삼', cost: 110, swatch: ['#3f4a57', '#e8e4d8'] },
    { id: 'dopo', name: '선비 도포', desc: '넓은 소매와 깃을 갖춘 도포', cost: 140, swatch: ['#e8e2d2', '#2e4168'] },
    { id: 'durumagi', name: '수묵 두루마기', desc: '먹빛 무늬가 흐르는 두루마기', cost: 150, swatch: ['#d9d6cf', '#3a3a3c'] },
    { id: 'hanbok', name: '비단 한복', desc: '금빛 자락의 붉은 비단 한복', cost: 180, swatch: ['#c94f63', '#e8c36a'] },
    { id: 'kasaya', name: '금수 가사', desc: '금실로 수놓은 붉은 가사', cost: 260, swatch: ['#7c2f2c', '#d9b45a'] }
  ],
  /* ── 가사 · 띠 (5종) ── */
  sash: [
    { id: 'basic', name: '기본 가사', desc: '동자승 황금 · 동녀승 연분홍', cost: 0, swatch: ['#d9a24a', '#ecb3ad'] },
    { id: 'red', name: '홍색 가사', desc: '가사(袈裟)의 붉은빛', cost: 0, swatch: ['#c8433c'] },
    { id: 'celadon', name: '청자색 가사', desc: '고요한 청자빛', cost: 60, swatch: ['#86b3a8'] },
    { id: 'jade', name: '비취색 가사', desc: '옥처럼 맑은 비취', cost: 100, swatch: ['#4fae8b'] },
    { id: 'violet', name: '보라색 가사', desc: '단정한 보랏빛', cost: 130, swatch: ['#8a6fb8'] }
  ],
  /* ── 머리모양 (8종) ── */
  hair: [
    { id: 'basic', name: '기본 머리', desc: '단정한 동자승 · 동녀승 머리', cost: 0, swatch: ['#35302d', '#2f2723'] },
    { id: 'pony', name: '포니테일', desc: '뒤로 높이 묶은 산뜻한 머리', cost: 0, swatch: ['#3a2f2a'] },
    { id: 'bun', name: '쪽머리', desc: '비녀로 고정한 단아한 쪽머리', cost: 70, swatch: ['#2f2723', '#d9a24a'] },
    { id: 'bob', name: '단발머리', desc: '턱선 아래로 가지런한 단발', cost: 80, swatch: ['#3a2f2a'] },
    { id: 'topknot', name: '상투', desc: '정수리에 올린 선비의 상투', cost: 90, swatch: ['#35302d', '#d9a24a'] },
    { id: 'long', name: '긴 생머리', desc: '허리까지 흐르는 긴 생머리', cost: 110, swatch: ['#2f2723'] },
    { id: 'twin', name: '양갈래', desc: '좌우로 묶은 발랄한 양갈래', cost: 120, swatch: ['#3a2f2a', '#e8a0a8'] },
    { id: 'wave', name: '웨이브 장발', desc: '물결처럼 흐르는 웨이브 장발', cost: 150, swatch: ['#4a3428', '#8a5a3c'] }
  ],
  /* ── 머리 · 모자 (12종) ── */
  hat: [
    { id: 'none', name: '맨머리', desc: '단정한 동자승 머리', cost: 0, swatch: ['#4a3e36'] },
    { id: 'satgat', name: '스님 삿갓', desc: '대나무로 엮은 넓은 삿갓', cost: 0, swatch: ['#d9c08a'] },
    { id: 'dugeon', name: '두건', desc: '이마를 감싸 매듭지은 두건', cost: 50, swatch: ['#3d5a80'] },
    { id: 'julip', name: '죽립 삿갓', desc: '납작하게 엮은 푸른 대나무 삿갓', cost: 60, swatch: ['#a9b87a'] },
    { id: 'beanie', name: '털 비니', desc: '방울 달린 포근한 털모자', cost: 70, swatch: ['#c96a3a', '#f2e6cf'] },
    { id: 'yugeon', name: '선비 유건', desc: '검은 천으로 지은 선비의 관', cost: 90, swatch: ['#23252b'] },
    { id: 'gatblack', name: '전통 흑립 갓', desc: '선비의 검은 대나무 갓', cost: 100, swatch: ['#1e1c1c', '#c9a24a'] },
    { id: 'gatwhite', name: '백립 갓', desc: '맑은 옥빛 띠의 흰 갓', cost: 140, swatch: ['#e9e5da', '#7fb7a4'] },
    { id: 'hwagwan', name: '꽃 화관', desc: '들꽃을 엮어 두른 화관', cost: 160, swatch: ['#f2a3b8', '#f5d36a'] },
    { id: 'lotuscrown', name: '금빛 연꽃관', desc: '황금 연꽃잎으로 빚은 관', cost: 180, swatch: ['#e8c25a', '#c94f63'] },
    { id: 'lotus', name: '연꽃 머리장식', desc: '머리 위에 핀 작은 연꽃', cost: 150, swatch: ['#f7b6c6'] },
    { id: 'beadband', name: '염주 머리띠', desc: '둥근 염주를 두른 띠', cost: 120, swatch: ['#7a4a22'] }
  ],
  /* ── 염주 · 소품 (10종) ── */
  item: [
    { id: 'none', name: '기본', desc: '소품 없이 단정하게', cost: 0, swatch: ['#c9cdd2'] },
    { id: 'wrist', name: '손목 108염주', desc: '손목에 두른 원목 염주', cost: 0, swatch: ['#8a5a2b'] },
    { id: 'pouch', name: '복주머니', desc: '허리춤에 찬 붉은 복주머니', cost: 80, swatch: ['#c8433c', '#e8c25a'] },
    { id: 'gourd', name: '호리병', desc: '손에 든 조롱박 호리병', cost: 90, swatch: ['#c9a15a', '#8a5a2b'] },
    { id: 'fan', name: '접이식 부채', desc: '손에 든 흰 접이식 부채', cost: 100, swatch: ['#f2ead6', '#8a5a2b'] },
    { id: 'scroll', name: '두루마리', desc: '손에 든 경전 두루마리', cost: 110, swatch: ['#efe3c4', '#c8433c'] },
    { id: 'lotuslamp', name: '작은 연꽃등', desc: '손에 든 은은한 연꽃등', cost: 120, swatch: ['#ffb3c4'] },
    { id: 'mala', name: '108염주 목걸이', desc: '가슴깊이 늘어뜨린 긴 염주', cost: 130, swatch: ['#7a4a22', '#d9a24a'] },
    { id: 'moktak', name: '목탁', desc: '손에 든 나무 목탁', cost: 180, swatch: ['#7a4a22'] },
    { id: 'staff', name: '육환장', desc: '고리가 여섯 개 달린 수행 지팡이', cost: 200, swatch: ['#8a5a2b', '#e8c25a'] }
  ]
};

/* 법복 색 팔레트 (basic = 성별 기본 LOOKS 그대로) — v3.13.0: 의상별 팔레트 · trim(깃/장식) 색 */
export const ROBE_COLORS = {
  navy: { robe: 0x2e4168, dark: 0x24345a, light: 0x3c527f },
  pink: { robe: 0xe8b7b4, dark: 0xd29e9b, light: 0xf2cbc8 },
  mugwort: { robe: 0x8d9c6e, dark: 0x78875c, light: 0x9dab80 },
  ochre: { robe: 0xc79a5b, dark: 0xb0864a, light: 0xd4ac73 },
  white: { robe: 0xeef0ea, dark: 0xd7dbd2, light: 0xf7f8f4 },
  jangsam: { robe: 0x3f4a57, dark: 0x2f3843, light: 0x52606f, trim: 0xe8e4d8 },
  dopo: { robe: 0xe8e2d2, dark: 0xcfc7b2, light: 0xf2ede0, trim: 0x2e4168 },
  durumagi: { robe: 0xd9d6cf, dark: 0xbab6ad, light: 0xeceae5, trim: 0x3a3a3c },
  hanbok: { robe: 0xc94f63, dark: 0xa83b4d, light: 0xdd6f80, trim: 0xe8c36a },
  kasaya: { robe: 0x7c2f2c, dark: 0x5f211f, light: 0x96403c, trim: 0xd9b45a }
};

/* 가사 · 띠 색 팔레트 (basic = 성별 기본 LOOKS 그대로) */
export const SASH_COLORS = {
  red: { sash: 0xc8433c, emissive: 0x7a201c, belt: 0x7a2a22 },
  celadon: { sash: 0x86b3a8, emissive: 0x3d5f59, belt: 0x4f726b },
  jade: { sash: 0x4fae8b, emissive: 0x1f6048, belt: 0x2f6b53 },
  violet: { sash: 0x8a6fb8, emissive: 0x4a346e, belt: 0x563f7c }
};

export function findDecoItem(slot, id) {
  const list = DECO_ITEMS[slot];
  if (!list) return null;
  return list.find((it) => it.id === id) || null;
}

export function defaultAvatar() {
  return { robe: 'basic', sash: 'basic', hair: 'basic', hat: 'none', item: 'none', owned: [] };
}

/** 어떤 입력이 와도 안전한 아바타 값으로 맞춘다 */
export function normalizeAvatar(raw) {
  const av = defaultAvatar();
  if (!raw || typeof raw !== 'object') return av;
  for (const s of DECO_SLOTS) {
    const id = String(raw[s.key] == null ? '' : raw[s.key]);
    if (findDecoItem(s.key, id)) av[s.key] = id;
  }
  if (Array.isArray(raw.owned)) {
    const seen = new Set();
    for (const key of raw.owned) {
      const str = String(key == null ? '' : key);
      const i = str.indexOf(':');
      if (i < 0) continue;
      const slot = str.slice(0, i), id = str.slice(i + 1);
      const it = findDecoItem(slot, id);
      if (it && it.cost > 0 && !seen.has(str)) { seen.add(str); av.owned.push(str); }
    }
  }
  return av;
}

export function isDecoOwned(av, slot, id) {
  const it = findDecoItem(slot, id);
  if (!it) return false;
  if (it.cost === 0) return true;
  const a = av && Array.isArray(av.owned) ? av.owned : [];
  return a.includes(slot + ':' + id);
}

/** 겉모습이 같은지 비교하는 짧은 서명 */
export function avatarSig(av) {
  const a = normalizeAvatar(av);
  return `${a.robe}|${a.sash}|${a.hat}|${a.item}|${a.hair}`;
}

/** 실시간 동기화용 — 착용 중인 5가지만 */
export function avatarPayload(av) {
  const a = normalizeAvatar(av);
  return { robe: a.robe, sash: a.sash, hair: a.hair, hat: a.hat, item: a.item };
}

/** WebSocket 입장 쿼리용 — "navy,red,satgat,wrist,basic" (robe,sash,hat,item,hair 순 · 서버 cleanAvatarStr 와 같은 순서) */
export function avatarQuery(av) {
  const a = normalizeAvatar(av);
  return [a.robe, a.sash, a.hat, a.item, a.hair].join(',');
}
