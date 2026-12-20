/* ============================================================
   온라인 사찰 — 데이터 (연등 종류 · 법문 · 문구)
   ============================================================ */

export const LANTERN_TYPES = {
  white: {
    label: '백련 소원등', short: '백련', hint: '맑은 마음',
    labelEn: 'White Lotus Lantern', shortEn: 'White', hintEn: 'Pure heart',
    css: '#ffe3ee', css2: '#ffffff',
    body: 0xffe6ee, emissive: 0xffc7dc, glow: 0xffe2ee, petal: 0xffffff, tassel: 0xd0658f
  },
  pink: {
    label: '홍련 소원등', short: '홍련', hint: '따뜻한 축원',
    labelEn: 'Red Lotus Lantern', shortEn: 'Red', hintEn: 'Warm blessing',
    css: '#ff8db8', css2: '#ffd0e0',
    body: 0xff5e99, emissive: 0xf23f84, glow: 0xff9cc4, petal: 0xffdbe8, tassel: 0xc9436f
  },
  gold: {
    label: '금련 소원등', short: '금련', hint: '빛나는 소망',
    labelEn: 'Golden Lotus Lantern', shortEn: 'Gold', hintEn: 'Radiant hope',
    css: '#ffc64d', css2: '#ffe9a8',
    body: 0xffb233, emissive: 0xf3940c, glow: 0xffd780, petal: 0xfff0c2, tassel: 0xc9861a
  },
  blue: {
    label: '청련 소원등', short: '청련', hint: '고요한 평안',
    labelEn: 'Blue Lotus Lantern', shortEn: 'Blue', hintEn: 'Calm peace',
    css: '#7fb4f4', css2: '#d6e7ff',
    body: 0x6aa4f0, emissive: 0x3f7ee0, glow: 0x9cc8ff, petal: 0xddeaff, tassel: 0x3a67b0
  }
};
/** 언어별 연등 표기 (ko/en) */
export function lanternLabel(t, loc) { return loc === 'en' ? (t.labelEn || t.label) : t.label; }
export function lanternShort(t, loc) { return loc === 'en' ? (t.shortEn || t.short) : t.short; }
export function lanternHint(t, loc) { return loc === 'en' ? (t.hintEn || t.hint) : t.hint; }
export const TYPE_ORDER = ['white', 'pink', 'gold', 'blue'];

export const QUOTES = [
  { t: '마음이 고요하면 세상도 고요하다. 흔들리는 것은 늘 마음이지 세상이 아니다.', s: '법구경' },
  { t: '一切唯心造 — 모든 것은 마음이 짓는다. 마음을 다스리면 세상이 달라진다.', s: '화엄경' },
  { t: '색즉시공 공즉시색. 있는 그대로 보면 붙잡을 것도 버릴 것도 없다.', s: '반야심경' },
  { t: '과거를 좇지 말고 미래를 동경하지 말라. 지금 이 순간이 가장 소중하다.', s: '법구경' },
  { t: '만족할 줄 아는 사람이 가장 부유한 사람이다.', s: '법구경' },
  { t: '미워하는 마음은 뜨거운 숯을 쥐고 있는 것과 같다. 나부터 데인다.', s: '전해 오는 말' },
  { t: '한 생각 돌이키면 바로 피안이다. 어두운 마음도 돌아서면 밝아진다.', s: '화엄경' },
  { t: '밥을 먹을 때는 밥을 먹고, 잠을 잘 때는 잠을 자라. 그리하면 온 세상이 평안하다.', s: '조주 선사' },
  { t: '산은 산이요 물은 물이요. 있는 그대로의 나를 인정하는 데서 평안이 시작된다.', s: '성철 스님' },
  { t: '무소유란 아무것도 갖지 않는 것이 아니라 불필요한 것을 갖지 않는 것이다.', s: '법정 스님' },
  { t: '인연이 있으면 만나고 인연이 다하면 떠난다. 오는 사람 붙잡지 말고 가는 사람 잡지 말라.', s: '전해 오는 말' },
  { t: '지금 나에게 일어나는 어려움은 나를 단단하게 만드는 스승이다.', s: '선사 어록' },
  { t: '진흙 속에서 피어난 연꽃처럼, 어려움 속에서 마음의 향기가 피어난다.', s: '화엄경' },
  { t: '비우면 채워진다. 빈 그릇이 더 많은 것을 담을 수 있다.', s: '선사 어록' },
  { t: '남을 탓하기 전에 내 마음을 한 번 돌아보라. 거기서 다툼이 끝난다.', s: '법구경' },
  { t: '작은 선행 하나가 세상을 밝힌다. 오늘 누군가에게 한 번 웃어 주라.', s: '전해 오는 말' },
  { t: '한 송이 꽃을 보면 온 세상이 보인다. 작은 것에 감사하는 마음이 큰 복을 부른다.', s: '선사 어록' },
  { t: '걱정은 아직 오지 않은 일을 미리 겪는 일이다. 지금 숨을 한 번 깊이 쉬어라.', s: '전해 오는 말' },
  { t: '화가 날 때는 세 번 숨을 쉬고 세 걸음 걸어라. 마음이 한 걸음 물러나면 길이 보인다.', s: '전해 오는 말' },
  { t: '내가 누군가를 봐 주는 만큼 내 세상도 넓어진다.', s: '법구경' },
  { t: '오늘 할 수 있는 일을 내일로 미루지 말라. 오늘의 한 걸음이 내일의 길이 된다.', s: '전해 오는 말' },
  { t: '염불 한 소리에 만 가지 근심이 사라지고, 합장 한 번에 마음이 가벼워진다.', s: '전해 오는 말' },
  { t: '고요한 곳에 있으면 마음이 맑아지고, 맑은 마음은 사물을 바르게 본다.', s: '법구경' },
  { t: '기쁨도 슬픔도 지나간다. 그래서 오늘은 조금 더 다정해도 괜찮다.', s: '전해 오는 말' }
];

export const MALA_HEARTS = [
  '백여덟 번의 마음이 모여 오늘 하루를 환히 밝혔습니다.',
  '한 알 한 알 내려놓으니 마음자리가 조금 비었습니다.',
  '염주를 놓을 때, 잡고 있던 걱정도 함께 놓아보세요.',
  '오늘의 정성이 가족의 평안으로 이어지기를 바랍니다.',
  '백여덟 번의 소리 끝에, 고요가 남았습니다.'
];

export const HAPJANG_MSGS = [
  '합장하셨습니다. 마음이 고요해집니다.',
  '두 손을 모으니 마음도 모입니다.',
  '잠시 숨을 고르고 다시 나아가세요.'
];
export const BOW_MSGS = [
  '삼배를 올렸습니다. 한 배의 정성이 쌓였습니다.',
  '몸을 낮추니 마음이 가벼워집니다.',
  '부처님께 마음을 올렸습니다.'
];

export const BADGE_LABEL = {
  hapjang1: '첫 합장',
  bow1: '첫 절',
  goal: '오늘 목표 달성',
  mala108: '108 염주 완주',
  lantern: '첫 연등',
  candle: '첫 촛불',
  donate: '첫 불전'
};

export const WEIGHT_MESSAGES = {
  bell: '범종이 깊이 울립니다 — 일체중생이 고통을 여의기를 🙏',
  defaultLantern: '은은히 빛나는 기본 연등입니다. 소원을 담은 연등을 직접 달아 보세요.',
  defaultCandle: '부처님 앞을 환히 밝히는 기본 등불입니다.'
};

/* ── 용궁사 — 사찰 이름 · 염불 트랙 · 성별/닉네임 ── */
export const TEMPLE_NAME = '용궁사';
export const TEMPLE_TAGLINE = '소원이 이루어지는 절';
export const TEMPLE_FULL = `${TEMPLE_NAME} — ${TEMPLE_TAGLINE}`;

export const CHANT_TRACKS = {
  banya: { label: '반야심경', labelEn: 'Heart Sutra', file: './assets/audio/banya.mp3?v=3.2.0', hint: '스님 염불 독송 · 목탁 장단 · 약 1분 34초', hintEn: 'Monastic chanting with moktak · about 1 min 34 sec' },
  cheonsu: { label: '산사 염불', labelEn: 'Mountain Temple Chant', file: './assets/audio/cheonsu.mp3?v=3.2.0', hint: '법당 염불·목탁·새소리 · 약 1분 29초', hintEn: 'Temple chanting, moktak and birdsong · about 1 min 29 sec' },
  off: { label: '끄기', labelEn: 'Off', file: null, hint: '염불 없이 산새·바람·계곡물소리만', hintEn: 'Only birdsong, wind and stream' }
};
export const CHANT_ORDER = ['banya', 'cheonsu', 'off'];

export const NICKNAME_PRESETS = ['느긋한 구름', '푸른 솔잎', '고요한 물결', '연꽃마음', '맑은 하늘', '느린 발걸음'];
export const NICKNAME_PRESETS_EN = ['Easygoing Cloud', 'Blue Pine Needle', 'Still Ripple', 'Lotus Heart', 'Clear Sky', 'Slow Steps'];

export const GENDER_LABEL = { male: '남자', female: '여자' };
export const GENDER_LABEL_EN = { male: 'Male', female: 'Female' };

/** 대웅전 안팎을 함께 수행하는 도반(참배객) 이름 */
export const DEVOTEE_NAMES = [
  '푸른 솔잎', '느린 발걸음', '연꽃마음', '고요한 물결', '맑은 하늘',
  '은은한 향', '달빛소리', '새벽이슬', '한낮햇살', '조용한 바람', '산그늘', '연잎바람',
  '산새소리', '솔바람', '맑은 연못', '해질녘',
  '연꽃바람', '바다마음', '노을빛', '등대지기', '동해바람',
  '산언덕 바람', '약사광명', '맑은 샘물', '해넘이', '법당지기', '보리수 그늘'
];
export const DEVOTEE_NAMES_EN = [
  'Blue Pine Needle', 'Slow Steps', 'Lotus Heart', 'Still Ripple', 'Clear Sky',
  'Faint Incense', 'Moonlight Sound', 'Dawn Dew', 'Midday Sun', 'Quiet Wind', 'Mountain Shade', 'Lotus Leaf Breeze',
  'Mountain Birdsong', 'Pine Breeze', 'Clear Pond', 'Dusk Light',
  'Lotus Breeze', 'Ocean Heart', 'Sunset Glow', 'Lighthouse Keeper', 'East Sea Wind',
  'Hilltop Breeze', 'Medicine Light', 'Clear Spring', 'Sunset Ridge', 'Hall Keeper', 'Bodhi Shade'
];

export const DEVOTEE_GREETINGS = [
  '{name}님이 합장으로 인사했어요',
  '{name}님이 삼배를 올리고 있어요',
  '{name}님이 조용히 염불하고 있어요',
  '{name}님이 방석에 앉아 마음을 가다듬어요'
];
export const DEVOTEE_GREETINGS_EN = [
  '{name} greeted you with joined palms',
  '{name} is offering three bows',
  '{name} is chanting quietly',
  '{name} sits on a cushion, settling the mind'
];

/** v3.4.0 이벤트 스팟 — 행운의 소원 연못(동전 던지기) 오늘의 덕담 */
export const POND_LUCK = [
  '동전이 연못에 풍덩 — 오늘 하루 행운이 잔잔히 번져 갑니다',
  '반짝이는 동전 하나에 소원 하나 — 이루어질 날이 머지않았습니다',
  '연못 물결이 둥글게 퍼지듯, 기쁜 일도 둥글게 퍼져 갑니다',
  '한 닢의 동전이 연못에 닿았습니다 — 마음이 가벼워지는 하루 되세요',
  '용궁의 연못이 소원을 받아 안았습니다 — 좋은 기운이 함께합니다',
  '동전이 가라앉은 자리에서 행운이 솟아오릅니다',
  '오늘의 덕담 — 서두르지 않아도 좋은 일은 제때에 옵니다',
  '오늘의 덕담 — 작은 정성이 큰 복을 부릅니다',
  '연못의 거북이 고개를 끄덕였습니다 — 소원이 잘 전해졌어요',
  '복주머니가 살짝 흔들렸습니다 — 오늘은 뜻밖의 기쁨이 있습니다',
  '물결 위로 해돋이 같던 마음 — 오늘도 고운 하루 보내세요',
  '소원을 담은 동전이 반짝 — 마음먹은 일이 이루어질 것입니다'
];

/** v3.4.3 — 12지신 광장 · 십이지신 수호 의미 · 오늘의 덕담/운세 */
export const ZODIAC_SIGNS = [
  { key: 'rat', hanja: '子', branch: '자', animal: '쥐', label: '쥐띠', emoji: '🐭',
    guardian: '부지런함과 재복을 부르는 수호신',
    wish: '작은 씨앗 하나를 심는 마음이 큰 복을 불러옵니다. 오늘은 미루던 일을 하나만 시작해 보세요.',
    fortunes: [
      '오늘은 부지런한 한 걸음이 복을 부릅니다 — 작은 일부터 차곡차곡 챙겨 보세요.',
      '알뜰한 지혜가 빛나는 날 — 아끼는 마음이 뜻밖의 여유를 가져옵니다.',
      '먼저 손을 내미는 정성이 인연을 불러옵니다. 오늘의 작은 친절이 복씨앗이 됩니다.'
    ] },
  { key: 'ox', hanja: '丑', branch: '축', animal: '소', label: '소띠', emoji: '🐮',
    guardian: '근면과 성실, 꾸준함을 지키는 수호신',
    wish: '느려도 멈추지 않는 걸음이 가장 멀리 갑니다. 오늘 한 걸음만 더 내디뎌 보세요.',
    fortunes: [
      '묵묵히 쌓아 온 것이 드디어 인정받는 날 — 서두르지 않아도 빛이 납니다.',
      '우직한 성실함이 최고의 무기입니다. 오늘은 해야 할 일을 순서대로 하나씩.',
      '참고 기다리는 마음이 좋은 소식을 데려옵니다. 저녁에는 몸을 따뜻이 쉬게 해 주세요.'
    ] },
  { key: 'tiger', hanja: '寅', branch: '인', animal: '호랑이', label: '호랑이띠', emoji: '🐯',
    guardian: '용기와 기개, 액운을 물리치는 수호신',
    wish: '산군의 기운이 함께합니다. 두려워했던 그 일에 오늘 용기 내어 도전해 보세요.',
    fortunes: [
      '호랑이 기운이 오르는 날 — 결단이 필요한 일은 오전에 해치우면 길합니다.',
      '당당한 태도가 귀인의 눈에 띕니다. 오늘은 자신을 조금 더 믿어 보세요.',
      '나쁜 기운은 물러가고 좋은 기운만 가득합니다 — 당신의 무대는 바로 여기입니다.'
    ] },
  { key: 'rabbit', hanja: '卯', branch: '묘', animal: '토끼', label: '토끼띠', emoji: '🐰',
    guardian: '지혜와 평안, 복을 나르는 수호신',
    wish: '달의 기운이 마음을 부드럽게 감쌉니다. 조급함을 내려놓으면 길이 보입니다.',
    fortunes: [
      '귀를 쫑긋 세우면 좋은 소식이 들려옵니다 — 오늘은 경청이 행운의 열쇠입니다.',
      '부드러움이 강함을 이기는 날 — 다정한 한마디가 관계를 살립니다.',
      '발걸음을 가볍게 하면 좋은 인연을 만납니다. 산책길에서 기쁨을 발견해요.'
    ] },
  { key: 'dragon', hanja: '辰', branch: '진', animal: '용', label: '용띠', emoji: '🐲',
    guardian: '기운과 성취, 바람과 비를 다스리는 수호신',
    wish: '용궁의 주인이 함께합니다. 큰 뜻을 세우면 하늘 문이 열릴 것입니다.',
    fortunes: [
      '비구름이 길을 열 듯, 막혀 있던 일이 시원하게 풀립니다 — 큰일은 오늘 도전해 보세요.',
      '용의 기운이 솟구치는 날 — 자신감이 곧 운을 부릅니다.',
      '높이 나는 자는 바람을 탑니다. 오늘의 선택이 한 해의 물줄기를 바꿉니다.'
    ] },
  { key: 'snake', hanja: '巳', branch: '사', animal: '뱀', label: '뱀띠', emoji: '🐍',
    guardian: '지혜와 재생, 오래 사는 복을 지키는 수호신',
    wish: '겉옷을 벗고 새로 태어나듯, 오래된 걱정은 오늘 내려놓아 보세요.',
    fortunes: [
      '지혜가 샘솟는 날 — 꼼꼼한 판단이 손실을 막고 이득을 부릅니다.',
      '때를 기다릴 줄 아는 인내가 열매를 맺습니다. 오늘은 서둘지 않아도 좋습니다.',
      '낡은 것을 정리하면 새 기운이 들어옵니다. 오늘 하나만 버려 보세요.'
    ] },
  { key: 'horse', hanja: '午', branch: '오', animal: '말', label: '말띠', emoji: '🐴',
    guardian: '열정과 도약, 길을 여는 수호신',
    wish: '말발굽 소리가 멀리 퍼지듯, 당신의 열정이 세상에 닿을 것입니다.',
    fortunes: [
      '발걸음이 빠른 날 — 미뤄 둔 연락이나 제안에 좋은 답이 옵니다.',
      '열정이 통하는 날 — 하고 싶은 일이라면 오늘 먼저 나서 보세요.',
      '길이 열리고 바람이 돕습니다. 멀리 가는 일정·여행에 좋은 기운입니다.'
    ] },
  { key: 'sheep', hanja: '未', branch: '미', animal: '양', label: '양띠', emoji: '🐑',
    guardian: '온화와 화목, 풍요를 나누는 수호신',
    wish: '온화한 마음이 사람을 모읍니다. 오늘은 가족과 도반에게 먼저 따뜻하게 말해 보세요.',
    fortunes: [
      '화목한 기운이 가득한 날 — 함께하는 자리에 복이 모입니다.',
      '넉넉한 마음이 넉넉한 하루를 만듭니다. 나눌수록 커지는 것이 복입니다.',
      '온화한 미소가 귀인을 부릅니다 — 오늘은 다투지 않는 것이 이기는 길입니다.'
    ] },
  { key: 'monkey', hanja: '申', branch: '신', animal: '원숭이', label: '원숭이띠', emoji: '🐵',
    guardian: '재치와 총명, 기회를 잡는 수호신',
    wish: '재치는 기회를 부르는 그물과 같습니다. 오늘은 머리를 굴려 좋은 길을 찾아보세요.',
    fortunes: [
      '재치 있는 아이디어가 빛나는 날 — 예상 밖의 해법이 문제를 단번에 풉니다.',
      '인간관계 속에 기회가 숨겨져 있습니다. 오늘의 대화를 놓치지 마세요.',
      '빠른 판단이 행운을 잡습니다. 망설이면 기회가 지나갑니다 — 오늘 바로 시도해요.'
    ] },
  { key: 'rooster', hanja: '酉', branch: '유', animal: '닭', label: '닭띠', emoji: '🐔',
    guardian: '근면과 새벽, 사람을 깨우는 수호신',
    wish: '새벽 첫 울음이 어둠을 밀어내듯, 오늘 당신의 한마디가 누군가의 하루를 밝힙니다.',
    fortunes: [
      '부지런한 하루가 복을 부릅니다 — 아침 일찍 시작하면 하루가 길어집니다.',
      '새로운 소식을 전하기 좋은 날 — 먼저 알리는 사람이 기회를 잡습니다.',
      '맵시를 내는 날 — 단정한 옷차림과 말투가 신뢰를 더합니다.'
    ] },
  { key: 'dog', hanja: '戌', branch: '술', animal: '개', label: '개띠', emoji: '🐶',
    guardian: '충직과 수호, 문을 지키는 수호신',
    wish: '진심은 사람을 움직입니다. 오늘은 한 사람을 끝까지 믿고 곁을 지켜 보세요.',
    fortunes: [
      '의리를 지키면 큰 신뢰로 돌아오는 날 — 약속을 지키는 것이 행운의 열쇠입니다.',
      '충직한 마음이 귀한 인연을 지켜 줍니다. 오늘은 곁을 살뜰히 챙겨 보세요.',
      '집안과 마음의 문을 잘 잠그면 평안합니다 — 어수선한 일은 오늘 정리해 두세요.'
    ] },
  { key: 'pig', hanja: '亥', branch: '해', animal: '돼지', label: '돼지띠', emoji: '🐷',
    guardian: '복과 넉넉함, 풍요를 부르는 수호신',
    wish: '복돼지가 웃는 날입니다. 베풀고 나누는 만큼 복이 더 크게 돌아옵니다.',
    fortunes: [
      '복이 굴러 들어오는 날 — 맛있는 것을 나누면 기쁨이 두 배가 됩니다.',
      '너그러운 마음이 재물과 사람을 모두 모읍니다. 오늘은 크게 웃어 보세요.',
      '먹고 마시고 나누는 자리에 행운이 따릅니다 — 소소한 잔치가 복을 부릅니다.'
    ] }
];

/** v3.4.0 이벤트 스팟 — 용궁 해돋이 전망 포토존 기념 한마디 */
export const PHOTO_LINES = [
  '동해 바다와 용궁사 전경이 한눈에 들어옵니다 — 잠시 숨을 고르세요',
  '파도와 법당이 한 화면에 — 이 순간을 마음에 담아 두세요',
  '산언덕에서 내려다보는 용궁사, 오늘 가장 고요한 풍경입니다',
  '해돋이의 기운이 먼 바다에서부터 불어옵니다',
  '두 다리와 대웅전 전경 — 걸어온 길이 모두 보입니다'
];

/** v3.5.0 치유의 공원 — 대불 참배 · 치유 기도 메시지 */
export const HEAL_PRAY_LINES = [
  '대불께 마음을 올렸습니다. 지친 마음에 잔잔한 평안이 스며듭니다 — 오늘도 수고 많으셨어요',
  '연꽃 연못 위 연민의 눈빛이 내려다봅니다 — 걱정은 잠시 내려놓고 숨을 깊이 쉬어 보세요',
  '무거운 마음도 대불 앞에서는 가볍게 내려놓을 수 있습니다. 당신의 오늘을 축원합니다',
  '고요한 연못 물결처럼 마음도 고요해집니다 — 소원이 따뜻이 이루어지기를',
  '오늘 하루 애쓴 몸과 마음을 위해 잠시 멈춰 섰습니다 — 편안함이 함께하길 바랍니다',
  '대불의 빛이 당신과 가족의 앞길을 밝혀 주시기를 함께 발원합니다',
  '한 번의 참배로 마음의 등불이 환해집니다 — 고마운 마음을 잊지 마세요',
  '근엄한 대불이 온 세상의 근심을 대신 안아 주시옵니다 — 마음 편히 걸어가세요'
];

/** v3.5.0 치유의 공원 — 소원 연꽃 띄우기 메시지 */
export const WISH_LOTUS_LINES = [
  '연꽃 한 송이가 연못을 따라 천천히 떠갑니다 — 소원도 그렇게 이루어집니다',
  '분홍 연꽃이 물결 위로 흩날려 갑니다 — 오늘의 바람이 당신 편입니다',
  '연꽃이 잔잔한 물결을 밀며 흘러갑니다 — 마음에 맑은 향기가 퍼집니다',
  '연못 위로 소원 연꽃이 반짝입니다 — 정성 어린 마음이 잘 전해졌어요',
  '한 송이 연꽃에 소망 하나를 실어 보냈습니다 — 좋은 소식이 곧 닿을 거예요',
  '연꽃이 연못 중심을 향해 흘러갑니다 — 바라는 일이 차츰 가까워집니다',
  '물결이 연꽃을 반기듯 둥글게 퍼집니다 — 기쁜 일도 둥글게 퍼져 갑니다',
  '소원 연꽃이 대불의 연못에 머뭅니다 — 오늘 하루 고운 마음으로 보내세요'
];

/** v3.14.0 치유의 정자 — 관불의식(욕불) 축원 메시지 */
export const ABLUTION_LINES = [
  '감로수가 아기 부처님을 씻겨 드립니다 — 타고난 이치가 맑아지고 마음이 새롭습니다',
  '연꽃 수반에 맑은 물이 번집니다 — 오늘 하루도 맑고 깨끗하게 살아가길 발원합니다',
  '태어나신 부처님께 감로수를 올렸습니다 — 당신의 소원도 맑게 피어나길',
  '한 국자 감로수에 마음의 티끌이 씻겨 내려갑니다 — 가벼운 마음으로 걸어가세요',
  '아기 부처님이 환하게 미소 짓습니다 — 기쁜 일이 곧 찾아옵니다',
  '천상천하 유아독존 — 나 자신을 소중히 여기는 하루가 되길 바랍니다',
  '수반 물결에 금빛 두광이 번집니다 — 당신과 가족의 평안을 축원합니다',
  '목욕하신 부처님처럼 오늘은 몸과 마음을 깨끗이 씻어 내세요 — 정성 가득한 인사였습니다'
];

/** v3.5.0 치유의 공원 — 인연의 쉼터 · 오늘의 치유 한마디 */
export const HEALING_WORDS = [
  '바쁜 하루일수록 한 번쯤은 하늘을 올려다보세요. 구름은 언제나 천천히 흘러갑니다.',
  '당신의 걸음이 느려도 괜찮습니다. 꽃은 저마다의 때에 피니까요.',
  '지친 마음에는 따뜻한 차 한 잔과 깊은 숨 한 번이 좋은 약이 됩니다.',
  '누군가를 위한 마음만큼 나를 위한 마음도 소중히 챙겨 주세요.',
  '오늘 해낸 작은 일 하나를 스스로 칭찬해 주세요. 그것이 내일의 힘이 됩니다.',
  '마음이 흔들릴 때는 연못 물결을 보세요. 잔잔해지면 모든 것이 비쳐 보입니다.',
  '기대지 않아도 좋은 하루는 옵니다. 준비된 마음에 기쁨은 머물러 줍니다.',
  '힘들었던 일은 흘려보내고, 좋았던 일은 오래 간직하세요.',
  '당신이 오늘 건넨 다정한 한마디가 누군가의 하루를 밝혔을지도 모릅니다.',
  '숨을 고르면 길이 보입니다. 서두르지 않는 것도 용기입니다.',
  '누구에게나 봄은 옵니다. 겨울이 길수록 꽃은 더 향기롭습니다.',
  '잘 쉬는 것도 잘 사는 일입니다. 오늘은 스스로에게 너그러워져 보세요.',
  '고맙다는 말 한마디가 하루를 따뜻하게 데웁니다. 가까운 이에게 전해 보세요.',
  '마음의 짐을 조금 내려놓으면 두 손이 가벼워집니다.',
  '오늘의 당신도 충분히 애쓰고 있습니다. 조금 천천히 가도 괜찮아요.',
  '인연은 바람처럼 옵니다. 오늘 마주친 사람에게 좋은 기운을 나눠 주세요.'
];

/* ============================================================
   v3.10.0 — English (EN) 번역 묶음
   한국어 원본과 같은 순서·같은 키를 가진다. game.js 에서 getLocale()==='en' 일 때 사용.
   ============================================================ */
export const QUOTES_EN = [
  { t: 'When the mind is still, the world is still. It is always the mind that wavers, never the world.', s: 'Dhammapada' },
  { t: 'All things are made by the mind. When the mind is tamed, the world changes.', s: 'Avatamsaka Sutra' },
  { t: 'Form is emptiness, emptiness is form. Seeing things as they are, there is nothing to grasp and nothing to discard.', s: 'Heart Sutra' },
  { t: 'Do not chase the past or long for the future. This very moment is the most precious.', s: 'Dhammapada' },
  { t: 'The one who knows contentment is the wealthiest of all.', s: 'Dhammapada' },
  { t: 'A mind that hates is like holding a hot coal — you are the first to be burned.', s: 'Traditional saying' },
  { t: 'One turn of thought and you reach the other shore. Even a darkened mind brightens when it turns.', s: 'Avatamsaka Sutra' },
  { t: 'When eating, just eat. When sleeping, just sleep. Then the whole world is at peace.', s: 'Zen Master Joshu' },
  { t: 'Mountain is mountain, water is water. Peace begins when you accept yourself just as you are.', s: 'Seongcheol Sunim' },
  { t: 'Non-possession is not owning nothing; it is not owning what is unnecessary.', s: 'Beopjeong Sunim' },
  { t: 'When conditions meet, we meet; when they end, we part. Do not cling to those who come or chase those who go.', s: 'Traditional saying' },
  { t: 'The hardship before me now is the teacher that makes me stronger.', s: 'Zen saying' },
  { t: 'Like a lotus blooming from the mud, the fragrance of the mind rises out of hardship.', s: 'Avatamsaka Sutra' },
  { t: 'Empty it, and it fills. An empty bowl can hold far more.', s: 'Zen saying' },
  { t: 'Before blaming others, look once into your own mind. There the quarrel ends.', s: 'Dhammapada' },
  { t: 'One small good deed lights the world. Smile at someone today.', s: 'Traditional saying' },
  { t: 'See one flower and you see the whole world. Gratitude for small things brings great fortune.', s: 'Zen saying' },
  { t: 'Worry is borrowing tomorrow\'s trouble. Take one deep breath right now.', s: 'Traditional saying' },
  { t: 'When anger rises, breathe three times and take three steps. When the mind steps back, the path appears.', s: 'Traditional saying' },
  { t: 'The more I care to notice others, the wider my world becomes.', s: 'Dhammapada' },
  { t: 'Do not put off until tomorrow what you can do today. One step today becomes tomorrow\'s road.', s: 'Traditional saying' },
  { t: 'One chant clears ten thousand worries; one joined palms lightens the heart.', s: 'Traditional saying' },
  { t: 'In a quiet place the mind clears, and a clear mind sees things rightly.', s: 'Dhammapada' },
  { t: 'Joy and sorrow both pass. So today, it is fine to be a little gentler.', s: 'Traditional saying' }
];

export const MALA_HEARTS_EN = [
  'One hundred and eight mindful hearts have brightened your day.',
  'Letting each bead fall, the heart found a little more room.',
  'As you set down the beads, try setting down the worry you were holding.',
  'May today\'s sincerity carry peace to your family.',
  'At the end of one hundred and eight sounds, stillness remains.'
];

export const HAPJANG_MSGS_EN = [
  'You have joined your palms. The mind grows still.',
  'Bringing two hands together gathers the mind too.',
  'Take a breath and walk on with a lighter heart.'
];
export const BOW_MSGS_EN = [
  'Three bows offered. Each one adds to your sincerity.',
  'Bowing low, the heart grows light.',
  'You have offered your heart to the Buddha.'
];

export const BADGE_LABEL_EN = {
  hapjang1: 'First Palms',
  bow1: 'First Bow',
  goal: 'Daily Goal Complete',
  mala108: '108 Beads Complete',
  lantern: 'First Lantern',
  candle: 'First Candle',
  donate: 'First Offering'
};

export const WEIGHT_MESSAGES_EN = {
  bell: 'The temple bell rings deep — may all beings be free from suffering 🙏',
  defaultLantern: 'A softly glowing temple lantern. Hang one with your own wish.',
  defaultCandle: 'A simple lamp lighting the Buddha\'s altar.'
};

export const POND_LUCK_EN = [
  'The coin splashes into the pond — today\'s luck spreads in gentle ripples',
  'One shining coin, one wish — the day it comes true is not far off',
  'As the ripples circle outward, good news circles outward too',
  'A single coin touches the pond — may your heart feel lighter today',
  'The Dragon Palace pond has received your wish — good energy is with you',
  'Where the coin sank, good fortune rises',
  'Today\'s blessing — good things come in their own time, no need to hurry',
  'Today\'s blessing — small sincerity brings great fortune',
  'The pond\'s turtle nodded its head — your wish was delivered well',
  'The lucky pouch gave a little shake — a pleasant surprise awaits today',
  'A sunrise heart upon the water — have a beautiful day today',
  'A wish-carrying coin gleams — what you set your heart on will come to pass'
];

export const ZODIAC_SIGNS_EN = [
  { key: 'rat', hanja: '子', branch: 'Hour of the Rat', animal: 'Rat', label: 'Rat', emoji: '🐭',
    guardian: 'Guardian of diligence and wealth',
    wish: 'Planting even one small seed calls in great fortune. Start just one thing you have been putting off today.',
    fortunes: [
      'A diligent step brings luck today — gather small things up one by one.',
      'Thrifty wisdom shines today — saving brings unexpected ease.',
      'Reaching out first draws good connections. Today\'s small kindness becomes a seed of fortune.'
    ] },
  { key: 'ox', hanja: '丑', branch: 'Hour of the Ox', animal: 'Ox', label: 'Ox', emoji: '🐮',
    guardian: 'Guardian of diligence, sincerity and perseverance',
    wish: 'The step that does not stop, however slow, goes farthest. Take just one more step today.',
    fortunes: [
      'Quiet, steady work is finally recognized today — no need to rush, your light shows.',
      'Steadfast sincerity is your strongest tool. Take today\'s tasks one at a time, in order.',
      'Patience brings good news. Let your body rest warmly this evening.'
    ] },
  { key: 'tiger', hanja: '寅', branch: 'Hour of the Tiger', animal: 'Tiger', label: 'Tiger', emoji: '🐯',
    guardian: 'Guardian of courage and valor who wards off ill fortune',
    wish: 'The spirit of the mountain lord is with you. Take courage today and try what you have been afraid of.',
    fortunes: [
      'Tiger energy rises today — anything needing a decision goes well if done in the morning.',
      'A confident bearing catches a benefactor\'s eye. Believe in yourself a little more today.',
      'Bad energy withdraws and only good remains — this is your stage, right here.'
    ] },
  { key: 'rabbit', hanja: '卯', branch: 'Hour of the Rabbit', animal: 'Rabbit', label: 'Rabbit', emoji: '🐰',
    guardian: 'Guardian of wisdom, peace and good fortune',
    wish: 'The moon\'s gentle energy wraps around your heart. Let go of haste and the path appears.',
    fortunes: [
      'Prick up your ears and good news arrives — listening is today\'s key to luck.',
      'Gentleness overcomes strength today — one kind word revives a relationship.',
      'Light steps bring good company. You will find joy on a walk today.'
    ] },
  { key: 'dragon', hanja: '辰', branch: 'Hour of the Dragon', animal: 'Dragon', label: 'Dragon', emoji: '🐲',
    guardian: 'Guardian of vitality and achievement who rules wind and rain',
    wish: 'The lord of the Dragon Palace is with you. Set a high aim and heaven\'s gate will open.',
    fortunes: [
      'As rain clouds open the road, what was blocked clears — try the big thing today.',
      'Dragon energy surges today — confidence itself calls in fortune.',
      'One who flies high rides the wind. Today\'s choice can change the course of the year.'
    ] },
  { key: 'snake', hanja: '巳', branch: 'Hour of the Snake', animal: 'Snake', label: 'Snake', emoji: '🐍',
    guardian: 'Guardian of wisdom, renewal and long life',
    wish: 'Like a snake shedding its skin, lay down an old worry today.',
    fortunes: [
      'Wisdom flows today — careful judgment prevents loss and invites gain.',
      'Patience that waits for the right moment bears fruit. No need to hurry today.',
      'Clear away the old and new energy enters. Let go of just one thing today.'
    ] },
  { key: 'horse', hanja: '午', branch: 'Hour of the Horse', animal: 'Horse', label: 'Horse', emoji: '🐴',
    guardian: 'Guardian of passion and leaps that open the road',
    wish: 'As hoofbeats carry far, your passion will reach the world.',
    fortunes: [
      'A fast-moving day — an overdue message or offer gets a good answer.',
      'Passion gets through today — if there is something you want to do, step up first.',
      'The road opens and the wind helps you. Good energy for travel or long journeys.'
    ] },
  { key: 'sheep', hanja: '未', branch: 'Hour of the Sheep', animal: 'Sheep', label: 'Sheep', emoji: '🐑',
    guardian: 'Guardian of gentleness, harmony and shared abundance',
    wish: 'A gentle heart gathers people. Speak warmly first to family and fellow practitioners today.',
    fortunes: [
      'Harmony fills the day — blessing gathers wherever people come together.',
      'A generous heart makes a generous day. Fortune grows the more it is shared.',
      'A gentle smile attracts benefactors — avoiding conflict is today\'s winning way.'
    ] },
  { key: 'monkey', hanja: '申', branch: 'Hour of the Monkey', animal: 'Monkey', label: 'Monkey', emoji: '🐵',
    guardian: 'Guardian of wit and cleverness who seizes the moment',
    wish: 'Wit is a net that calls in opportunity. Put your head to work and find a good path today.',
    fortunes: [
      'A clever idea shines today — an unexpected solution solves the problem at a stroke.',
      'Opportunity hides inside relationships. Do not miss today\'s conversations.',
      'Quick judgment catches luck. Hesitation lets opportunity pass — try it today.'
    ] },
  { key: 'rooster', hanja: '酉', branch: 'Hour of the Rooster', animal: 'Rooster', label: 'Rooster', emoji: '🐔',
    guardian: 'Guardian of diligence and dawn who awakens people',
    wish: 'As the first crow pushes back the dark, your one word lights someone\'s day today.',
    fortunes: [
      'A diligent day brings fortune — starting early makes the day longer.',
      'A good day to spread news — the one who tells first seizes the chance.',
      'A day to look your best — neat clothes and speech add trust.'
    ] },
  { key: 'dog', hanja: '戌', branch: 'Hour of the Dog', animal: 'Dog', label: 'Dog', emoji: '🐶',
    guardian: 'Guardian of loyalty and protection who keeps the gate',
    wish: 'Sincerity moves people. Trust one person to the end and stay by their side today.',
    fortunes: [
      'Keeping faith returns as great trust — keeping your promise is today\'s key to luck.',
      'A loyal heart protects a precious bond. Look after those near you today.',
      'Guard the doors of home and heart and you will be at peace — tidy up loose ends today.'
    ] },
  { key: 'pig', hanja: '亥', branch: 'Hour of the Pig', animal: 'Pig', label: 'Pig', emoji: '🐷',
    guardian: 'Guardian of fortune, generosity and abundance',
    wish: 'It is a day the lucky pig smiles. The more you give and share, the greater the fortune returns.',
    fortunes: [
      'Fortune rolls in today — share something delicious and joy doubles.',
      'A generous heart gathers both wealth and people. Laugh broadly today.',
      'Luck follows eating, drinking and sharing — a small feast brings blessing.'
    ] }
];

export const PHOTO_LINES_EN = [
  'The East Sea and the whole view of Yonggungsa open before you — take a moment to breathe',
  'Waves and temple halls in one frame — keep this moment in your heart',
  'Yonggungsa seen from the hillside, today\'s most serene view',
  'The energy of sunrise blows in from the distant sea',
  'Two legs and the whole temple view — every step you walked is visible'
];

export const HEAL_PRAY_LINES_EN = [
  'You have offered your heart to the Great Buddha. A gentle peace seeps into your tired mind — well done today',
  'Eyes of compassion look down over the lotus pond — set down your worries and breathe deeply',
  'Even a heavy heart can be laid down before the Great Buddha. Today is blessed for you',
  'Like the still ripples of the pond, the mind grows calm — may your wishes come true warmly',
  'Pausing a moment for the body and mind that worked hard today — may comfort be with you',
  'Together we pray that the light of the Great Buddha brightens your path and your family\'s',
  'One visit brightens the lamp of the heart — do not forget a grateful heart',
  'The solemn Great Buddha holds all the world\'s worries in your place — walk on with ease'
];

export const WISH_LOTUS_LINES_EN = [
  'A lotus floats slowly along the pond — so too your wish comes true',
  'A pink lotus drifts over the ripples — today\'s breeze is on your side',
  'The lotus glides pushing gentle ripples — a clear fragrance spreads through the mind',
  'A wish lotus sparkles on the pond — your sincere heart was delivered well',
  'One lotus carries one hope across — good news will reach you soon',
  'The lotus drifts toward the center of the pond — what you hope for draws closer',
  'Ripples open in welcome around the lotus — joyful things spread round and round',
  'The wish lotus lingers in the Great Buddha\'s pond — spend today with a beautiful heart'
];

export const ABLUTION_LINES_EN = [
  'Amrita water bathes the Baby Buddha — what is pure by nature brightens, and the mind is renewed',
  'Clear water ripples in the lotus basin — may today be lived clear and clean',
  'You offered amrita to the newborn Buddha — may your wish bloom just as clear',
  'One ladle of amrita washes away the dust of the mind — walk on with a lighter heart',
  'The Baby Buddha smiles brightly — good things are on their way',
  'Heaven above and earth below, I alone am the honored one — may you cherish yourself today',
  'A golden halo shimmers on the ripples — peace to you and your family',
  'Like the bathed Buddha, wash your body and mind clean today — a sincere greeting indeed'
];

export const HEALING_WORDS_EN = [
  'The busier the day, the more you should look up at the sky once. Clouds always drift slowly.',
  'It is all right if your steps are slow. Every flower blooms in its own time.',
  'For a tired heart, one warm cup of tea and one deep breath are good medicine.',
  'As much as you care for others, take care of your own heart too.',
  'Praise yourself for one small thing you did today. That becomes tomorrow\'s strength.',
  'When the mind wavers, look at the pond\'s ripples. When they calm, everything is reflected clearly.',
  'A good day comes even without expectation. Joy stays with a prepared heart.',
  'Let the hard things flow away and keep the good things for a long time.',
  'A kind word you gave today may have brightened someone\'s whole day.',
  'Breathe, and the path appears. Not hurrying is also courage.',
  'Spring comes to everyone. The longer the winter, the sweeter the flower.',
  'Resting well is living well. Be gentle with yourself today.',
  'One word of thanks warms the whole day. Tell someone close to you.',
  'Set down a little of the mind\'s burden and both hands feel lighter.',
  'You are already doing enough today. It is fine to go a little slower.',
  'Connections come like the wind. Share good energy with the person you meet today.'
];
