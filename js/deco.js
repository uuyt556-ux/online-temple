/* ============================================================
   용궁사 — 아바타 꾸미기 (v3.7.0)
   법복 색 · 가사·띠 색 · 머리/모자 · 염주/소품
   - 각 부위별 기본 1~2종은 공덕 0(무료), 나머지는 공덕으로 해금
   - state.avatar = { robe, sash, hat, item, owned: ['robe:ochre', ...] }
   - 서버(Worker users.avatar) · 실시간 참배객(join/pos/hb/state)에 함께 동기화
   ============================================================ */

export const DECO_SLOTS = [
  { key: 'robe', label: '법복 색', icon: '🧥' },
  { key: 'sash', label: '가사 · 띠', icon: '🎀' },
  { key: 'hat', label: '머리 · 모자', icon: '👒' },
  { key: 'item', label: '염주 · 소품', icon: '📿' }
];

export const DECO_ITEMS = {
  robe: [
    { id: 'basic', name: '기본 법복', desc: '동자승 회색 · 동녀승 연옥색', cost: 0, swatch: ['#8b939a', '#c2d6ca'] },
    { id: 'navy', name: '남색 법복', desc: '단정한 쪽빛 승복', cost: 0, swatch: ['#2e4168'] },
    { id: 'pink', name: '연분홍 법복', desc: '봄꽃 같은 연분홍', cost: 60, swatch: ['#e8b7b4'] },
    { id: 'mugwort', name: '쑥색 법복', desc: '산사의 쑥빛', cost: 90, swatch: ['#8d9c6e'] },
    { id: 'ochre', name: '황토색 법복', desc: '따뜻한 황토빛', cost: 120, swatch: ['#c79a5b'] },
    { id: 'white', name: '흰색 법복', desc: '맑고 정갈한 백의', cost: 160, swatch: ['#eef0ea'] }
  ],
  sash: [
    { id: 'basic', name: '기본 가사', desc: '동자승 황금 · 동녀승 연분홍', cost: 0, swatch: ['#d9a24a', '#ecb3ad'] },
    { id: 'red', name: '홍색 가사', desc: '가사(袈裟)의 붉은빛', cost: 0, swatch: ['#c8433c'] },
    { id: 'celadon', name: '청자색 가사', desc: '고요한 청자빛', cost: 60, swatch: ['#86b3a8'] },
    { id: 'jade', name: '비취색 가사', desc: '옥처럼 맑은 비취', cost: 100, swatch: ['#4fae8b'] },
    { id: 'violet', name: '보라색 가사', desc: '단정한 보랏빛', cost: 130, swatch: ['#8a6fb8'] }
  ],
  hat: [
    { id: 'none', name: '맨머리', desc: '단정한 동자승 머리', cost: 0, swatch: ['#4a3e36'] },
    { id: 'satgat', name: '스님 삿갓', desc: '대나무로 엮은 넓은 삿갓', cost: 0, swatch: ['#d9c08a'] },
    { id: 'lotus', name: '연꽃 머리장식', desc: '머리 위에 핀 작은 연꽃', cost: 150, swatch: ['#f7b6c6'] },
    { id: 'beadband', name: '염주 머리띠', desc: '둥근 염주를 두른 띠', cost: 120, swatch: ['#7a4a22'] }
  ],
  item: [
    { id: 'none', name: '기본', desc: '소품 없이 단정하게', cost: 0, swatch: ['#c9cdd2'] },
    { id: 'wrist', name: '손목 108염주', desc: '손목에 두른 원목 염주', cost: 0, swatch: ['#8a5a2b'] },
    { id: 'lotuslamp', name: '작은 연꽃등', desc: '손에 든 은은한 연꽃등', cost: 120, swatch: ['#ffb3c4'] },
    { id: 'moktak', name: '목탁', desc: '손에 든 나무 목탁', cost: 180, swatch: ['#7a4a22'] }
  ]
};

/* 법복 색 팔레트 (basic = 성별 기본 LOOKS 그대로) */
export const ROBE_COLORS = {
  navy: { robe: 0x2e4168, dark: 0x24345a, light: 0x3c527f },
  pink: { robe: 0xe8b7b4, dark: 0xd29e9b, light: 0xf2cbc8 },
  mugwort: { robe: 0x8d9c6e, dark: 0x78875c, light: 0x9dab80 },
  ochre: { robe: 0xc79a5b, dark: 0xb0864a, light: 0xd4ac73 },
  white: { robe: 0xeef0ea, dark: 0xd7dbd2, light: 0xf7f8f4 }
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
  return { robe: 'basic', sash: 'basic', hat: 'none', item: 'none', owned: [] };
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
  return `${a.robe}|${a.sash}|${a.hat}|${a.item}`;
}

/** 실시간 동기화용 — 착용 중인 4가지만 */
export function avatarPayload(av) {
  const a = normalizeAvatar(av);
  return { robe: a.robe, sash: a.sash, hat: a.hat, item: a.item };
}

/** WebSocket 입장 쿼리용 — "navy,red,satgat,wrist" */
export function avatarQuery(av) {
  const a = normalizeAvatar(av);
  return [a.robe, a.sash, a.hat, a.item].join(',');
}
