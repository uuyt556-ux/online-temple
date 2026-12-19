/* ============================================================
   용궁사 — v3.9.0 새 기능 UI 문구 모음 (한국어 / 향후 EN 전환 대비)
   새로 추가한 야외 공양단 · 사찰 공양간 · 공동 이벤트(합동 타종 ·
   소원등 함께 띄우기 · 광장 공동 발원)의 모든 표시 문구를 한곳에 모아 두었다.
   언어 전환을 붙일 때 STRINGS.en 을 같은 키로 채우고 setLocale('en') 을 부르면 된다.
   ============================================================ */

export const STRINGS = {
  ko: {
    common: {
      close: '닫기',
      merit: '공덕'
    },
    altar: {
      name: '야외 공양단',
      prompt: '🌿 야외 공양단 · 향 · 꽃 · 차 올리기',
      eyebrow: '야외 공양단 · 향 · 꽃 · 차',
      title: '🌿 야외 공양단',
      lead: '청동 향로에 향을 피우고, 꽃병에 꽃을 올리고, 찻잔 올림대에 따뜻한 차를 올려 보세요. 올리신 공양은 공양단 위에 차례로 올라갑니다.',
      items: {
        incense: { ico: '🪔', label: '향 올리기', desc: '청동 향로에 향 세 자루를 피워 올립니다', done: '향 연기가 은은히 피어오릅니다' },
        flower: { ico: '🪷', label: '꽃 올리기', desc: '청자 꽃병에 연꽃과 국화를 올립니다', done: '꽃병에 연꽃과 국화가 환하게 피었습니다' },
        tea: { ico: '🍵', label: '차 올리기', desc: '찻잔 올림대에 따뜻한 차 한 잔을 올립니다', done: '찻잔에서 따뜻한 김이 모락모락 오릅니다' }
      },
      offerBtn: '올리기 · 공덕 +{n}',
      offerBtnFirst: '오늘 첫 공양 · 공덕 +{n}',
      todayTitle: '오늘 올린 공양',
      todayLine: '향 {incense}번 · 꽃 {flower}번 · 차 {tea}번',
      note: '공양은 무료로 올릴 수 있으며, 하루 첫 공양에 보너스 공덕이 더해집니다',
      floorNote: '가까이 다가가면 공양단을 여는 버튼이 나타납니다'
    },
    rest: {
      name: '사찰 공양간',
      prompt: '🍵 사찰 공양간 · 연잎차 · 공양 한 그릇 · 쉼터',
      eyebrow: '사찰 공양간 · 다실 · 쉼터',
      title: '🍵 사찰 공양간',
      lead: '따뜻한 다실에 앉아 연잎차를 나누고, 공양 한 그릇으로 마음을 쉬어 가세요. 강원도반이 정성껏 차를 대접합니다.',
      items: {
        tea: { ico: '🍵', label: '연잎차 마시기', desc: '연못의 연잎 향이 은은한 따뜻한 차 한 잔', done: '연잎차 한 잔을 나눕니다 — 향이 마음까지 번집니다' },
        bowl: { ico: '🍚', label: '공양 한 그릇 나누기', desc: '사찰의 정성으로 차린 공양 한 그릇', done: '공양 한 그릇을 나눕니다 — 감사한 마음으로' },
        rest: { ico: '🌿', label: '잠시 쉬어가기', desc: '툇마루에 앉아 마음을 고르고 평온 한마디', done: '잠시 쉬어갑니다' }
      },
      actBtn: '나누기 · 공덕 +{n}',
      actBtnFirst: '오늘 첫 이용 · 공덕 +{n}',
      todayTitle: '오늘 공양간에서',
      todayLine: '연잎차 {tea}잔 · 공양 {bowl}그릇 · 쉼 {rest}번',
      note: '공양간은 누구나 무료로 쉬어 갈 수 있으며, 하루 첫 이용에 보너스 공덕이 더해집니다',
      peace: [
        '한 모금 차에 마음이 고요해집니다.',
        '서두르지 않아도 괜찮습니다. 지금 이 숨이면 충분합니다.',
        '오늘 하루도 애쓰셨습니다. 잠시 쉬어 가세요.',
        '마음을 비우면 그 자리에 평안이 스며듭니다.',
        '따뜻한 차처럼, 마음도 따뜻하게 식혀 보세요.'
      ],
      floorNote: '가까이 다가가면 공양간을 여는 버튼이 나타납니다'
    },
    vow: {
      name: '광장 공동 발원',
      prompt: '🪷 광장 공동 발원 · 함께 소원을 빌어요',
      eyebrow: '광장 공동 발원 · 연꽃 발원석',
      title: '🪷 광장 공동 발원',
      lead: '앞마당의 연꽃 발원석 위에 소원을 올려 보세요. 지금 함께 모인 참배객의 발원이 광장 위에 금빛으로 떠오릅니다.',
      presets: [
        '가족 모두 건강하고 평안하길',
        '오늘 하루 감사하며 지내길',
        '소원이 이루어지길',
        '세상이 조금 더 따뜻하길'
      ],
      inputLabel: '발원 문구',
      inputPlaceholder: '예) 가족 모두 건강하고 행복하길',
      submit: '발원 올리기 · 공덕 +{n}',
      submitFirst: '오늘 첫 발원 · 공덕 +{n}',
      participantsTitle: '지금 함께 발원 중',
      participantsEmpty: '아직 혼자 발원 중입니다 — 다른 참배객이 함께하면 공동 공덕 +25',
      participantsLine: '함께 발원한 참배객 {n}명',
      note: '광장에 모인 참배객이 같은 시간(20초) 안에 함께 발원하면 공동 공덕 보너스가 더해집니다'
    },
    joint: {
      bellToast: '🔔 {nick}님이 큰 범종을 울립니다 — 함께 타종해 보세요',
      bellJoint: '🔔 합동 타종! {n}명의 소리가 하나로 크게 울립니다 · 공동 공덕 +{m}',
      bellOwnToast: '산언덕 큰 범종이 깊이 울립니다 — 한 소리에 백팔 번뇌가 가신다 합니다 🙏',
      bellCountLine: '지금 함께 타종한 참배객 {n}명',
      wishToast: '🏮 {nick}님의 소원등이 떠오릅니다',
      wishJoint: '🏮 소원등이 함께 떠오릅니다 — {n}명의 소원이 밤하늘을 밝힙니다 · 공동 공덕 +{m}',
      wishOwn: '🏮 소원등에 마음을 담아 연못 위로 띄웠습니다',
      vowToast: '🪷 {nick}님의 발원이 광장에 울려 퍼집니다',
      vowJoint: '🪷 공동 발원! {n}명의 소원이 광장에 모였습니다 · 공동 공덕 +{m}'
    },
    travel: {
      altar: '야외 공양단',
      rest: '사찰 공양간'
    }
  }
};

let locale = 'ko';

/** 이 언어의 문구 묶음 (기본 ko) */
export function T() {
  return STRINGS[locale] || STRINGS.ko;
}
export function setLocale(next) {
  if (STRINGS[next]) locale = next;
  return locale;
}
export function getLocale() { return locale; }

/** '{name}' 자리표시자 치환 */
export function fmt(str, vars) {
  return String(str == null ? '' : str).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? String(vars[k]) : m));
}
