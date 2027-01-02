/* ============================================================
   용궁사 — v3.10.0 한국어(KO) · 영어(EN) 다국어 전환 모듈
   - STRINGS.ko / STRINGS.en : v3.9.0 새 기능(야외 공양단 · 사찰 공양간 ·
     광장 공동 발원 · 공동 이벤트)의 구조화 문구
   - EN_PHRASES : 화면·토스트·프롬프트·모달에서 쓰는 한국어 원문 → English
   - t(text, vars) : 한국어 원문을 현재 언어로 (문구에 {name} 자리표시자 지원)
   - setLocale / toggleLocale / detectLocale : localStorage('onlineTemple.lang') 저장 ·
     첫 방문 시 navigator.language 가 ko 로 시작하면 ko, 그 외는 en
   - DOM 자동 번역(localizeDom / startDomLocalizer) : index.html 정적 문구와
     JS 가 innerHTML 로 넣은 문구 중 사전에 있는 조각을 안전하게 번역한다.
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
      floorNote: '가까이 다가가면 공양단을 여는 버튼이 나타납니다',
      speech: {
        incense: '🪔 향을 올려 마음을 맑힙니다',
        flower: '🪷 꽃 한 송이를 올립니다',
        tea: '🍵 따뜻한 차 한 잔을 올립니다'
      }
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
      floorNote: '가까이 다가가면 공양간을 여는 버튼이 나타납니다',
      speech: {
        tea: '🍵 연잎차 한 잔',
        bowl: '🍚 감사히 공양합니다',
        rest: '🌿 마음이 고요해집니다'
      }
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
      note: '광장에 모인 참배객이 같은 시간(20초) 안에 함께 발원하면 공동 공덕 보너스가 더해집니다',
      speech: '🪷 “{text}” — 마음을 모아 발원합니다'
    },
    donate: {
      speech: '🙏 정성껏 불전을 올렸습니다'
    },
    seek: {
      speech: {
        lotus: '🪷 소원 연꽃을 연못에 살포시 띄웁니다',
        shelter: '🍃 오늘의 치유 한마디',
        candle: '🕯️ 정성껏 촛불을 밝힙니다',
        lantern: '🏮 소원 연등을 환히 답니다',
        bell3: '🔔 큰 범종을 울립니다 — 한 소리에 백팔 번뇌가 가시네요',
        bell1: '🔔 범종을 울립니다',
        coin: '🪙 소원을 담아 동전을 던집니다',
        tower: '🪨 돌 하나에 소원 하나를 올립니다',
        zodiac: '🙏 {hanja} {label} 수호신께 참배합니다',
        healworship: '🙏 대불께 참배합니다',
        wish: '🏮 소원등을 연못 위로 띄웁니다',
        ablution: '💧 감로수로 아기 부처님을 씻겨 드립니다'
      }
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
    },
    /* ══════════ v3.17.0 — 일일 수행(범종 3타 · 오늘의 법구 · 연속 접속) + 7일 소원등 키우기 ══════════ */
    ritual: {
      fab: '일일 수행',
      fabAria: '일일 수행과 7일 소원등 열기',
      eyebrow: '매일 1분 · 일일 수행',
      title: '📿 오늘의 수행',
      tabDaily: '🔔 오늘의 수행',
      tabWish: '🏮 7일 소원등',
      streakLabel: '연속 수행',
      streakDays: '{n}일',
      streakZero: '오늘 첫 걸음',
      streakNewNote: '어제 수행을 건너뛰어 오늘부터 다시 1일 차로 시작해요',
      streakTodayDone: '오늘도 마음을 모았어요',
      streakNext3: '3일 연속까지 {n}일 남았어요',
      streakNext7: '7일 연속까지 {n}일 남았어요',
      bestLine: '최고 기록 {n}일 · 함께한 날 {m}일',
      rewardsTitle: '연속 접속 보상',
      reward3Title: '3일 연속 · 파도 + 풍경소리',
      reward3Desc: '파도 소리와 은은한 풍경 소리가 마음을 가라앉혀요',
      reward7Title: '7일 연속 · 황금 연등',
      reward7Desc: '7일 소원등 외관과 부적 카드에 금빛 테두리가 입혀져요',
      rewardLeft: '{n}일 남음',
      rewardUnlocked: '해금됨',
      rewardEarnedNow: '오늘 해금!',
      healPlay: '🎧 파도 + 풍경소리 듣기',
      healStop: '🔇 파도 + 풍경소리 끄기',
      healLocked: '3일 연속 수행을 채우면 열려요',
      bellTitle: '오늘의 범종 3타',
      bellLead: '범종을 세 번 타종하면 오늘의 법구 카드가 도착해요',
      bellTap: '🔔 범종 치기',
      bellTapN: '🔔 범종 치기 ({n}/3)',
      woodTap: '🪵 목탁 치기',
      woodTapN: '🪵 목탁 치기 ({n}/3)',
      instrumentBell: '🔔 범종',
      instrumentWood: '🪵 목탁',
      bellDone: '세 번의 종소리가 마음을 맑혀 주었어요',
      bellProgress: '{n} / 3타',
      todayDoneTag: '오늘 수행 완료',
      meritGain: '공덕 +{n}',
      cardEyebrow: '오늘의 법구 · {date}',
      cardFortune: '오늘의 운세',
      cardPractice: '오늘의 실천',
      doneRemain: '내일 다시 범종 3타를 올려 연속 기록을 이어가요',
      wishEyebrow: '7일 키우기 · 무료',
      wishTitle: '7일 소원등 키우기',
      wishLead: '소원을 한 줄 적고 매일 한 번씩 불을 밝혀 7일 동안 소원등을 키워 보세요. 7일 차에 만월 소원등이 하늘로 오르고 소원 성취 부적 카드를 선물로 드려요.',
      wishFreeNote: '무료 7일 성장형 소원등이에요 · 대웅전 천장에 바로 달아 올리는 유료 소원 연등(3,000원)과는 별개예요',
      wishInputLabel: '나의 소원 (최대 40자)',
      wishInputPlaceholder: '예) 예솔이와 예찬이가 건강하게 자라게 해주세요',
      wishCount: '{n} / 40',
      wishStart: '🕯️ 소원등 시작하기 · 무료',
      wishStartErrEmpty: '소원을 한 줄 적어 주세요',
      wishStartErrLen: '소원은 40자까지 적을 수 있어요',
      wishStartToast: '🕯️ 소원등에 첫 불을 밝혔어요 — 내일 다시 불을 밝혀 주세요',
      wishMyWish: '나의 소원',
      wishDayN: '{n}일 차',
      wishDayOf: '{n} / 7일',
      wishAlready: '오늘은 이미 불을 밝혔어요 — 내일 다시 만나요',
      wishLightBtn: '🪔 오늘 불 밝히기',
      wishLightAlreadyBtn: '오늘 불을 밝혔어요',
      wishLightToast: '🪔 불을 밝혔어요 — {name} {n}일 차',
      wishSkippedNote: '하루를 건너뛰어도 불꽃은 꺼지지 않아요. 다시 불을 밝히면 이어서 자라요',
      stageCandle: '작은 촛불',
      stageLotus: '연꽃등',
      stageFive: '빛나는 오색등',
      stageFullMoon: '만월 소원등',
      wishNext1: '내일 불을 밝히면 촛불이 한 뼘 더 자라요',
      wishNext2: '내일 불을 밝히면 연꽃등으로 자라요',
      wishNext3: '내일 불을 밝히면 연꽃등이 한 겹 더 피어나요',
      wishNext4: '내일 불을 밝히면 빛나는 오색등으로 자라요',
      wishNext5: '내일 불을 밝히면 오색등이 더 찬란하게 빛나요',
      wishNext6: '내일 불을 밝히면 만월 소원등으로 완성돼요',
      wishDoneNote: '7일 완주! 만월 소원등이 하늘로 올라갔어요',
      wishGoldSkin: '✨ 황금 연등 스킨 적용 중',
      wishGoldSkinLocked: '7일 연속 수행을 채우면 황금 연등 스킨이 열려요',
      wishOpenTalisman: '🎴 내 소원 성취 부적 카드 보기',
      wishNewRound: '✨ 새 소원 시작하기',
      wishCompletedBanner: '7일 완주 · {date}',
      wishHistoryTitle: '완주한 소원',
      wishHistoryCount: '{n}회',
      wishHistoryEmpty: '아직 완주한 소원이 없어요',
      wishHistoryItem: '{round}회차 · {date} · {wish}',
      wishDaySlot: '{n}일',
      wishStampDone: '완주',
      talEyebrow: '7일 완주 · 소원 성취 부적',
      talTitle: '🎴 소원 성취 부적 카드',
      talLead: '만월 소원등이 하늘에 오른 순간, 소원을 담은 부적 카드가 완성되었어요.',
      talPreviewAria: '소원 성취 부적 카드 미리보기',
      talSave: '⬇ 이미지 저장 (PNG)',
      talShare: '📤 공유하기',
      talShareUnsupported: '이 브라우저에서는 공유를 지원하지 않아요 — 이미지 저장으로 부적 카드를 간직해 주세요',
      talShareDone: '부적 카드를 공유했어요',
      talSaved: '부적 카드를 이미지로 저장했어요',
      talClose: '닫기',
      talNew: '✨ 새 소원 시작하기',
      talGoldTag: '황금 연등 부적',
      cardTitle: '소원 성취 부적',
      cardSub: 'WISH FULFILLMENT TALISMAN',
      cardFooter: '용궁사 · 소원이 이루어지는 절',
      cardSeal: '용궁사',
      cardSealHanja: '龍宮寺',
      cardComplete: '7일 완주',
      cardRound: '제{n}회',
      cardDateLabel: '완성일',
      cardGoldTag: '황금 연등',
      talDownloadName: 'yonggungsa-wish-talisman-{date}.png',
      toastDailyDone: '🔔 오늘의 수행 완료 · 공덕 +{n}',
      toastStreak3: '🌊 3일 연속 수행! 힐링 사운드 파도 + 풍경소리가 열렸어요',
      toastStreak7: '🏮 7일 연속 수행! 한정 황금 연등 스킨이 열렸어요',
      toastStreakN: '🔥 연속 {n}일 수행',
      toastWishDone: '🌕 만월 소원등이 하늘로 올라갔어요!',
      ascensionSub: '만월 소원등이 하늘로 오르고 있어요...',
      fxDoneTitle: '수행 완료!',
      fxDoneMerit: '공덕 +{n}',
      fxStreakPill: '🔥 {n}일 연속',
      fxUnlock3: '🌊 파도 + 풍경소리 해금!',
      fxUnlock7: '🏮 황금 연등 해금!',
      fxWishLit: '{n}일 차 불을 밝혔어요!',
      fxWishStageUp: '{name}으로 자랐어요!',
      cards: [
        { ico: '🌅', title: '고요한 아침', line: '한 번의 깊은 숨이 오늘의 길을 밝힙니다.', fortune: '아침 기운이 맑아, 마음이 가는 일에 좋은 결실이 따릅니다.', practice: '창을 열고 깊은 숨을 세 번 쉬어 보세요.' },
        { ico: '🪷', title: '연꽃의 마음', line: '흔들려도 제자리에 서 있는 마음은 결국 꽃을 피웁니다.', fortune: '서두르지 않아도 되는 날, 기다림이 복으로 돌아옵니다.', practice: '잠시 앉아 숨을 세며 마음을 가라앉혀 보세요.' },
        { ico: '🏮', title: '등불을 밝히는 마음', line: '작은 등불 하나가 어둠을 이기듯, 작은 선행이 하루를 바꿉니다.', fortune: '귀인을 만나기 좋은 날, 따뜻한 한마디가 인연을 이어 줍니다.', practice: '가까운 사람에게 고마운 마음을 한마디 전해 보세요.' },
        { ico: '🌊', title: '파도의 소리', line: '밀려왔다가 빠져나가는 물결처럼, 마음의 일도 지나갑니다.', fortune: '막힌 일이 조금씩 풀리는 날, 흐름을 믿고 한 걸음만 가 보세요.', practice: '지금 이 순간 들리는 소리에 잠시 귀를 기울여 보세요.' },
        { ico: '☀️', title: '햇살의 마음', line: '빛은 먼 곳이 아니라 내가 눈을 들어 주는 곳에 먼저 닿습니다.', fortune: '기운이 밝고 활기찬 날, 새 일을 시작하기에 좋습니다.', practice: '고개를 들어 오늘의 하늘을 한 번 올려다보세요.' },
        { ico: '🍃', title: '바람의 가르침', line: '바람에게 잡히지 않으려 애쓰지 말고, 바람과 함께 한 걸음 걸어가세요.', fortune: '변화가 와도 두렵지 않은 날, 유연함이 답을 찾아 줍니다.', practice: '오늘 마음에 걸리던 일 하나를 살짝 내려놓아 보세요.' },
        { ico: '🌕', title: '만월의 소원', line: '달이 차듯 소원도 날마다 조금씩 찹니다. 오늘의 한 가지를 소중히 여기세요.', fortune: '오래 바라던 일이 한 겹 다가오는 날, 감사가 복을 부릅니다.', practice: '이미 이루어진 작은 것 한 가지를 떠올려 보세요.' },
        { ico: '🪵', title: '목탁의 여운', line: '한 번의 소리에 마음을 모으면, 번뇌도 잠시 고개를 숙입니다.', fortune: '집중이 잘 되는 날, 미뤄 온 일 하나를 끝내기 좋습니다.', practice: '한 가지 일만 정해 10분 동안 그 일에만 마음을 모아 보세요.' },
        { ico: '🍵', title: '따뜻한 차 한 잔', line: '서두르지 않는 한 잔의 차가 하루의 속도를 고요하게 바꿉니다.', fortune: '사람 사이가 부드러워지는 날, 오래된 인연에게 소식을 전하기 좋습니다.', practice: '따뜻한 물 한 잔을 천천히 음미해 보세요.' },
        { ico: '🪨', title: '돌탑의 마음', line: '돌 하나 올리듯 오늘 할 수 있는 만큼만 쌓아도 탑은 높아집니다.', fortune: '꾸준함이 빛나는 날, 작은 시작이 큰 결실로 이어집니다.', practice: '오늘 해야 할 일을 하나만 작게 정해 바로 시작해 보세요.' },
        { ico: '🌿', title: '새싹의 인내', line: '보이지 않아도 뿌리는 자라고 있습니다. 조급한 마음을 잠시 내려놓으세요.', fortune: '지금 하는 일이 차츰 자라는 날, 믿고 이어 가면 좋습니다.', practice: '오늘의 나에게 “잘하고 있어”라고 한 번 말해 주세요.' },
        { ico: '⛰️', title: '산처럼 고요히', line: '구름이 오가도 산은 자리를 지킵니다. 오늘도 흔들리지 않는 하루가 되세요.', fortune: '큰 결정 앞에서 마음이 단단해지는 날, 소신대로 가면 좋습니다.', practice: '등을 곧게 펴고 세 번 깊게 숨 쉬어 보세요.' }
      ]
    },
    /* v3.17.0 — 그래픽(WebGL) 컨텍스트 손실 복구 안내 */
    gl: {
      reconnectTitle: '화면을 다시 연결하고 있어요',
      reconnectDesc: '잠시만 기다리면 자동으로 돌아옵니다.',
      stuckTitle: '화면을 바로 연결하지 못했어요',
      stuckDesc: '아래 버튼을 눌러 화면을 다시 불러와 주세요. 저장된 공덕과 기록은 그대로 남아 있어요.',
      retryBtn: '지금 다시 연결',
      reloadBtn: '화면 새로고침',
      reconnected: '화면이 다시 연결되었습니다'
    }
  },

  en: {
    common: {
      close: 'Close',
      merit: 'Merit'
    },
    altar: {
      name: 'Outdoor Offering Altar',
      prompt: '🌿 Outdoor Offering Altar · Incense · Flowers · Tea',
      eyebrow: 'Outdoor Offering Altar · Incense · Flowers · Tea',
      title: '🌿 Outdoor Offering Altar',
      lead: 'Light incense in the bronze censer, place flowers in the celadon vase, and offer a warm cup of tea on the cup stand. Each offering rises upon the altar in turn.',
      items: {
        incense: { ico: '🪔', label: 'Offer Incense', desc: 'Light three sticks of incense in the bronze censer', done: 'Fragrant smoke rises softly' },
        flower: { ico: '🪷', label: 'Offer Flowers', desc: 'Place lotuses and chrysanthemums in the celadon vase', done: 'Lotuses and chrysanthemums bloom brightly in the vase' },
        tea: { ico: '🍵', label: 'Offer Tea', desc: 'Place a warm cup of tea on the cup stand', done: 'Warm steam rises from the teacup' }
      },
      offerBtn: 'Offer · Merit +{n}',
      offerBtnFirst: 'First offering today · Merit +{n}',
      todayTitle: 'Offerings made today',
      todayLine: 'Incense ×{incense} · Flowers ×{flower} · Tea ×{tea}',
      note: 'Offerings are free of charge, and the first offering of each kind today earns bonus merit',
      floorNote: 'Approach the altar to see the button that opens it',
      speech: {
        incense: '🪔 Offering incense to clear the mind',
        flower: '🪷 Offering a flower',
        tea: '🍵 Offering a warm cup of tea'
      }
    },
    rest: {
      name: 'Temple Tea House',
      prompt: '🍵 Temple Tea House · Lotus Tea · Temple Meal · Rest',
      eyebrow: 'Temple Tea House · Tea Room · Rest Area',
      title: '🍵 Temple Tea House',
      lead: 'Sit in the warm tea room and share a cup of lotus-leaf tea, or rest your mind with a bowl of temple food. A fellow practitioner will gladly serve you.',
      items: {
        tea: { ico: '🍵', label: 'Drink Lotus-Leaf Tea', desc: 'A warm cup of tea with a gentle lotus-leaf fragrance', done: 'You share a cup of lotus-leaf tea — its fragrance reaches the heart' },
        bowl: { ico: '🍚', label: 'Share a Temple Meal', desc: 'A bowl of food prepared with the temple\u2019s care', done: 'You share a bowl of temple food — with a grateful heart' },
        rest: { ico: '🌿', label: 'Rest a While', desc: 'Sit on the wooden porch, settle your mind and hear a word of peace', done: 'You rest a while' }
      },
      actBtn: 'Share · Merit +{n}',
      actBtnFirst: 'First visit today · Merit +{n}',
      todayTitle: 'At the tea house today',
      todayLine: 'Lotus tea ×{tea} · Meals ×{bowl} · Rests ×{rest}',
      note: 'Everyone is welcome to rest here for free, and the first visit of each kind today earns bonus merit',
      peace: [
        'With one sip of tea, the mind grows still.',
        'It is all right not to hurry. This breath is enough.',
        'You worked hard today. Rest a while.',
        'Empty the mind, and peace settles into its place.',
        'Like warm tea, let your heart settle warmly too.'
      ],
      floorNote: 'Approach the tea house to see the button that opens it',
      speech: {
        tea: '🍵 A cup of lotus-leaf tea',
        bowl: '🍚 I receive this meal with gratitude',
        rest: '🌿 My mind grows still'
      }
    },
    vow: {
      name: 'Plaza Group Vow',
      prompt: '🪷 Plaza Group Vow · Make a wish together',
      eyebrow: 'Plaza Group Vow · Lotus Vow Stone',
      title: '🪷 Plaza Group Vow',
      lead: 'Place a wish upon the lotus vow stone in the front courtyard. The vows of everyone gathered now rise in gold above the plaza.',
      presets: [
        'May my family be healthy and at peace',
        'May I live today with gratitude',
        'May my wish come true',
        'May the world be a little warmer'
      ],
      inputLabel: 'Your Vow',
      inputPlaceholder: 'e.g. May my family be healthy and happy',
      submit: 'Offer Vow · Merit +{n}',
      submitFirst: 'First vow today · Merit +{n}',
      participantsTitle: 'Vowing together right now',
      participantsEmpty: 'You are vowing alone so far — when another visitor joins, group merit +25',
      participantsLine: '{n} visitors vowing together',
      note: 'When visitors gathered in the plaza make a vow together within the same 20 seconds, a group merit bonus is added',
      speech: '🪷 “{text}” — joining my hands in this wish'
    },
    donate: {
      speech: '🙏 Offering placed with devotion'
    },
    seek: {
      speech: {
        lotus: '🪷 Gently setting a wish lotus upon the pond',
        shelter: '🍃 Today\u2019s healing word',
        candle: '🕯️ Lighting a prayer candle with devotion',
        lantern: '🏮 Hanging a wish lantern bright',
        bell3: '🔔 Ringing the great bell — one sound clears the 108 afflictions',
        bell1: '🔔 Ringing the bell',
        coin: '🪙 Tossing a coin with a wish',
        tower: '🪨 One stone, one wish',
        zodiac: '🙏 Bowing to the guardian {label}',
        healworship: '🙏 Bowing to the Great Buddha',
        wish: '🏮 Sending a wish lantern over the pond',
        ablution: '💧 Bathing the Baby Buddha with amrita water'
      }
    },
    joint: {
      bellToast: '🔔 {nick} is ringing the great bell — ring it together',
      bellJoint: '🔔 Group Bell! The sound of {n} people rings out as one · Group merit +{m}',
      bellOwnToast: 'The great hillside bell rings deep — one sound is said to clear the 108 afflictions 🙏',
      bellCountLine: '{n} visitors ringing together now',
      wishToast: '🏮 {nick}\u2019s wish lantern rises',
      wishJoint: '🏮 Wish lanterns rise together — {n} wishes light the night sky · Group merit +{m}',
      wishOwn: '🏮 You set your heart in a lantern and sent it over the pond',
      vowToast: '🪷 {nick}\u2019s vow echoes across the plaza',
      vowJoint: '🪷 Group Vow! The wishes of {n} people gather in the plaza · Group merit +{m}'
    },
    travel: {
      altar: 'Outdoor Offering Altar',
      rest: 'Temple Tea House'
    },
    /* ══════════ v3.17.0 — Daily ritual (three bell tolls · today's dharma card · streak) + 7-day wish lantern ══════════ */
    ritual: {
      fab: 'Daily Ritual',
      fabAria: 'Open the daily ritual and 7-day wish lantern',
      eyebrow: 'One minute a day · Daily ritual',
      title: '📿 Today\u2019s Practice',
      tabDaily: '🔔 Today\u2019s Practice',
      tabWish: '🏮 7-Day Wish Lantern',
      streakLabel: 'Day streak',
      streakDays: '{n} day streak',
      streakZero: 'First step today',
      streakNewNote: 'You skipped yesterday, so today starts again from day 1',
      streakTodayDone: 'You gathered your mind again today',
      streakNext3: '{n} more day(s) to a 3-day streak',
      streakNext7: '{n} more day(s) to a 7-day streak',
      bestLine: 'Best {n} · {m} days total',
      rewardsTitle: 'Streak rewards',
      reward3Title: '3-day streak · Waves + Wind Chimes',
      reward3Desc: 'The sound of waves and gentle wind chimes calms the mind',
      reward7Title: '7-day streak · Golden Lantern',
      reward7Desc: 'A golden frame is added to the 7-day wish lantern and the talisman card',
      rewardLeft: '{n} day(s) left',
      rewardUnlocked: 'Unlocked',
      rewardEarnedNow: 'Unlocked today!',
      healPlay: '🎧 Play Waves + Wind Chimes',
      healStop: '🔇 Stop Waves + Wind Chimes',
      healLocked: 'Complete a 3-day streak to unlock',
      bellTitle: 'Three Bell Tolls Today',
      bellLead: 'Ring the bell three times and today\u2019s dharma card arrives',
      bellTap: '🔔 Ring the Bell',
      bellTapN: '🔔 Ring the Bell ({n}/3)',
      woodTap: '🪵 Strike the Moktak',
      woodTapN: '🪵 Strike the Moktak ({n}/3)',
      instrumentBell: '🔔 Bell',
      instrumentWood: '🪵 Moktak',
      bellDone: 'Three bell sounds have cleared your mind',
      bellProgress: '{n} / 3 tolls',
      todayDoneTag: 'Today\u2019s practice complete',
      meritGain: 'Merit +{n}',
      cardEyebrow: 'Today\u2019s dharma · {date}',
      cardFortune: 'Today\u2019s fortune',
      cardPractice: 'Today\u2019s practice',
      doneRemain: 'Come back tomorrow for three more bell tolls to keep the streak',
      wishEyebrow: '7-day growth · Free',
      wishTitle: 'Grow a 7-Day Wish Lantern',
      wishLead: 'Write a one-line wish and light the flame once a day for 7 days. On day 7 the full moon wish lantern rises into the sky, and you receive a wish-fulfillment talisman card.',
      wishFreeNote: 'A free 7-day growing lantern · separate from the paid wish lantern (₩3,000) hung right on the Great Hall ceiling',
      wishInputLabel: 'Your wish (up to 40 characters)',
      wishInputPlaceholder: 'e.g. May my family be healthy and happy',
      wishCount: '{n} / 40',
      wishStart: '🕯️ Start My Wish Lantern · Free',
      wishStartErrEmpty: 'Please write a one-line wish first',
      wishStartErrLen: 'A wish can be up to 40 characters',
      wishStartToast: '🕯️ The first flame is lit — come back tomorrow to light it again',
      wishMyWish: 'My wish',
      wishDayN: 'Day {n}',
      wishDayOf: '{n} / 7 days',
      wishAlready: 'You already lit the flame today — see you tomorrow',
      wishLightBtn: '🪔 Light Today\u2019s Flame',
      wishLightAlreadyBtn: 'Flame lit today',
      wishLightToast: '🪔 Flame lit — {name}, day {n}',
      wishSkippedNote: 'The flame never goes out if you skip a day. Light it again and it keeps growing',
      stageCandle: 'Small Candle',
      stageLotus: 'Lotus Lantern',
      stageFive: 'Five-Color Lantern',
      stageFullMoon: 'Full Moon Wish Lantern',
      wishNext1: 'Light it tomorrow and the small candle grows a little taller',
      wishNext2: 'Light it tomorrow and it grows into a Lotus Lantern',
      wishNext3: 'Light it tomorrow and the lotus opens one more layer',
      wishNext4: 'Light it tomorrow and it grows into a Five-Color Lantern',
      wishNext5: 'Light it tomorrow and the five-color lantern shines brighter',
      wishNext6: 'Light it tomorrow and it becomes a Full Moon Wish Lantern',
      wishDoneNote: '7 days complete! The full moon wish lantern rose into the sky',
      wishGoldSkin: '✨ Golden Lantern skin applied',
      wishGoldSkinLocked: 'Reach a 7-day streak to unlock the Golden Lantern skin',
      wishOpenTalisman: '🎴 View My Wish Talisman Card',
      wishNewRound: '✨ Start a New Wish',
      wishCompletedBanner: '7 days complete · {date}',
      wishHistoryTitle: 'Completed wishes',
      wishHistoryCount: '{n}',
      wishHistoryEmpty: 'No completed wishes yet',
      wishHistoryItem: 'Round {round} · {date} · {wish}',
      wishDaySlot: 'Day {n}',
      wishStampDone: 'Done',
      talEyebrow: '7 days complete · Wish-fulfillment talisman',
      talTitle: '🎴 Wish-Fulfillment Talisman Card',
      talLead: 'The moment the full moon wish lantern rose into the sky, your talisman card was completed.',
      talPreviewAria: 'Wish-fulfillment talisman card preview',
      talSave: '⬇ Save Image (PNG)',
      talShare: '📤 Share',
      talShareUnsupported: 'Sharing is not supported in this browser — save the image to keep your talisman card',
      talShareDone: 'Talisman card shared',
      talSaved: 'Talisman card saved as an image',
      talClose: 'Close',
      talNew: '✨ Start a New Wish',
      talGoldTag: 'Golden Lantern talisman',
      cardTitle: 'Wish-Fulfillment Talisman',
      cardSub: 'YONG GUNG SA · TEMPLE OF WISHES',
      cardFooter: 'Yonggungsa · The Temple Where Wishes Come True',
      cardSeal: '용궁사',
      cardSealHanja: '龍宮寺',
      cardComplete: '7 DAYS',
      cardRound: 'No. {n}',
      cardDateLabel: 'Completed',
      cardGoldTag: 'GOLDEN LANTERN',
      talDownloadName: 'yonggungsa-wish-talisman-{date}.png',
      toastDailyDone: '🔔 Today\u2019s practice complete · Merit +{n}',
      toastStreak3: '🌊 3-day streak! The healing sound Waves + Wind Chimes is unlocked',
      toastStreak7: '🏮 7-day streak! The limited Golden Lantern skin is unlocked',
      toastStreakN: '🔥 {n}-day streak',
      toastWishDone: '🌕 The full moon wish lantern rose into the sky!',
      ascensionSub: 'The full moon wish lantern is rising into the sky...',
      fxDoneTitle: 'Practice Complete!',
      fxDoneMerit: '+{n} Merit',
      fxStreakPill: '🔥 {n}-day streak',
      fxUnlock3: '🌊 Waves + Wind Chimes unlocked!',
      fxUnlock7: '🏮 Golden Lantern unlocked!',
      fxWishLit: 'Day {n} Lit!',
      fxWishStageUp: 'Grew into {name}!',
      cards: [
        { ico: '🌅', title: 'Quiet Morning', line: 'One deep breath lights the road of today.', fortune: 'The morning air is clear — what your heart leans toward will bear good fruit.', practice: 'Open a window and take three deep breaths.' },
        { ico: '🪷', title: 'Heart of a Lotus', line: 'A heart that stays in place even when swayed will bloom in time.', fortune: 'No need to rush today — waiting returns as blessing.', practice: 'Sit for a moment and settle your mind with three breaths.' },
        { ico: '🏮', title: 'A Heart That Lights a Lantern', line: 'As one small lantern overcomes the dark, one small good deed changes the day.', fortune: 'A good day to meet a helpful person — a warm word links the bond.', practice: 'Say one word of thanks to someone close to you.' },
        { ico: '🌊', title: 'Sound of Waves', line: 'Like waves that roll in and back out, the troubles of the mind also pass.', fortune: 'Blocked things loosen bit by bit — trust the flow and take just one step.', practice: 'Listen for a moment to the sounds around you right now.' },
        { ico: '☀️', title: 'Heart of Sunshine', line: 'Light reaches first not far away, but wherever I lift my eyes.', fortune: 'A bright, lively day — good for starting something new.', practice: 'Lift your head and look up at today\u2019s sky.' },
        { ico: '🍃', title: 'Teaching of the Wind', line: 'Do not struggle to escape the wind — walk one step along with it.', fortune: 'Change does not frighten you today — flexibility finds the answer.', practice: 'Gently set down one thing that has been weighing on your mind.' },
        { ico: '🌕', title: 'Wish of the Full Moon', line: 'Just as the moon fills, a wish fills a little each day. Cherish one thing today.', fortune: 'A long-held wish comes one layer closer — gratitude invites blessing.', practice: 'Recall one small thing that has already come true.' },
        { ico: '🪵', title: 'Echo of the Moktak', line: 'When the mind gathers in a single sound, even worries bow their heads for a while.', fortune: 'A focused day — good for finishing one thing you put off.', practice: 'Pick one task and give it 10 undisturbed minutes.' },
        { ico: '🍵', title: 'A Warm Cup of Tea', line: 'One unhurried cup of tea gently changes the pace of the day.', fortune: 'Relationships soften today — a good day to reach out to an old friend.', practice: 'Savor one cup of warm water slowly.' },
        { ico: '🪨', title: 'Heart of the Stone Tower', line: 'Stacking only what you can today, like one stone at a time, the tower still grows.', fortune: 'Steady effort shines today — a small start leads to a big harvest.', practice: 'Choose just one small task for today and start it now.' },
        { ico: '🌿', title: 'Patience of a Sprout', line: 'Though unseen, the roots are growing. Put down the hurried mind for a moment.', fortune: 'What you are doing is quietly growing — keep going with trust.', practice: 'Tell yourself once today: “You are doing well.”' },
        { ico: '⛰️', title: 'Still Like a Mountain', line: 'Clouds come and go, yet the mountain stays. May today be a steady day.', fortune: 'Your mind is steady before big decisions — follow your own conviction.', practice: 'Straighten your back and breathe deeply three times.' }
      ]
    },
    /* v3.17.0 — WebGL context loss recovery notice */
    gl: {
      reconnectTitle: 'Reconnecting the screen',
      reconnectDesc: 'It will come back automatically in a moment.',
      stuckTitle: 'Could not reconnect the screen right away',
      stuckDesc: 'Tap a button below to reload the screen. Your merit and records are safely kept.',
      retryBtn: 'Reconnect now',
      reloadBtn: 'Reload screen',
      reconnected: 'The screen is connected again'
    }
  }
};

/* ============================================================
   한국어 원문 → English 문구 사전
   · 키: 코드에서 쓰는 한국어 원문 그대로 (자리표시자는 {name} 형식)
   · DOM 자동 번역도 이 사전을 조각(trimmed text node) 단위로 찾는다.
   ============================================================ */
export const EN_PHRASES = {
  /* ── 브랜드 · 공통 ── */
  '용궁사 — 소원이 이루어지는 절 (3D)': 'Yonggungsa — Temple of Wishes (3D)',
  '용궁사': 'Yonggungsa',
  '소원이 이루어지는 절': 'Temple of Wishes',
  '소원이 이루어지는 절 · 법당을 여는 중': 'Temple of Wishes · Opening the hall',
  '온라인 가상 사찰': 'Online Virtual Temple',
  '제작': 'Created by',
  '원철프로그램연구소': 'Woncheol Program Lab',
  '나': 'Me',
  '느긋한 구름': 'Easygoing Cloud',
  '닫기': 'Close',
  '취소': 'Cancel',
  '공덕': 'Merit',
  '오늘': 'Today',
  '배': ' bows',
  '원': 'KRW',
  '3,000원': '₩3,000',
  '1,000원': '₩1,000',
  '🚶‍♂️': '🚶‍♂️',

  /* ── 첫 화면 · 로그인/회원가입 ── */
  '로그인': 'Sign In',
  '회원가입': 'Sign Up',
  '아이디': 'Username',
  '비밀번호': 'Password',
  '법명': 'Dharma Name',
  '머리 위 말풍선에 표시됩니다': 'Shown in the bubble above your head',
  '캐릭터 선택': 'Choose Character',
  '동자승': 'Novice Monk',
  '회색 승복 · 황금 가사': 'Gray robe · Golden sash',
  '동녀승': 'Novice Nun',
  '연옥색 법복 · 연분홍 가사': 'Celadon robe · Pink sash',
  '입장하기': 'Enter',
  '가입하고 입장하기': 'Sign Up & Enter',
  '가입하고 입장하는 중…': 'Signing up…',
  '입장하는 중…': 'Entering…',
  '처음 오셨다면': 'First time here?',
  '탭에서 법명을 정하고 입장하세요': 'tab to choose a dharma name and enter',
  '아이디는 한글·영문·숫자로 2~32자 적어 주세요.': 'Username must be 2–32 letters or numbers.',
  '아이디에는 공백을 넣을 수 없습니다.': 'Username cannot contain spaces.',
  '비밀번호는 4자 이상으로 적어 주세요.': 'Password must be at least 4 characters.',
  '법명(닉네임)을 적어 주세요. 예) 느긋한 구름': 'Please enter a dharma name. e.g. Easygoing Cloud',
  '영문·한글·숫자·이메일 (2~32자)': 'Letters, numbers or email (2–32 chars)',
  '4자 이상': '4 characters or more',
  '예) 느긋한 구름': 'e.g. Easygoing Cloud',
  '법명 추천': 'Suggest a dharma name',
  '로그인 또는 회원가입': 'Sign in or sign up',
  '용궁사 회원가입 · 로그인': 'Yonggungsa Sign Up · Sign In',
  '로그아웃하고 다른 계정으로 입장': 'Sign out and enter with another account',
  '로그아웃했습니다': 'Signed out',
  '회원 탈퇴': 'Delete Account',
  '회원 탈퇴를 마치지 못했습니다. 잠시 후 다시 시도해 주세요': 'Could not complete account deletion. Please try again shortly.',
  '회원 탈퇴가 완료되었습니다': 'Your account has been deleted',
  '탈퇴 처리 중…': 'Deleting…',
  '로그인 정보가 없습니다. 다시 로그인해 주세요': 'No sign-in information found. Please sign in again.',
  '정말 탈퇴하시겠어요?': 'Delete your account?',
  '탈퇴할 계정': 'Account to delete',
  '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.': 'Cannot connect to the server. Please try again shortly.',
  '알 수 없는 오류가 났습니다. 다시 시도해 주세요.': 'An unknown error occurred. Please try again.',
  '아이디는 한글·영문·숫자로 2~32자여야 합니다.': 'Username must be 2–32 letters or numbers.',
  '비밀번호는 4자 이상이어야 합니다.': 'Password must be at least 4 characters.',
  '법명(닉네임)을 1~12자로 적어 주세요.': 'Dharma name must be 1–12 characters.',
  '이미 가입된 아이디입니다. 다른 아이디를 쓰거나 로그인해 주세요.': 'That username is taken. Use another or sign in.',
  '가입되지 않은 아이디입니다. 회원가입 탭에서 새로 가입해 주세요.': 'No account with that username. Please sign up first.',
  '비밀번호가 맞지 않습니다. 다시 확인해 주세요.': 'Incorrect password. Please check again.',
  '로그인이 만료되었습니다. 다시 로그인해 주세요.': 'Your session has expired. Please sign in again.',
  '요청을 이해하지 못했습니다. 다시 시도해 주세요.': 'The request could not be understood. Please try again.',
  '요청이 너무 잦습니다. 잠시 후 다시 시도해 주세요.': 'Too many requests. Please try again shortly.',
  '문제가 생겼습니다. 잠시 후 다시 시도해 주세요.': 'Something went wrong. Please try again shortly.',

  /* ── 로딩 · 안내 ── */
  '산사의 아침 공기를 준비하는 중': 'Preparing the morning air of the mountain temple',
  '푸른 산과 기와지붕을 짓는 중': 'Raising green hills and tiled roofs',
  '법당의 연등과 금동불상을 모시는 중': 'Placing lanterns and the gilded Buddha',
  '캐릭터와 도반을 법당에 모시는 중': 'Welcoming your character and fellow practitioners',
  '법당을 여는 중': 'Opening the hall',
  '법당의 문이 열렸습니다': 'The hall doors are open',
  '바로 입장합니다...': 'Entering right away…',
  '그래픽을 다시 연결하는 중입니다...': 'Reconnecting graphics…',
  '이 브라우저에서는 3D 그래픽(WebGL)을 열 수 없습니다. 삼성 인터넷 또는 크롬 최신 버전에서 다시 열어 주세요.': 'This browser cannot run 3D graphics (WebGL). Please open it in the latest Samsung Internet or Chrome.',
  '이 브라우저에서는 3D 그래픽(WebGL)을 열 수 없습니다.': 'This browser cannot run 3D graphics (WebGL).',
  '🕹 왼쪽 조이스틱으로 걷고 · 화면을 드래그하면 시점이 돌아갑니다': '🕹 Walk with the left joystick · drag the screen to turn the view',

  /* ── HUD · 동작 버튼 ── */
  '합장': 'Palms',
  '절하기': 'Bow',
  '멈추기': 'Stop',
  '앉아있기': 'Sit',
  '일어나기': 'Stand',
  '108염주': '108 Beads',
  '연등달기': 'Lantern',
  '수능촛불': 'Prayer Candle',
  '불전 올리기': 'Offering',
  '소리 끄기': 'Mute sound',
  '소리 켜기': 'Unmute sound',
  '내 프로필과 설정': 'My profile and settings',
  '아바타 꾸미기': 'Customize Avatar',
  '오늘의 법문': "Today's Dharma",
  '염불 트랙 바꾸기': 'Change chant track',
  '누적 공덕': 'Total merit',
  '오늘의 절': "Today's bows",
  '반야심경': 'Heart Sutra',
  '산사 염불': 'Mountain Temple Chant',
  '끄기': 'Off',
  '이동 조이스틱': 'Movement joystick',
  '캐릭터 행동': 'Character actions',
  '3D 사찰 월드': '3D temple world',
  '🙏 합장': '🙏 Palms',
  '{n}배': '{n} bows',
  '방석에 이마와 두 손을 대고 큰절을 올립니다 · 1배': 'Forehead and palms to the cushion — offering a full bow · 1',
  '삼배를 올리는 중 — 1배 · 2배 · 3배': 'Offering three bows — 1 · 2 · 3',
  '큰절을 멈추었습니다 — 언제든 다시 올릴 수 있어요': 'Bowing stopped — you can offer bows again anytime',
  '오늘의 목표 {n}배를 채우셨습니다 🙏': 'You have reached today\'s goal of {n} bows 🙏',
  '{n}배 · 마음이 한결 가벼워집니다': '{n} bows · your heart feels lighter',
  '합장하셨습니다. 마음이 고요해집니다.': 'You have joined your palms. The mind grows still.',
  '💛 공양 수익금의 일부는 도움이 필요한 아동을 위해 기부됩니다.': '💛 A portion of offering proceeds is donated to help children in need.',
  '💛 불전 수익금의 일부는 도움이 필요한 아동을 위해 기부됩니다.': '💛 A portion of offering proceeds is donated to children in need.',
  '공양품점 · 기부 안내': 'Offering Shop · Giving',
  '🪑 방석에 단정히 앉았습니다 — 일어나려면 일어나기 버튼이나 이동': '🪑 Seated neatly on the cushion — press Stand or move to get up',
  '🪑 돌벤치에 단정히 앉았습니다 — 일어나려면 일어나기 버튼이나 이동': '🪑 Seated neatly on the stone bench — press Stand or move to get up',
  '🪑 이 자리에 단정히 앉았습니다 — 일어나려면 일어나기 버튼이나 이동': '🪑 Seated neatly here — press Stand or move to get up',
  '🧍 일어섰습니다': '🧍 You stood up',
  '두 손을 모으니 마음도 모입니다.': 'Bringing two hands together gathers the mind too.',
  '잠시 숨을 고르고 다시 나아가세요.': 'Take a breath and walk on with a lighter heart.',
  '삼배를 올렸습니다. 한 배의 정성이 쌓였습니다.': 'Three bows offered. Each one adds to your sincerity.',
  '몸을 낮추니 마음이 가벼워집니다.': 'Bowing low, the heart grows light.',
  '부처님께 마음을 올렸습니다.': 'You have offered your heart to the Buddha.',

  /* ── v3.18.0 — 해상 광장 ── */
  '해상 광장': 'Sea Plaza',
  '🌊 해상 돌다리 · 광장': '🌊 Sea Stone Bridge & Plaza',
  '해상 광장 · 바다 위 석조 광장': 'Sea Plaza — stone terrace over the sea',
  '이동했습니다': 'Moved',
  '용궁 해수관음대불': 'Sea Guanyin Buddha',
  '황금 거북이 · 용두귀': 'Golden Turtle · Yongdugwi',
  '여의주를 든 용': 'Dragon with the Yeouiju Pearl',
  '하얀 돌등대': 'White Stone Lighthouse',
  '복채 점사각': 'Bokchae Fortune Pavilion',
  '소원 목패 난간': 'Wish Plaque Rail',
  '바다 복전함': 'Sea Offering Box',
  '파도 명상 데크': 'Wave Meditation Deck',
  '해수관음대불': 'Sea Guanyin Buddha',
  '🪵 파도 명상 데크 · 앉아있기로 바다를 바라보며 쉬어 가세요': '🪵 Wave Deck — press Sit to rest facing the sea',
  '🙏 해수관음대불께 합장 기원 (공덕 +{n})': '🙏 Pray at the Sea Guanyin Buddha (merit +{n})',
  '🙏 해수관음대불 앞에서 합장 기원합니다 — 금빛 후광이 바다 위로 번집니다 (공덕 +{n})': '🙏 Joined hands before the Sea Guanyin Buddha — the golden halo spreads over the sea (merit +{n})',
  '🐢 황금 거북이 용두귀 · 장수와 재물 덕담 (공덕 +{n})': '🐢 Golden Turtle · blessing of long life and fortune (merit +{n})',
  '🐢 황금 거북이(용두귀)께 덕담을 받았습니다 — 장수와 재복이 함께하길 (공덕 +{n})': '🐢 Received the golden turtle\'s blessing — long life and fortune walk with you (merit +{n})',
  '🐉 여의주를 든 용 · 소원을 비는 자리 (공덕 +{n})': '🐉 Dragon with the wish-fulfilling pearl · make a wish (merit +{n})',
  '🐉 여의주를 든 용께 소원을 빌었습니다 — 바다의 용이 하늘에 알립니다 (공덕 +{n})': '🐉 Wished upon the dragon — the sea dragon carries it to the sky (merit +{n})',
  '🗼 하얀 돌등대 · 등대 이야기 (공덕 +{n})': '🗼 White Stone Lighthouse · the keeper\'s story (merit +{n})',
  '🗼 하얀 돌등대에 올랐습니다 — 밤바다를 밝히는 빛줄기가 은은히 돕니다 (공덕 +{n})': '🗼 Climbed the white stone lighthouse — its beam sweeps the night sea (merit +{n})',
  '🧧 소원 목패 난간 · 소원 목패 남기기 (공덕 +{n})': '🧧 Wish Plaque Rail · hang a wish plaque (merit +{n})',
  '🧧 소원 목패를 남겼습니다 — 바다 바람이 소원을 실어 갑니다 (공덕 +{n})': '🧧 Your wish plaque is hung — the sea breeze carries it away (merit +{n})',
  '🪙 바다 복전함 · 불전 올리기 (1,000원 ~ 700,000원)': '🪙 Sea Offering Box · make an offering (₩1,000–₩700,000)',
  '🔮 복채 점사각 · 아직 준비 중입니다': '🔮 Bokchae Fortune Pavilion · opening soon',
  '복채로또 정식 출시 후 열립니다 — 조금만 기다려 주세요 🙏': 'Opens after the official Bokchae Lotto launch — thank you for waiting 🙏',
  '복채 점사각 (준비 중)': 'Bokchae Fortune Pavilion (opening soon)',
  /* ── 구역 이동 (14곳) ── */
  '구역 빠른 이동': 'Quick travel',
  '구역 이동': 'Quick Travel',
  '🧭 구역 이동': '🧭 Quick Travel',
  '이동할 구역': 'Places to travel',
  '제1대웅전': '1st Great Hall',
  '제2대웅전': '2nd Great Hall',
  '제3대웅전': '3rd Great Hall',
  '공양품점': 'Offering Shop',
  '아치 다리': 'Arch Bridge',
  '제2대웅전': '2nd Great Hall',
  '부처님 입상': 'Standing Buddha',
  '행운의 소원 연못': 'Lucky Wish Pond',
  '제3대웅전(산언덕)': '3rd Great Hall (Hillside)',
  '산언덕 큰 범종각': 'Hillside Great Bell Pavilion',
  '해돋이 전망 포토존': 'Sunrise View Photo Spot',
  '소원 돌탑': 'Wish Stone Tower',
  '12지신 광장': '12 Zodiac Plaza',
  '치유의 공원': 'Healing Park',
  '야외 공양단': 'Outdoor Offering Altar',
  '사찰 공양간': 'Temple Tea House',
  '제1대웅전 앞마당': '1st Great Hall Courtyard',
  '전통 아치 다리': 'Traditional Arch Bridge',
  '제2대웅전 와불상': '2nd Great Hall — Reclining Buddha',
  '부처님 입상 광장': 'Standing Buddha Plaza',
  '산언덕 제3대웅전': 'Hillside 3rd Great Hall',
  '산언덕 큰 범종각': 'Hillside Great Bell Pavilion',
  '제3대웅전 불단': '3rd Great Hall altar',
  '제2대웅전 불단': '2nd Great Hall altar',
  '불상 앞 제단': 'Altar before the Buddha',
  '제1대웅전 불상 앞 제단': 'Altar before the 1st Great Hall Buddha',
  '{name}으로 이동했습니다': 'Moved to {name}',

  /* ── 해돋이 시네마틱 ── */
  '龍宮 海日出 · 용궁 해돋이 전망 포토존': '龍宮 海日出 · Yonggungsa Sunrise Photo Spot',
  '동해 바다와 용궁사 전경이 한눈에': 'The East Sea and Yonggungsa at a glance',
  '잠시 숨을 고르며 오늘의 소원을 떠올려 보세요': 'Take a breath and bring today\'s wish to mind',

  /* ── 설정·프로필 ── */
  '내 프로필 · 설정': 'My Profile · Settings',
  '용궁사에서의 나': 'Me at Yonggungsa',
  '로그인 계정': 'Account',
  '개인정보처리방침 보기': 'View Privacy Policy',
  '캐릭터 성별': 'Character Gender',
  '🎨 아바타 꾸미기': '🎨 Customize Avatar',
  '법복 · 가사 · 모자 · 소품': 'Robe · Sash · Hat · Item',
  '남자': 'Male',
  '여자': 'Female',
  '닉네임': 'Nickname',
  '염불 소리': 'Chant',
  '스님 염불 독송 · 약 1분 34초': 'Monastic chanting · about 1 min 34 sec',
  '법당 염불·목탁·새소리 · 약 1분 29초': 'Temple chanting, moktak & birdsong · about 1 min 29 sec',
  '산새 · 바람 · 물소리만': 'Birdsong, wind and water only',
  '염불 음량': 'Chant Volume',
  '닉네임 추천': 'Suggest a nickname',
  '염불 트랙': 'Chant track',
  '💰 불전함 열기': '💰 Open Offering Box',
  '저장하고 닫기': 'Save & Close',
  '캐릭터를 {gender}로 바꾸었습니다': 'Character changed to {gender}',
  '소리를 켰습니다 · 바람 · 물소리 · 염불 화음': 'Sound on · wind · water · chant harmony',
  '소리를 껐습니다': 'Sound off',
  '염불을 끄고 산새·바람·계곡물소리만 들려드립니다': 'Chant off — only birdsong, wind and stream',
  '염불 트랙 · {label}': 'Chant track · {label}',
  '언어 · Language': 'Language',
  '한국어': '한국어',
  'English': 'English',

  /* ── 소원 연등 시트 ── */
  '소원 연등 · 1등 3,000원': 'Wish Lantern · ₩3,000 each',
  '🏮 소원 연등 달기': '🏮 Hang a Wish Lantern',
  '법당 천장에 달릴 연등 미리보기': 'Preview of the lantern to hang from the hall ceiling',
  '이름을 적어 주세요': 'Enter a name',
  '소원이 이 축원표에 적힙니다': 'Your wish will be written on this lantern tag',
  '올릴 법당': 'Hall for Offering',
  '어느 부처님 앞에 달까요?': 'Before which Buddha shall it be hung?',
  '🛕 제1대웅전': '🛕 1st Great Hall',
  '🏯 제2대웅전': '🏯 2nd Great Hall',
  '⛩️ 제3대웅전': '⛩️ 3rd Great Hall',
  '제1대웅전 천장': '1st Great Hall ceiling',
  '제2대웅전 천장': '2nd Great Hall ceiling',
  '제3대웅전 천장': '3rd Great Hall ceiling',
  '연등 종류': 'Lantern Style',
  '이름': 'Name',
  '소원 · 축원': 'Wish · Blessing',
  '소원 연등 달기 · 3,000원': 'Hang Wish Lantern · ₩3,000',
  '웹에서는 실제 결제 없이 테스트로 체험할 수 있어요 · Google Play 앱에서는 인앱결제로 공양이 올라갑니다': 'On the web you can try this as a test without real payment · In the Google Play app, offerings are made through in-app purchase',
  '내가 단 연등': 'My Lanterns',
  '올릴 법당 선택': 'Choose Offering Hall',
  '연등 종류 선택': 'Choose a lantern style',
  '법당 천장에 달리는 소원 연등 1등 — 이름과 축원표': 'One wish lantern for the hall ceiling — with name and blessing tag',
  '예) 이원철': 'e.g. Alex Kim',
  '예) 예솔이와 예찬이가 건강하게 자라게 해주세요': 'e.g. Please help Yeseol and Yechan grow up healthy',
  '{hall} 천장에 달릴 연등 미리보기': 'Preview of the lantern to hang from the {hall} ceiling',
  '{hall} 천장': '{hall} ceiling',
  '연등 내리기': 'Take down lantern',
  '{name} 님의 {label} 상세 보기': '{name}\u2019s {label} — details',
  '{short} 소원등': 'Lotus Wish Lantern',
  '수능 촛불': 'Prayer Candle',
  '아직 달아 둔 연등이 없습니다.': 'You have no lanterns yet.',
  '이름과 소원을 적어 첫 연등을 달아 보세요.': 'Enter a name and wish to hang your first lantern.',
  '"{name}" 님의 소원 연등을 내릴까요?': 'Take down {name}\u2019s wish lantern?',
  '내리면 법당에서 사라집니다.': 'It will disappear from the hall.',
  '연등을 내렸습니다': 'Lantern taken down',

  /* ── 수능기원 촛불 시트 ── */
  '수능 · 합격 기원 촛불 · 1개 3,000원': 'Exam · Success Prayer Candle · ₩3,000 each',
  '🕯️ 수능기원 촛불 올리기': '🕯️ Light a Prayer Candle',
  '법당 불단에 켜질 촛불 미리보기': 'Preview of the candle to be lit on the altar',
  '수험생 이름을 적어 주세요': 'Enter the student\'s name',
  '기원 문구가 금빛 명패에 적힙니다': 'Your prayer will be written on the golden plaque',
  '어느 부처님 앞에 켤까요?': 'Before which Buddha shall it be lit?',
  '수험생 · 기도 대상 이름': 'Student / Person in Prayer',
  '합격 기원 문구': 'Prayer for Success',
  '수능기원 촛불 올리기 · 3,000원': 'Light Prayer Candle · ₩3,000',
  '제단에 올린 촛불': 'Candles on the Altar',
  '수능기원 촛불': 'Prayer Candle',
  '수능기원 촛불 1개': 'Prayer Candle',
  '수능 촛불': 'Prayer Candle',
  '예) 이예솔': 'e.g. Yeseol Lee',
  '예) 2027학년도 수능에서 원하는 대학에 합격하게 해주세요': 'e.g. Please help me get into my dream university in the 2027 exam',
  '{hall}에 켜질 촛불 미리보기': 'Preview of the candle to be lit at the {hall}',
  '{hall}에 켜질 촛불 미리보기 ': 'Preview of the candle to be lit at the {hall} ',
  '촛불 끄기': 'Put out candle',
  '{name} 님의 기원 촛불 상세 보기': '{name}\u2019s prayer candle — details',
  '제단이 아직 비어 있습니다.': 'The altar is still empty.',
  '수험생 이름과 기원을 적어 촛불을 올려 보세요.': 'Enter a name and prayer to light a candle.',
  '"{name}" 님의 기원 촛불을 끌까요?': 'Put out {name}\u2019s prayer candle?',
  '끄면 제단에서 사라집니다.': 'It will disappear from the altar.',
  '촛불을 끄고 제단을 정리했습니다': 'Candle put out and altar cleared',

  /* ── 불전함(시주) ── */
  '불전 · 시주 1,000원 ~ 700,000원': 'Offering · Donation ₩1,000 – ₩700,000',
  '💰 불전함에 마음 올리기': '💰 Make an Offering',
  '대웅전 · 제2대웅전 · 부처님 입상 앞 · 원목 불전함': 'Great Halls · Standing Buddha · wooden offering boxes',
  '부처님께 올리는 불전': 'An offering to the Buddha',
  '올리신 불전은 사찰 유지와 공양에 쓰입니다': 'Your offering helps maintain the temple and its offerings',
  '불전 금액': 'Offering Amount',
  '1,000원부터 700,000원까지 올리실 수 있습니다.': 'You can offer from ₩1,000 up to ₩700,000.',
  'Google Play 앱에서는 아래 금액 버튼(1,000원~700,000원) 중에서 선택해 주세요.': 'In the Google Play app, please choose one of the amount buttons below (₩1,000–₩700,000).',
  '시주자 이름': 'Donor Name',
  '발원 (선택)': 'Wish (optional)',
  '올릴 불전': 'Offering',
  '공덕 +10 · 테스트 버전에서는 실제 결제가 없습니다': 'Merit +10 · No real payment in the test version',
  '불전 올리기 · 1,000원': 'Make Offering · ₩1,000',
  '내가 올린 불전': 'My Offerings',
  '직접 입력 (1,000 이상)': 'Enter amount (1,000+)',
  '예) 가족 모두 건강하고 소원이 이루어지길': 'e.g. May my family be healthy and all wishes come true',
  '불전 금액 선택': 'Choose offering amount',
  '금액 확인': 'Check amount',
  '금액을 확인해 주세요': 'Please check the amount',
  '{a}원부터 {b}원까지 올리실 수 있습니다': 'You can offer from ₩{a} to ₩{b}',
  '공덕 +{n} · Google Play 인앱결제로 올립니다': 'Merit +{n} · Offered via Google Play in-app purchase',
  '공덕 +{n} · 테스트 버전에서는 실제 결제가 없습니다': 'Merit +{n} · No real payment in the test version',
  '아직 올린 불전이 없습니다.': 'No offerings yet.',
  '정성을 담아 첫 불전을 올려 보세요.': 'Make your first offering with sincerity.',
  '정성을 올렸습니다': 'Offered with sincerity',
  '불전은 {n}원 이상 올리실 수 있어요': 'The minimum offering is ₩{n}',
  '한 번에 {n}원까지 올리실 수 있어요': 'The maximum per offering is ₩{n}',
  'Google Play 앱에서는 아래 금액 버튼 중에서 선택해 주세요': 'In the Google Play app, please choose one of the amount buttons below',
  '불전 올리기 · {n}원': 'Make Offering · ₩{n}',
  '불전': 'Offering',
  '불전 1,000원': 'Offering ₩1,000',
  '불전 2,000원': 'Offering ₩2,000',
  '불전 3,000원': 'Offering ₩3,000',
  '불전 5,000원': 'Offering ₩5,000',
  '불전 10,000원': 'Offering ₩10,000',
  '불전 30,000원': 'Offering ₩30,000',
  '불전 50,000원': 'Offering ₩50,000',
  '불전 100,000원': 'Offering ₩100,000',
  '불전 500,000원': 'Offering ₩500,000',
  '불전 700,000원': 'Offering ₩700,000',
  '{name} 님의 불전 {amount}원을 부처님께 올렸습니다 💰': '{name}\u2019s offering of ₩{amount} is presented to the Buddha 💰',
  '{name} 님의 불전 {amount}원을 부처님께 올렸습니다 💰 ': '{name}\u2019s offering of ₩{amount} is presented to the Buddha 💰 ',
  '💰 +{n} 공덕': '💰 +{n} merit',
  '{name} 님의 소원 연등이 {hall} 천장에 걸렸습니다 🏮': '{name}\u2019s wish lantern now hangs from the {hall} ceiling 🏮',
  '{name} 님의 기원 촛불이 {hall}에 켜졌습니다 🕯️': '{name}\u2019s prayer candle is lit at the {hall} 🕯️',
  '🏮 +100 공덕': '🏮 +100 merit',
  '🕯️ +100 공덕': '🕯️ +100 merit',
  '💰 불전함 열기': '💰 Open Offering Box',

  /* ── 결제 확인 · Google Play ── */
  '결제 확인': 'Confirm Payment',
  '소원 연등 달기': 'Hang a Wish Lantern',
  '불전 올리기': 'Offering',
  '🙏 정성껏 불전을 올렸습니다': '🙏 Offering placed with devotion',
  '불전 · 시주': 'Offering · Donation',
  '{n}원 · 불전함에 올림': '₩{n} · placed in the offering box',
  '수능기원 촛불 올리기': 'Light a Prayer Candle',
  '수능 · 합격 기원 촛불': 'Exam · Success Prayer Candle',
  '1등 · 이름과 소원 축원표 포함': '1 lantern · includes name & wish tag',
  '1등 · 이름과 소원 축원표 포함 · {hall} 천장 점등': '1 lantern · name & wish tag included · lit on the {hall} ceiling',
  '지금은 <b>웹 테스트 버전</b>이라 실제 결제가 이루어지지 않습니다. Google Play 앱에서는 <b>인앱결제</b>로 1건 3,000원에 이용할 수 있어요.': 'This is currently a <b>web test version</b>, so no real payment is taken. In the Google Play app you can use <b>in-app purchase</b> for ₩3,000 each.',
  '지금은 <b>웹 테스트 버전</b>이라 실제 결제가 이루어지지 않습니다. Google Play 앱에서는 <b>인앱결제</b>로 불전함에 올리실 수 있어요.': 'This is currently a <b>web test version</b>, so no real payment is taken. In the Google Play app you can make an offering to the box through <b>in-app purchase</b>.',
  '법명과 캐릭터는 언제든 <b>내 정보 · 설정</b>에서 바꿀 수 있어요': 'You can change your dharma name and character anytime in <b>My Profile · Settings</b>',
  '처음 오셨다면 <b>회원가입</b> 탭에서 법명을 정하고 입장하세요': 'First time here? Open the <b>Sign Up</b> tab to choose a dharma name and enter',
  '🏮 제2대웅전 천장 · 소원 연등 달기 (3,000원)': '🏮 2nd Great Hall ceiling · Hang a Wish Lantern (₩3,000)',
  '💰 불전함 · 불전 올리기 (1,000원 ~ 700,000원)': '💰 Offering Box · Make an Offering (₩1,000 – ₩700,000)',
  '1개 · 이름과 기원 명패 포함 · {hall} 점화': '1 candle · name & prayer plaque included · lit at the {hall}',
  '결제 예정 금액': 'Amount to Pay',
  '테스트로 달기': 'Hang (Test)',
  '테스트로 올리기': 'Offer (Test)',
  '테스트로 점화': 'Light (Test)',
  '결제를 취소했습니다': 'Payment cancelled',
  '지금 환경에서는 스토어 결제를 열 수 없습니다. 플레이스토어에서 설치한 앱에서 이용해 주세요': 'The store payment cannot be opened here. Please use the app installed from Google Play.',
  '등록되지 않은 상품입니다': 'This product is not registered',
  '결제를 마치지 못했습니다. 잠시 후 다시 시도해 주세요': 'Payment could not be completed. Please try again shortly.',
  'Google Play 결제창을 여는 중…': 'Opening the Google Play payment window…',
  'Google Play 인앱결제로 결제됩니다 · 결제가 확인되면 바로 공양이 올라갑니다': 'Paid via Google Play in-app purchase · your offering is placed as soon as payment is confirmed',
  '금액 버튼에서 선택': 'Choose an amount button',
  'Google Play 인앱결제로 올립니다': 'Offered via Google Play in-app purchase',
  'Google Play 인앱결제': 'Google Play in-app purchase',
  '테스트 버전': 'test version',
  '테스트 버전에서는 실제 결제가 없습니다': 'No real payment in the test version',
  '{name} 님의 소원 연등을 확인했습니다 🏮': '{name}\u2019s wish lantern is confirmed 🏮',
  '{name} 님의 기원 촛불을 확인했습니다 🕯️': '{name}\u2019s prayer candle is confirmed 🕯️',

  /* ── 아바타 꾸미기 ── */
  '아바타 꾸미기 · 공덕으로 해금': 'Customize Avatar · Unlock with Merit',
  '🎨 나의 아바타 꾸미기': '🎨 Customize My Avatar',
  '내 공덕': 'My Merit',
  '참배 · 절 · 108염주로 모은 공덕으로 새 꾸밈을 열 수 있어요': 'Use merit earned from visiting, bowing and 108 beads to unlock new looks',
  '꾸미기 부위': 'Customize part',
  '선택하면 3D 캐릭터에 바로 반영되고, 함께 수행하는 참배객에게도 그대로 보입니다': 'Your choice applies to your 3D character right away and is visible to fellow visitors',
  '꾸미기 완료': 'Done',
  '착용 중': 'Equipped',
  '보유': 'Owned',
  '🔒 공덕 {n}': '🔒 Merit {n}',
  '공덕이 {n} 부족해요 — 참배·절·108염주로 공덕을 모아 보세요': 'You need {n} more merit — earn merit by visiting, bowing and 108 beads',
  '🎨 {name} 해금': '🎨 {name} unlocked',
  '🎨 {name} 공덕 {cost}으로 열었어요!': '🎨 {name} unlocked with {cost} merit!',
  '🎨 {name} 착용': '🎨 {name} equipped',
  '법복 색': 'Robe Color',
  '가사 · 띠': 'Sash · Belt',
  '머리 · 모자': 'Hair · Hat',
  '염주 · 소품': 'Beads · Item',
  '기본 법복': 'Basic Robe',
  '동자승 회색 · 동녀승 연옥색': 'Gray for monks · Celadon for nuns',
  '남색 법복': 'Navy Robe',
  '단정한 쪽빛 승복': 'Neat indigo robe',
  '연분홍 법복': 'Pink Robe',
  '봄꽃 같은 연분홍': 'Pink like spring blossoms',
  '쑥색 법복': 'Mugwort Robe',
  '산사의 쑥빛': 'Mugwort green of the mountain temple',
  '황토색 법복': 'Ochre Robe',
  '따뜻한 황토빛': 'Warm ochre',
  '흰색 법복': 'White Robe',
  '맑고 정갈한 백의': 'Pure, neat white',
  '기본 가사': 'Basic Sash',
  '동자승 황금 · 동녀승 연분홍': 'Gold for monks · Pink for nuns',
  '홍색 가사': 'Red Sash',
  '가사(袈裟)의 붉은빛': 'The red of a kasaya',
  '청자색 가사': 'Celadon Sash',
  '고요한 청자빛': 'Serene celadon',
  '비취색 가사': 'Jade Sash',
  '옥처럼 맑은 비취': 'Clear jade green',
  '보라색 가사': 'Violet Sash',
  '단정한 보랏빛': 'Neat violet',
  '맨머리': 'Bare Head',
  '단정한 동자승 머리': 'Neat novice haircut',
  '스님 삿갓': 'Monk\u2019s Hat',
  '대나무로 엮은 넓은 삿갓': 'Wide woven bamboo hat',
  '연꽃 머리장식': 'Lotus Hairpiece',
  '머리 위에 핀 작은 연꽃': 'A small lotus blooming on your head',
  '염주 머리띠': 'Bead Headband',
  '둥근 염주를 두른 띠': 'A band of round prayer beads',
  '기본': 'None',
  '소품 없이 단정하게': 'Neat, with no item',
  '손목 108염주': 'Wrist 108 Beads',
  '손목에 두른 원목 염주': 'Wooden prayer beads on the wrist',
  '작은 연꽃등': 'Small Lotus Lamp',
  '손에 든 은은한 연꽃등': 'A softly glowing lotus lamp in hand',
  '목탁': 'Moktak',
  '손에 든 나무 목탁': 'A wooden moktak in hand',

  /* ── 공양품점 ── */
  '공양품점 · 법물점': 'Offering Shop · Temple Goods',
  '🏮 공양품점': '🏮 Offering Shop',
  '🏮 공양품점 · 법물점': '🏮 Offering Shop · Temple Goods',
  '올릴 법당 선택': 'Choose Offering Hall',
  '어느 부처님 앞에 올릴까요?': 'Which Buddha shall receive it?',
  '천장 연등 · 불상 앞 제단': 'Ceiling lanterns · altar before the Buddha',
  '와불상 천장 · 불단 촛불': 'Reclining Buddha ceiling · altar candles',
  '산언덕 법당 천장 · 불단': 'Hillside hall ceiling · altar',
  '{hall} 부처님 앞에 올라갑니다': 'Offered before the Buddha of the {hall}',
  '소원 연등': 'Wish Lantern',
  '연등 달기': 'Hang Lantern',
  '촛불 올리기': 'Light Candle',
  '불전함에 마음을 올려요 · 1,000원 ~ 700,000원': 'Offer from the heart · ₩1,000 – ₩700,000',
  '불전함 열기': 'Open Offering Box',
  '법복 · 가사 · 모자 · 염주/소품 — 공덕으로 해금': 'Robe · Sash · Hat · Beads/Item — unlock with merit',
  '내가 올린 공양': 'My Offerings',
  '🏮 연등 {n}': '🏮 Lanterns {n}',
  '🕯️ 촛불 {n}': '🕯️ Candles {n}',
  '연등': 'wish lantern',
  '촛불': 'prayer candle',
  '법당 천장에 달리는 소원 연등 1등 — 이름과 축원표': 'One wish lantern for the hall ceiling — with name and blessing tag',
  '부처님 앞 제단에 켜지는 수능·합격 기원 촛불 1개': 'One exam & success prayer candle for the Buddha\u2019s altar',

  /* ── 12지신 · 점괴 ── */
  '12지신 광장 · 수호신': '12 Zodiac Plaza · Guardian',
  '12지신 광장 · 중앙 제단': '12 Zodiac Plaza · Central Altar',
  '수호신': 'Guardian',
  '🔯 십이지신 제단': '🔯 Twelve Zodiac Altar',
  '오늘의 12지신 순례': 'Today\'s 12 Zodiac Pilgrimage',
  '순례 완성 ✨': 'Pilgrimage complete ✨',
  '✓ 참배': '✓ Honored',
  '· 미참배': '· Not yet',
  '아직 오늘의 점괴를 뽑지 않았습니다 — 아래 버튼을 눌러 오늘의 수호신을 만나 보세요.': 'You have not drawn today\'s fortune yet — press the button below to meet today\'s guardian.',
  '오늘의 점괴 다시 보기': 'View today\'s fortune again',
  '오늘의 수호신 점괴 뽑기 · 공덕 +{n}': 'Draw today\'s guardian fortune · Merit +{n}',
  '오늘의 수호신 점괴': 'Today\'s Guardian Fortune',
  '오늘의 덕담 · 운세': 'Today\'s Blessing · Fortune',
  '오늘 참배 완료': '✓ Honored Today',
  '✓ 오늘 참배 완료': '✓ Honored Today',
  '🙏 소원 빌기(참배) · 공덕 +{n}': '🙏 Make a Wish (Honor) · Merit +{n}',
  '🔯 광장 제단 · 순례 현황과 오늘의 점괴': '🔯 Plaza Altar · Pilgrimage & Today\'s Fortune',
  '오늘의 점괴는 날짜에 따라 정해집니다 · 하루 한 번 공덕을 받을 수 있어요': 'Today\'s fortune is set by the date · Merit can be earned once a day',
  '참배는 띠별로 하루 한 번 공덕 +{n} · 12지신을 모두 참배하면 보너스': 'Honoring each sign once a day gives Merit +{n} · Honor all 12 for a bonus',
  '석상 앞에서 참배하면 띠별 스탬프가 찍히고 공덕 +{n}을 받습니다. 12개를 모두 채우면 보너스 공덕 +{m}.': 'Honoring a statue earns a sign stamp and Merit +{n}. Complete all 12 for a bonus Merit +{m}.',
  '{hanja} {label} 자세히': '{hanja} {label} details',
  '{hanja} {label} 수호신': '{hanja} {label} Guardian',
  '{hanja} {label} · {branch}': '{hanja} {label} · {branch}',
  '오늘은 {hanja} {label} 수호신께 이미 참배를 올렸습니다 🙏': 'You have already honored the {hanja} {label} Guardian today 🙏',
  '12지신 순례 완성! 모든 수호신께 참배를 올렸습니다 — 공덕 +{bonus} 보너스 🐲': '12 Zodiac pilgrimage complete! You have honored every guardian — Merit +{bonus} bonus 🐲',
  '{hanja} {label} 수호신께 소원을 빌었습니다 — 오늘의 순례 {count}/{total} (공덕 +{n})': 'You made a wish to the {hanja} {label} Guardian — today\'s pilgrimage {count}/{total} (Merit +{n})',
  '오늘의 수호신은 {hanja} {label} — {msg}': 'Today\'s guardian is {hanja} {label} — {msg}',
  '{emoji} {hanja} {label} 수호신': '{emoji} {hanja} {label} Guardian',
  '{hanja} {label} 수호신 · 오늘의 덕담 보기': '{hanja} {label} Guardian · Today\'s blessing',
  '🔮 +{n} 공덕': '🔮 +{n} merit',
  '🙏 +{n} 공덕': '🙏 +{n} merit',
  '🙏 +{n} (+{bonus}) 공덕': '🙏 +{n} (+{bonus}) merit',
  '🔯 12지신 제단 · 순례 현황 · 오늘의 점괴': '🔯 12 Zodiac Altar · Pilgrimage & Today\'s Fortune',
  '쥐띠': 'Rat', '소띠': 'Ox', '호랑이띠': 'Tiger', '토끼띠': 'Rabbit', '용띠': 'Dragon', '뱀띠': 'Snake',
  '말띠': 'Horse', '양띠': 'Sheep', '원숭이띠': 'Monkey', '닭띠': 'Rooster', '개띠': 'Dog', '돼지띠': 'Pig',

  /* ── 치유의 공원 · 천왕문 ── */
  '치유의 공원 · 천왕문': 'Healing Park · Temple Gate',
  /* ── v3.14.0 치유의 정자 · 관불의식(욕불) ── */
  '치유의 정자': 'Healing Pavilion',
  '치유의 정자 · 관불의식': 'Healing Pavilion · Ablution Ritual',
  '관불의식': 'Ablution Ritual',
  '관불의식 · 아기 부처님 씻겨드리기': 'Ablution Ritual · Bathing the Baby Buddha',
  '💧 관불의식 · 아기 부처님 씻겨드리기 (공덕 +15)': '💧 Ablution Ritual · Bathing the Baby Buddha (Merit +15)',
  '💧 관불의식 +{n} 공덕': '💧 Ablution Ritual +{n} merit',
  '💧 {line} (관불의식 · 공덕 +{n})': '💧 {line} (Ablution Ritual · Merit +{n})',
  '정중앙 연꽃 연못의 <b>대불</b>께 참배하고, 연못에 <b>소원 연꽃</b>을 띄우고, <b>인연의 쉼터</b>에서 오늘의 치유 한마디를 뽑아 보세요. 서쪽 <b>치유의 정자</b>에서는 <b>관불의식</b>으로 아기 부처님께 감로수를 부어 드릴 수 있습니다. 연못 둘레 산책로에서는 실시간 참배객과 마주칠 수 있습니다.': 'Pay respects to the <b>Great Buddha</b> at the central lotus pond, release a <b>wish lotus</b> on the water, and draw today\'s healing word at the <b>Shelter of Connection</b>. At the <b>Healing Pavilion</b> to the west you can pour amrita water over the Baby Buddha in the <b>Ablution Ritual</b>. Along the pond path you may meet fellow visitors in real time.',
  '오늘의 대불 참배 <b>{worship}</b> · 치유 한마디 <b>{word}</b> · 띄운 소원 연꽃 <b>{lotus}</b> · 관불의식 <b>{ablution}</b>': 'Great Buddha today <b>{worship}</b> · Healing word <b>{word}</b> · Wish lotuses <b>{lotus}</b> · Ablutions <b>{ablution}</b>',
  '🛕 천왕문 · 사천왕과 치유의 공원': '🛕 Heavenly Kings Gate & Healing Park',
  '천왕문 · 사천왕과 치유의 공원': 'Heavenly Kings Gate & Healing Park',
  '🛕 천왕문 · 사천왕 안내도 보기': '🛕 Heavenly Kings Gate · Guide Map',
  '🌿 치유의 공원 — 만남의 공간': '🌿 Healing Park — Place of Meeting',
  '완료 ✓': 'Done ✓',
  '전 — 공덕 +30': 'Not yet — Merit +30',
  '뽑음 ✓': 'Drawn ✓',
  '전 — 공덕 +20': 'Not yet — Merit +20',
  '{n}송이': '{n}',
  '오늘의 대불 참배': 'Today\'s Great Buddha Visit',
  '치유 한마디': 'Healing Word',
  '띄운 소원 연꽃': 'Wish Lotuses Released',
  '사천왕은 동방 지국천왕 · 남방 증장천왕 · 서방 광목천왕 · 북방 다문천왕입니다': 'The Four Heavenly Kings are Dhrtarastra of the East, Virudhaka of the South, Virupaksa of the West and Vaisravana of the North',
  '대불 참배': 'Great Buddha Visit',
  '소원 연꽃': 'Wish Lotus',
  '🙏 대불 참배 +{n} 공덕': '🙏 Great Buddha Visit +{n} merit',
  '🙏 {line} (오늘의 대불 참배 공덕 +{n})': '🙏 {line} (first Great Buddha visit today: Merit +{n})',
  '🙏 {line}': '🙏 {line}',
  '🪷 소원 연꽃 +{n} 공덕': '🪷 Wish Lotus +{n} merit',
  '🪷 {line} (공덕 +{n})': '🪷 {line} (Merit +{n})',
  '🍃 +{n} 공덕': '🍃 +{n} merit',
  '🍃 {word} (오늘의 치유 한마디 · 공덕 +{n})': '🍃 {word} (first healing word today · Merit +{n})',
  '🍃 {word}': '🍃 {word}',
  '🙏 대불 참배 · 치유 기도 (공덕 +30)': '🙏 Great Buddha · Healing Prayer (Merit +30)',
  '🪷 소원 연꽃 띄우기 (공덕 +15)': '🪷 Release a Wish Lotus (Merit +15)',
  '🍃 인연의 쉼터 · 오늘의 치유 한마디 뽑기 (공덕 +20)': '🍃 Shelter of Connection · Draw Today\'s Healing Word (Merit +20)',
  '🙏 연꽃 연못 위 대불님이 굽어보십니다 — 참배석에서 치유 기도를 올려 보세요': '🙏 The Great Buddha gazes over the lotus pond — offer a healing prayer from the prayer seat',
  '제1대웅전 옆 네 번째 다리를 건너면 <b>천왕문</b>입니다. 좌우에 사천왕 네 분이 두 기씩 마주 보고 서서 치유의 공원을 지킵니다. 그 사이 <b>넓은 통로(4.1m)</b>로 걸어 들어가세요.': 'Cross the fourth bridge beside the 1st Great Hall to reach the <b>Heavenly Kings Gate</b>. Four guardian kings stand in pairs on either side, protecting the Healing Park. Walk through the <b>wide passage (4.1 m)</b> between them.',
  '정중앙 연꽃 연못의 <b>대불</b>께 참배하고, 연못에 <b>소원 연꽃</b>을 띄우고, <b>인연의 쉼터</b>에서 오늘의 치유 한마디를 뽑아 보세요. 연못 둘레 산책로에서는 실시간 참배객과 마주칠 수 있습니다.': 'Pay respects to the <b>Great Buddha</b> at the central lotus pond, release a <b>wish lotus</b> on the water, and draw today\'s healing word at the <b>Shelter of Connection</b>. Along the pond path you may meet fellow visitors in real time.',
  '오늘의 대불 참배 <b>{worship}</b> · 치유 한마디 <b>{word}</b> · 띄운 소원 연꽃 <b>{lotus}</b>': 'Great Buddha today <b>{worship}</b> · Healing word <b>{word}</b> · Wish lotuses <b>{lotus}</b>',
  '{dir}을 지키는 수호신 · 지물: {item} — {desc}': 'Guardian of the {dir} · Symbol: {item} — {desc}',

  /* ── v3.9.0 야외 공양단 · 사찰 공양간 · 광장 공동 발원 ── */
  '오늘 {n}번': 'Today ×{n}',
  '{ico} {label} +{n} 공덕': '{ico} {label} +{n} merit',
  '{ico} {done} (공덕 +{n})': '{ico} {done} (Merit +{n})',
  '🌿 {peace} +{n} 공덕': '🌿 {peace} +{n} merit',
  '🌿 {peace} (공덕 +{n})': '🌿 {peace} (Merit +{n})',
  '발원 문구를 한 줄 적어 주세요': 'Please write your vow in one line',
  '참배객': 'Visitor',
  '🪷 발원 올리기 +{n} 공덕': '🪷 Offer Vow +{n} merit',
  '🪷 “{text}” — 발원이 광장에 울려 퍼집니다 (공덕 +{n})': '🪷 “{text}” — your vow echoes across the plaza (Merit +{n})',
  '🏮 소원등 +{n} 공덕': '🏮 Wish Lantern +{n} merit',
  '✨ 공동 공덕 +{n}': '✨ Group merit +{n}',
  '함께': 'Together',
  '공동 발원 — 마음이 모였습니다': 'Group vow — hearts gathered as one',
  '소원이 이루어지기를': 'May your wish come true',
  '{nick}님의 소원등': '{nick}\u2019s wish lantern',
  '🏮 소원등 띄우기 · 연못 위로 소원을 띄워요 (공덕 +15)': '🏮 Float a Wish Lantern · send a wish over the pond (Merit +15)',
  '🌿 야외 공양단': '🌿 Outdoor Offering Altar',
  '🍵 사찰 공양간': '🍵 Temple Tea House',
  /* v3.10.1 — 공양간 · 야외 공양단 3D 연출 머리 위 말풍선 */
  '🪔 향을 올려 마음을 맑힙니다': '🪔 Offering incense to clear the mind',
  '🪷 꽃 한 송이를 올립니다': '🪷 Offering a flower',
  '🍵 따뜻한 차 한 잔을 올립니다': '🍵 Offering a warm cup of tea',
  '🍵 연잎차 한 잔': '🍵 A cup of lotus-leaf tea',
  '🍚 감사히 공양합니다': '🍚 I receive this meal with gratitude',
  '🌿 마음이 고요해집니다': '🌿 My mind grows still',
  '🪷 광장 공동 발원': '🪷 Plaza Group Vow',
  '야외 공양단 · 향 · 꽃 · 차': 'Outdoor Offering Altar · Incense · Flowers · Tea',
  '사찰 공양간 · 다실 · 쉼터': 'Temple Tea House · Tea Room · Rest',
  '광장 공동 발원 · 연꽃 발원석': 'Plaza Group Vow · Lotus Vow Stone',

  /* ── 108 염주 ── */
  '108 염주': '108 Beads',
  '한 알씩, 마음을 모읍니다': 'One bead at a time, gathering the mind',
  '첫 번째 바퀴': '1st Round',
  '{ord} 번째 바퀴': '{ord} Round',
  '{n}번째 바퀴': 'Round {n}',
  '진동 켜짐': 'Vibration On',
  '진동 꺼짐': 'Vibration Off',
  '소리 켜짐': 'Sound On',
  '소리 꺼짐': 'Sound Off',
  '쓸어 넘기거나 눌러 한 알씩 굴려 보세요': 'Swipe or tap to roll one bead at a time',
  '오늘 돈 바퀴': 'Rounds Today',
  '최고 기록': 'Best Record',
  '완주 표창': 'Completions',
  '처음부터 다시 돌리기': 'Start Over',
  '108염주 완주': '108 Beads Complete',
  '한 바퀴 더': 'One More Round',
  '108염주 — 쓸어 넘기거나 눌러 한 알씩 굴립니다': '108 Beads — swipe or tap to roll one bead at a time',
  '염주 재질': 'Bead material',
  '염주 소리 켜짐/꺼짐': 'Bead sound on/off',
  '염주를 처음 자리로 되돌렸습니다': 'Beads returned to the start',
  '첫 알을 돌렸습니다': 'You rolled the first bead',
  '{n}알 — 마음이 한결 고요해집니다': '{n} beads — the mind grows calmer',
  '📿 108염주 완주!': '📿 108 Beads complete!',
  '원목': 'Wood', '흑단': 'Ebony', '비취': 'Jade', '호박': 'Amber', '백단향': 'Sandal', '자수정': 'Amethyst',
  '{name} 염주': '{name} beads',
  '삼나무 · 대추나무': 'Cedar · Jujube wood',
  '검은 나무 + 금빛 매듭': 'Black wood with golden knot',
  '청옥 · 맑은 에메랄드': 'Jade · clear emerald',
  '금빛 보석 · 반투명': 'Golden gem · translucent',
  '상아빛 · 은은한 결': 'Ivory tone · soft grain',
  '보랏빛 보석': 'Violet gem',
  '첫': '1st', '두': '2nd', '세': '3rd', '네': '4th', '다섯': '5th', '여섯': '6th', '일곱': '7th', '여덟': '8th', '아홉': '9th', '열': '10th',
  '한 모금 차에 마음이 고요해집니다.': 'With one sip of tea, the mind grows still.',
  '서두르지 않아도 괜찮습니다. 지금 이 숨이면 충분합니다.': 'It is all right not to hurry. This breath is enough.',
  '오늘 하루도 애쓰셨습니다. 잠시 쉬어 가세요.': 'You worked hard today. Rest a while.',
  '마음을 비우면 그 자리에 평안이 스며듭니다.': 'Empty the mind, and peace settles into its place.',
  '따뜻한 차처럼, 마음도 따뜻하게 식혀 보세요.': 'Like warm tea, let your heart settle warmly too.',

  /* ── 오늘의 법문 ── */
  '오늘의 법문 ·': 'Today\'s Dharma ·',
  '마음에 닿는 한 줄': 'A Line That Touches the Heart',
  '다른 법문 보기': 'Another Passage',
  '마음에 새겼습니다': 'I will keep this in heart',
  '법문': 'Dharma passages',
  '편 · 매일 자정에 새 법문이 도착합니다': ' passages · A new passage arrives every midnight',

  /* ── 소원 연등/촛불 상세 말풍선 ── */
  '{label} · {date} 점등 · {hall} 천장': '{label} · lit {date} · {hall} ceiling',
  '{name} 님의 소원': '{name}\u2019s wish',
  '{hall}의 기본 연등': 'Default lantern in the {hall}',
  '은은한 등불': 'Softly glowing lamp',
  '은은히 빛나는 기본 연등입니다. 소원을 담은 연등을 직접 달아 보세요.': 'A softly glowing temple lantern. Hang one with your own wish.',
  '수능 · 합격 기원 촛불 · {date} 점화 · {hall}': 'Exam & Success Prayer Candle · lit {date} · {hall}',
  '{name} 님의 기원': '{name}\u2019s prayer',
  '부처님 앞 기본 등불': 'Default lamp before the Buddha',
  '환한 등불': 'Bright lamp',
  '부처님 앞을 환히 밝히는 기본 등불입니다.': 'A simple lamp lighting the Buddha\u2019s altar.',
  '🏯 {hall}에서 내 {kind} 보기 →': '🏯 View my {kind} in the {hall} →',
  '{hall}에서 내 {kind}을 확인합니다': 'Viewing your {kind} at the {hall}',
  '범종이 깊이 울립니다 — 일체중생이 고통을 여의기를 🙏': 'The temple bell rings deep — may all beings be free from suffering 🙏',

  /* ── 이벤트 스팟 ── */
  '🔔 큰 범종 +30 공덕': '🔔 Great Bell +30 merit',
  '🪙 +20 공덕': '🪙 +20 merit',
  '🪨 +{n} 공덕': '🪨 +{n} merit',
  '소원 돌탑이 {n}층으로 완성되었습니다 — 소원이 정성껏 쌓였습니다 🙏 (공덕 +50)': 'The wish stone tower is complete at {n} tiers — your wishes are stacked with care 🙏 (Merit +50)',
  '새 돌탑의 첫 돌을 올렸습니다 — 돌 하나에 소원 하나 🙏': 'You placed the first stone of a new tower — one stone, one wish 🙏',
  '{n}층 돌을 올렸습니다 — 소원 {n}번째 (공덕 +10)': 'You placed stone {n} — wish number {n} (Merit +10)',
  '(오늘의 전경 감상 공덕 +30)': ' (first view today: Merit +30)',
  '🌅 +30 공덕': '🌅 +30 merit',
  '🌅 {line}': '🌅 {line}',
  '🪙 {msg}': '🪙 {msg}',
  '🧘 기도의 자리 · 큰절 올리기 (절하기)': '🧘 Prayer Seat · Offer a Full Bow',
  '🙏 기도의 자리 · 큰절 올리기 (절하기)': '🙏 Prayer Seat · Offer a Full Bow',
  '💎 불전함 · 불전 올리기 (1,000원 ~ 700,000원)': '💰 Offering Box · Make an Offering (₩1,000 – ₩700,000)',
  '🕯️ 부처님 앞 제단 · 수능기원 촛불 올리기 (3,000원)': '🕯️ Altar before the Buddha · Light a Prayer Candle (₩3,000)',
  '🏮 법당 천장 · 소원 연등 달기 (3,000원)': '🏮 Hall ceiling · Hang a Wish Lantern (₩3,000)',
  '🕯️ 제3대웅전 불단 · 수능기원 촛불 올리기 (3,000원)': '🕯️ 3rd Great Hall altar · Light a Prayer Candle (₩3,000)',
  '🏮 제3대웅전 천장 · 소원 연등 달기 (3,000원)': '🏮 3rd Great Hall ceiling · Hang a Wish Lantern (₩3,000)',
  '🏮 공양품점 · 소원 연등 · 수능 촛불 · 불전 올리기': '🏮 Offering Shop · Wish Lantern · Prayer Candle · Offering',
  '🌅 용궁 해돋이 전망 포토존 · 전경 감상': '🌅 Sunrise View Photo Spot · Enjoy the View',
  '🪨 완성된 소원 돌탑 · 새 탑 쌓기': '🪨 Completed Wish Stone Tower · Build a New Tower',
  '🪨 소원 돌탑 · 돌 하나 올리기 ({n}/{max}층)': '🪨 Wish Stone Tower · Place a Stone ({n}/{max})',
  '🔔 산언덕 큰 범종 울리기 (타종)': '🔔 Ring the Hillside Great Bell',
  '🪙 행운의 소원 연못 · 동전 던지기 (공덕 +20)': '🪙 Lucky Wish Pond · Toss a Coin (Merit +20)',
  '🔔 범종 울리기': '🔔 Ring the Temple Bell',
  '🔔 {nick}님이 큰 범종을 울립니다 — 함께 타종해 보세요': '🔔 {nick} is ringing the great bell — ring it together',
  '🏮 {nick}님의 소원등이 떠오릅니다': '🏮 {nick}\u2019s wish lantern rises',
  '🪷 {nick}님의 발원이 광장에 울려 퍼집니다': '🪷 {nick}\u2019s vow echoes across the plaza',

  /* ── 실시간 참배객 · 채팅 ── */
  '실시간 채팅 열기': 'Open live chat',
  '실시간 채팅': 'Live chat',
  '채팅 닫기': 'Close chat',
  '덕담을 나눠 보세요 (80자)': 'Share a kind word (80 chars)',
  '보내기': 'Send',
  '혼자 수행 중': 'Practicing alone',
  '함께 {n}명': '{n} here together',
  '{nick}님이 법당에 들어왔어요': '{nick} entered the hall',
  '조금 천천히 보내 주세요 🙂': 'Please slow down a little 🙂',
  '1초에 한 번만 보낼 수 있어요': 'You can send once per second',
  '{nick}님과 마주쳤어요': 'You met {nick}',
  '인사해 보세요': 'Say hello',
  '{nick}님에게 덕담을 건네 보세요': 'Share a kind word with {nick}',
  '{name} 도반님이 곁에 있어요': 'Fellow practitioner {name} is nearby',
  '말 걸어 보세요': 'Say hello',
  '{name} 도반': 'Fellow practitioner {name}',
  '도반': 'Fellow practitioner',
  '공양품점 안내 도반': 'Offering Shop Guide',
  '공양간 도반': 'Tea House Attendant',
  '푸른 솔잎': 'Blue Pine Needle', '느린 발걸음': 'Slow Steps', '연꽃마음': 'Lotus Heart', '고요한 물결': 'Still Ripple',
  '맑은 하늘': 'Clear Sky', '은은한 향': 'Faint Incense', '달빛소리': 'Moonlight Sound', '새벽이슬': 'Dawn Dew',
  '한낮햇살': 'Midday Sun', '조용한 바람': 'Quiet Wind', '산그늘': 'Mountain Shade', '연잎바람': 'Lotus Leaf Breeze',
  '산새소리': 'Mountain Birdsong', '솔바람': 'Pine Breeze', '맑은 연못': 'Clear Pond', '해질녘': 'Dusk Light',
  '연꽃바람': 'Lotus Breeze', '바다마음': 'Ocean Heart', '노을빛': 'Sunset Glow', '등대지기': 'Lighthouse Keeper',
  '동해바람': 'East Sea Wind',
  '오전 {h}:{m}': '{h}:{m} AM',
  '오후 {h}:{m}': '{h}:{m} PM',
  '{nick}님이 {kind}을 했습니다': '{nick} {kind}',
  '어서 오세요, 오늘 마음이 참 고르시네요.': 'Welcome — your mind is so serene today.',
  '부처님의 가피가 함께하시길 바랍니다.': 'May the Buddha\u2019s blessing be with you.',
  '한 걸음 오시니 마음도 한결 가볍겠습니다.': 'One step in, and the heart feels lighter.',
  '오늘 하루도 평안하기를 기원합니다.': 'Wishing you a peaceful day today.',
  '소원은 마음속에 오래 두어야 이루어집니다.': 'A wish kept long in the heart comes true.',
  '천천히 쉬어 가셔도 괜찮습니다.': 'It is all right to rest a while.',
  '마음을 내려놓으면 길이 보입니다.': 'Set down the mind, and the path appears.',
  '예솔이와 예찬이처럼 밝은 웃음이 머무시길.': 'May bright laughter, like Yeseol\u2019s and Yechan\u2019s, stay with you.',
  '연등 하나에 마음 하나, 참 좋은 인연입니다.': 'One lantern, one heart — what a lovely connection.',
  '바람 소리도 오늘은 인사를 건네네요.': 'Even the wind seems to greet you today.',
  '지금 이 자리에서 숨을 한 번 고르게 쉬어 보세요.': 'Take one even breath, right here, right now.',
  '좋은 인연은 이렇게 마주치는 데서 시작됩니다.': 'Good connections begin with a meeting like this.',
  '그 마음 새겨두겠습니다. 참 좋은 말씀이에요.': 'I will keep that in mind. What kind words.',
  '네, 그리 되기를 부처님께 빌어 드리지요.': 'Yes, let me pray to the Buddha that it may be so.',
  '함께 기도하는 마음이 모이면 더 크게 닿습니다.': 'When hearts pray together, the prayer reaches farther.',
  '고맙습니다. 오늘도 편안한 하루 되세요.': 'Thank you. Have a peaceful day today too.',
  '마음에 새기고 오래 나누시면 좋겠습니다.': 'May you keep it in your heart and share it far.',
  '이 자리에서 잠시 마음을 가다듬어 보셔요.': 'Take a moment to settle your mind right here.',

  /* ── 공통 안내/오류 ── */
  '연등에 적을 이름을 먼저 적어 주세요': 'Please enter a name for the lantern first',
  '소원을 한 줄 적어 주세요': 'Please write your wish in one line',
  '수험생(기도 대상) 이름을 적어 주세요': 'Please enter the student\u2019s (or person\u2019s) name',
  '합격 기원 문구를 적어 주세요': 'Please write a prayer for success',
  '팔자 좋은': 'Lucky',
  '예) 가족 모두 건강하고 행복하길': 'e.g. May my family be healthy and happy',
  '예) 가족 모두 건강하고 소원이 이루어지길': 'e.g. May my family be healthy and all wishes come true',
  '이름': 'Name',
  '불전 올리기 (1,000원 ~ 700,000원)': 'Make an Offering (₩1,000 – ₩700,000)',
  '닫기': 'Close',
  '기본': 'None',

  /* ── v3.13.0 아바타 꾸미기 대폭 확장 (의상 · 머리모양 · 모자 · 소품) ── */
  '법복 · 의상': 'Robe · Outfit',
  '머리모양': 'Hairstyle',
  '수행자 장삼': 'Practitioner Jangsam',
  '긴 자락과 흰 깃의 장삼': 'A long jangsam robe with a white collar',
  '선비 도포': 'Scholar Dopo',
  '넓은 소매와 깃을 갖춘 도포': 'A dopo robe with wide sleeves and collar',
  '수묵 두루마기': 'Ink-Wash Durumagi',
  '먹빛 무늬가 흐르는 두루마기': 'A durumagi coat with flowing ink motifs',
  '비단 한복': 'Silk Hanbok',
  '금빛 자락의 붉은 비단 한복': 'A crimson silk hanbok with golden hems',
  '금수 가사': 'Gold-Embroidered Kasaya',
  '금실로 수놓은 붉은 가사': 'A crimson kasaya embroidered in gold thread',
  '기본 머리': 'Basic Hair',
  '단정한 동자승 · 동녀승 머리': 'Neat novice haircut or bun',
  '포니테일': 'Ponytail',
  '뒤로 높이 묶은 산뜻한 머리': 'A fresh high ponytail tied at the back',
  '쪽머리': 'Bun',
  '비녀로 고정한 단아한 쪽머리': 'A graceful bun held with a hairpin',
  '단발머리': 'Bob Cut',
  '턱선 아래로 가지런한 단발': 'A neat bob falling below the jaw',
  '상투': 'Topknot',
  '정수리에 올린 선비의 상투': 'A scholar\u2019s topknot gathered on the crown',
  '긴 생머리': 'Long Straight Hair',
  '허리까지 흐르는 긴 생머리': 'Long straight hair flowing to the waist',
  '양갈래': 'Twin Tails',
  '좌우로 묶은 발랄한 양갈래': 'Lively twin tails tied on both sides',
  '웨이브 장발': 'Wavy Long Hair',
  '물결처럼 흐르는 웨이브 장발': 'Wavy long hair flowing like ripples',
  '두건': 'Headscarf',
  '이마를 감싸 매듭지은 두건': 'A cloth headscarf knotted around the brow',
  '죽립 삿갓': 'Bamboo Leaf Hat',
  '납작하게 엮은 푸른 대나무 삿갓': 'A flat-woven green bamboo hat',
  '털 비니': 'Knit Beanie',
  '방울 달린 포근한 털모자': 'A cozy knit beanie with a pom-pom',
  '선비 유건': 'Scholar Yugeon',
  '검은 천으로 지은 선비의 관': 'A black cloth scholar\u2019s cap',
  '전통 흑립 갓': 'Traditional Black Gat',
  '선비의 검은 대나무 갓': 'A black bamboo hat of scholars',
  '백립 갓': 'White Gat',
  '맑은 옥빛 띠의 흰 갓': 'A white gat with a clear jade band',
  '꽃 화관': 'Flower Crown',
  '들꽃을 엮어 두른 화관': 'A crown woven from wildflowers',
  '금빛 연꽃관': 'Golden Lotus Crown',
  '황금 연꽃잎으로 빚은 관': 'A crown crafted from golden lotus petals',
  '복주머니': 'Lucky Pouch',
  '허리춤에 찬 붉은 복주머니': 'A red lucky pouch hung at the waist',
  '호리병': 'Gourd Bottle',
  '손에 든 조롱박 호리병': 'A gourd bottle held in hand',
  '접이식 부채': 'Folding Fan',
  '손에 든 흰 접이식 부채': 'A white folding fan in hand',
  '두루마리': 'Scroll',
  '손에 든 경전 두루마리': 'A sutra scroll held in hand',
  '108염주 목걸이': '108-Bead Mala Necklace',
  '가슴깊이 늘어뜨린 긴 염주': 'A long mala necklace hanging to the chest',
  '육환장': 'Six-Ring Staff',
  '고리가 여섯 개 달린 수행 지팡이': 'A practitioner\u2019s staff with six rings',

  /* ── v3.13.0 채팅 탭 · 비공개 광장 · 친구/단체방 ── */
  '채팅 종류': 'Chat type',
  '🪷 법당 실시간': '🪷 Hall Live',
  '👥 친구 · 단체방': '👥 Friends · Groups',
  '지금 법당에 모인 참배객과 나누는 실시간 대화예요 · 지난 대화는 남지 않아요': 'Live chat with visitors in the hall right now · previous messages are not kept',
  '1:1 대화': '1:1 chat',
  '받은 친구 요청': 'Friend requests',
  '친구 요청을 보냈어요': 'Sent you a friend request',
  '수락': 'Accept',
  '거절': 'Decline',
  '단체방 · 1:1 대화': 'Groups · 1:1 chats',
  '새 단체방': 'New group',
  '아직 대화방이 없어요. 친구를 골라 1:1 또는 단체방을 만들어 보세요.': 'No chats yet. Pick friends to start a 1:1 or group chat.',
  '{n}명 참여 중': '{n} in chat',
  '{n}명': '{n}',
  '내 친구': 'My Friends',
  '아직 친구가 없어요. 아래에서 닉네임으로 찾거나 함께 있는 참배객에게 요청해 보세요.': 'No friends yet. Search by nickname below or ask someone nearby.',
  '삭제': 'Remove',
  '보낸 요청': 'Sent requests',
  '수락을 기다리는 중': 'Waiting for acceptance',
  '취소': 'Cancel',
  '함께 있는 참배객': 'Visitors here now',
  '지금 함께 접속한 참배객이 없어요.': 'No other visitors are online right now.',
  '지금 접속 중': 'Online now',
  '친구 추가': 'Add friend',
  '친구 찾기': 'Find Friends',
  '닉네임 또는 아이디 검색': 'Search nickname or ID',
  '검색': 'Search',
  '찾는 중…': 'Searching…',
  '검색 결과가 없어요.': 'No results found.',
  '요청 보냄': 'Requested',
  '친구 요청': 'Add friend',
  '목록으로': 'Back to list',
  '초대': 'Invite',
  '나가기': 'Leave',
  '한 번 더 누르면 나가요': 'Tap again to leave',
  '초대할 친구를 고르세요': 'Choose a friend to invite',
  '초대할 수 있는 친구가 없어요.': 'No friends left to invite.',
  '첫 메시지를 보내 대화를 시작해 보세요.': 'Send the first message to start chatting.',
  '메시지를 입력하세요 (200자)': 'Type a message (200 chars)',
  '새 단체방 만들기': 'Create a New Chat',
  '친구를 고르세요 — 1명은 1:1, 2명 이상은 단체방': 'Pick friends — 1 friend for 1:1, 2 or more for a group',
  '방 이름 (비워 두면 자동으로 정해져요)': 'Room name (leave blank to auto-name)',
  '먼저 친구를 추가해 주세요.': 'Please add a friend first.',
  '1:1 대화 시작': 'Start 1:1 chat',
  '단체방 만들기 ({n}명)': 'Create group ({n})',
  '대화방을 열 수 없어요': 'Could not open the chat',
  '이 대화방에 참여할 수 없어요': 'You cannot access this chat',
  '대화방을 만들지 못했어요': 'Could not create the chat',
  '이제 친구예요!': 'You are now friends!',
  '친구 요청을 보내지 못했어요': 'Could not send the friend request',
  '수락하지 못했어요': 'Could not accept',
  '정리했어요': 'Done',
  '친구를 초대했어요': 'Friend invited',
  '초대하지 못했어요': 'Could not invite',
  '대화방에서 나왔어요': 'You left the chat',
  '메시지를 보내지 못했어요': 'Could not send the message',

  /* ── v3.15.0 뒷산 다보산 · 다보탑 · 마애여래불 ── */
  '뒷산 다보탑': 'Dabotap on the Back Mountain',
  '마애여래불': 'Rock-carved Buddha',
  '뒷산 · 마애여래불': 'Back Mountain · Rock-carved Buddha',
  '뒷산 다보산 · 오색 소원 리본': 'Dabotsan · Five-coloured Wish Ribbons',
  '소원 리본 소나무': 'Wish Ribbon Pine',
  '🎋 소원 리본 소나무': '🎋 Wish Ribbon Pine',
  '🙏 마애여래불께 기원 삼배': '🙏 Three Bows to the Rock-carved Buddha',
  '🙏 마애여래불께 삼배를 올립니다': '🙏 Offering three bows to the rock-carved Buddha',
  '🙏 마애여래불께 삼배를 올립니다 — 1배 · 2배 · 3배': '🙏 Offering three bows to the rock-carved Buddha — 1 · 2 · 3',
  '🙏 마애여래불께 기원 삼배 (공덕 +{n})': '🙏 Three bows to the rock-carved Buddha (merit +{n})',
  '🙏 다보탑 앞 기원 합장 (공덕 +{n})': '🙏 Pray with joined palms before Dabotap (merit +{n})',
  '🕉️ 다보탑 탑돌이 · 합장하며 탑 돌기 (1·3·7바퀴 금빛 고리)': '🕉️ Dabotap Circumambulation · walk around the pagoda with joined palms (golden rings at laps 1·3·7)',
  '🎋 소원 리본 소나무 · 소원 보기 (공덕 +{n})': '🎋 Wish Ribbon Pine · read a wish (merit +{n})',
  '🕉️ 탑돌이 멈추기 · {n}바퀴': '🕉️ Stop circumambulation · {n} laps',
  '🕉️ 탑돌이 출석 +{n} 공덕': '🕉️ Circumambulation attendance +{n} merit',
  '🕉️ 오늘의 탑돌이 출석 보너스 +{n} 공덕 — 합장하고 다보탑을 세 번 도는 길을 오릅니다': '🕉️ Today\u2019s circumambulation attendance bonus +{n} merit — join your palms and walk the three rounds around Dabotap',
  '🕉️ 다보탑 탑돌이 — 합장하며 탑을 도는 길 (이동하면 멈춥니다)': '🕉️ Dabotap circumambulation — walk around the pagoda with joined palms (move to stop)',
  '🕉️ 탑돌이를 마쳤습니다 · {n}바퀴': '🕉️ Circumambulation finished · {n} laps',
  '첫 바퀴 — 금빛 나선 고리가 탑을 감고 연꽃이 떠오릅니다': 'First lap — a golden spiral ring wraps the pagoda and lotus flowers rise',
  '세 바퀴 — 삼보의 길, 금빛 고리와 연꽃이 환히 피어오릅니다': 'Three laps — the path of the Three Jewels; golden rings and lotus flowers glow bright',
  '일곱 바퀴 — 칠보탑돌이를 이루었습니다': 'Seven laps — the seven-round circumambulation is complete',
  '🕉️ {n}바퀴 +{m} 공덕': '🕉️ {n} laps +{m} merit',
  '🕉️ 탑돌이 {n}바퀴 · {line} (공덕 +{m})': '🕉️ Circumambulation {n} laps · {line} (merit +{m})',
  '🕉️ 탑돌이 {n}바퀴 · 합장 보행 (공덕 +{m})': '🕉️ Circumambulation {n} laps · walking with joined palms (merit +{m})',
  '🙏 다보탑 기원 +{n} 공덕': '🙏 Prayer at Dabotap +{n} merit',
  '🙏 다보탑 앞에서 합장 기원합니다 — 꼭대기 보주에서 금빛 빛 파동이 번집니다 (오늘의 첫 기원 공덕 +{n})': '🙏 Joining palms in prayer before Dabotap — golden ripples rise from the orb at the top (first prayer today +{n} merit)',
  '🙏 다보탑 앞에서 합장 기원합니다 — 보주에서 빛 파동이 떠오릅니다 (공덕 +{n})': '🙏 Joining palms in prayer before Dabotap — ripples of light rise from the orb (merit +{n})',
  '거대한 화강암 절벽의 아치 감실에 앉으신 <b>마애여래좌상</b> 앞입니다. 제단에 향이 피어오르고 두 촛불이 환히 타오릅니다. 제단 앞에서 세 번 절하며 소원을 올려 보세요 — 등 뒤 <b>광배</b>가 금빛으로 점등합니다.': 'You stand before the <b>seated rock-carved Buddha</b>, set in an arched niche of a great granite cliff. Incense rises from the altar and two candles burn brightly. Offer three bows before the altar — the <b>halo</b> behind the Buddha lights up in gold.',
  '오늘의 소원 한 줄 (이 기기에만 저장됩니다)': 'One line of today\u2019s wish (saved only on this device)',
  '예) 가족 모두 건강하고 평안하기를': 'e.g. May all my family be healthy and at peace',
  '오늘의 마애불 기원 <b>{n}번</b> · 첫 기원에 공덕 +{m} · 삼배마다 공덕 +{k}': 'Rock-carved Buddha prayers today <b>{n}</b> · first prayer +{m} merit · each bow +{k} merit',
  '🙏 마애불 첫 기원 +{n} 공덕': '🙏 First prayer to the rock-carved Buddha +{n} merit',
  '소원: “{w}”': 'Wish: “{w}”',
  '(오늘의 첫 마애불 기원 공덕 +{n})': '(first rock-carved Buddha prayer today +{n} merit)',
  '{n}배 +{m} 공덕': '{n} bows +{m} merit',
  '다보산 오솔길과 광장 곁에 선 <b>소나무</b>마다 <b>오색 소원 리본</b>과 나무 목패가 바람에 살랑입니다. 리본 하나에 소원을 담아 보세요.': 'On every <b>pine</b> beside the Dabotsan trail and plaza, <b>five-coloured wish ribbons</b> and wooden tags sway in the wind. Hang a wish on a ribbon.',
  '오늘의 소원 한마디': 'Today\u2019s wish line',
  '오늘 이 소나무에 매단 리본 <b>{n}</b> · 하루 첫 리본에 공덕 +{m}': 'Ribbons hung on this pine today <b>{n}</b> · first ribbon of the day +{m} merit',
  '1개 ✓': '1 ✓',
  '0개': '0',
  '리본 다시 보기': 'View the ribbon again',
  '소원 리본 매달기 · 공덕 +{n}': 'Hang a wish ribbon · merit +{n}',
  '🎋 소원 리본 +{n} 공덕': '🎋 Wish ribbon +{n} merit',
  '🎋 소원 리본을 매달았습니다 — 바람이 소원을 다보산 너머로 전합니다 (공덕 +{n})': '🎋 You hung a wish ribbon — the wind carries your wish over Dabotsan (merit +{n})',
  '🎋 리본이 바람에 살랑입니다 — 마음의 소원을 다시 한번 담아 보세요': '🎋 The ribbons flutter in the wind — set the wish of your heart once more'
};

/* v3.9.0 구조화 문구의 영어판은 STRINGS.en 을 t() 로 읽어도 찾을 수 있게 보조 */
const STRUCT_ALIAS = {};

let locale = 'ko';

export const LANG_KEY = 'onlineTemple.lang';
export const LOCALE_EVENT = 'temple:locale';

/** 첫 방문: 저장값(localStorage) → 없으면 navigator.language 가 ko 로 시작하면 ko, 그 외는 en */
export function detectLocale() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ko' || saved === 'en') return saved;
  } catch (e) { /* 저장소 접근 불가 */ }
  let nav = '';
  try {
    nav = (typeof navigator !== 'undefined' && (navigator.language || (navigator.languages && navigator.languages[0]))) || 'ko';
  } catch (e) { nav = 'ko'; }
  return /^ko(\b|-|_)/i.test(String(nav)) ? 'ko' : 'en';
}

locale = detectLocale();
if (typeof document !== 'undefined') {
  try { document.documentElement.lang = locale; } catch (e) { /* 무시 */ }
}

/** 현재 언어의 구조화 문구 묶음 (기본 ko) */
export function T() {
  return STRINGS[locale] || STRINGS.ko;
}
export function getLocale() { return locale; }
export function isEn() { return locale === 'en'; }
/** 언어별 문자열 선택 */
export function loc(ko, en) { return locale === 'en' ? en : ko; }

/** '{name}' 자리표시자 치환 */
export function fmt(str, vars) {
  return String(str == null ? '' : str).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? String(vars[k]) : m));
}

/** 한국어 원문을 현재 언어로 번역 (없으면 원문 유지) */
export function t(str, vars) {
  let out = str;
  if (locale === 'en' && str != null) {
    const key = String(str);
    if (Object.prototype.hasOwnProperty.call(EN_PHRASES, key)) out = EN_PHRASES[key];
    else out = translatePattern(key) ?? key;
  }
  return vars ? fmt(out, vars) : out;
}

/* 숫자·형식이 섞인 문장용 규칙 (DOM 자동 번역에서도 사용) */
const EN_RULES = [
  [/^([\d,]+)원$/, '₩$1'],
  [/^오늘 ([\d,]+)번$/, 'Today ×$1'],
  [/^([\d,]+)배$/, '$1 bows'],
  [/^\+([\d,]+) 공덕$/, '+$1 merit'],
  [/^공덕 \+([\d,]+)$/, 'Merit +$1'],
  [/^([\d,]+)알 — 마음이 한결 고요해집니다$/, '$1 beads — the mind grows calmer']
];
function translatePattern(s) {
  for (const [re, rep] of EN_RULES) { if (re.test(s)) return s.replace(re, rep); }
  return null;
}

/** 언어 바꾸기 (localStorage 저장 · <html lang> · DOM 재번역 · temple:locale 이벤트) */
export function setLocale(next) {
  if (next !== 'ko' && next !== 'en') return locale;
  const changed = next !== locale;
  locale = next;
  try { localStorage.setItem(LANG_KEY, locale); } catch (e) { /* 무시 */ }
  try { document.documentElement.lang = locale; } catch (e) { /* 무시 */ }
  if (typeof document !== 'undefined') applyLocaleToDom();
  if (changed && typeof window !== 'undefined') {
    try { window.dispatchEvent(new CustomEvent(LOCALE_EVENT, { detail: { locale: locale } })); } catch (e) { /* 무시 */ }
  }
  return locale;
}
export function toggleLocale() {
  return setLocale(locale === 'en' ? 'ko' : 'en');
}

/* ============================================================
   DOM 자동 번역 — 사전에 있는 한국어 텍스트/속성/HTML 만 바꾸고
   언어를 되돌리면 원래 한국어로 복원한다.
   ============================================================ */
const TEXT_STORE = new WeakMap();   // Text node -> { orig, out }
const ATTR_STORE = new WeakMap();   // Element -> Map(attr -> { orig, out })
const HTML_STORE = new WeakMap();   // Element[data-i18n-html] -> { orig, out }
const DOM_ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
let observer = null;

export const HTML_EN = {
  authNoteLogin: 'First time here? Open the <b>Sign Up</b> tab to choose a dharma name and enter',
  authNoteRegister: 'You can change your dharma name and character anytime in <b>My Profile · Settings</b>',
  settingsNote1: '<b>Great Hall cushions</b> — 64 in the 1st Great Hall and 40 in the 2nd Great Hall. Near an empty cushion, press <b>Bow</b> to sit there and offer three full bows.',
  settingsNote2: 'Across the arch bridge you will find the <b>2nd Great Hall with the Reclining Buddha</b> and the <b>towering golden Standing Buddha</b>. Fellow practitioners practicing with you now: <b id="devoteeCount">20</b>.',
  audioCredit: 'Chant audio — “Yeombul-sori 1” Kim Yong-bae (CC BY 4.0) · “Mountain_Naebyeonsan Silsangsa_Chant, Moktak, Birds and Cicadas” Jeonju Information & Culture Industry Agency (Korea Open Government License Type 1) · Source: Korea Copyright Commission Free Use',
  shopLead: 'Offerings for the Buddha are prepared here. Whatever you choose goes straight before the Buddha of <b>the Great Hall you select</b>.',
  payNotice: 'This is currently a <b>web test version</b>, so no real payment is taken. In the Google Play app you can use <b>in-app purchase</b> for ₩3,000 each.',
  payNoticeDonate: 'This is currently a <b>web test version</b>, so no real payment is taken. In the Google Play app you can make an offering to the box through <b>in-app purchase</b>.',
  deleteNotice: 'Your account details (username, dharma name, gender) and sign-in session will be <b>deleted immediately</b> and cannot be recovered. Lantern, candle and offering records saved on this device will also be erased.',
  quoteCount: 'Dharma passages <b id="quoteTotal">24</b> · A new passage arrives every midnight',
  settingsNoteSave: 'Save & Close'
};

function hasKo(s) { return /[\uac00-\ud7a3]/.test(s || ''); }

function translateCore(core) {
  if (Object.prototype.hasOwnProperty.call(EN_PHRASES, core)) return EN_PHRASES[core];
  return translatePattern(core);
}
function translateRaw(raw) {
  if (!hasKo(raw)) return null;
  const m = String(raw).match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m) return null;
  const out = translateCore(m[2]);
  if (out == null) return null;
  return m[1] + out + m[3];
}

function applyTextNode(node) {
  if (locale !== 'en' || !node || node.nodeType !== 3) return;
  const cur = node.nodeValue;
  if (!hasKo(cur)) return;
  let st = TEXT_STORE.get(node);
  if (!st || st.orig !== cur) {
    const out = translateRaw(cur);
    if (out == null) return;
    st = { orig: cur, out: out };
    TEXT_STORE.set(node, st);
  }
  if (node.nodeValue !== st.out) node.nodeValue = st.out;
}
function restoreTextNode(node) {
  const st = TEXT_STORE.get(node);
  if (st && node.nodeValue === st.out) node.nodeValue = st.orig;
}

function applyAttr(el, name) {
  if (locale !== 'en' || !el || el.nodeType !== 1) return;
  const cur = el.getAttribute(name);
  if (!hasKo(cur)) return;
  let map = ATTR_STORE.get(el);
  if (!map) { map = new Map(); ATTR_STORE.set(el, map); }
  let st = map.get(name);
  if (!st || st.orig !== cur) {
    const out = translateRaw(cur);
    if (out == null) return;
    st = { orig: cur, out: out };
    map.set(name, st);
  }
  if (el.getAttribute(name) !== st.out) el.setAttribute(name, st.out);
}
function restoreAttr(el, name) {
  const map = ATTR_STORE.get(el);
  if (!map) return;
  const st = map.get(name);
  if (st && el.getAttribute(name) === st.out) el.setAttribute(name, st.orig);
}

function applyHtmlEl(el) {
  if (locale !== 'en' || !el || el.nodeType !== 1) return;
  const key = el.getAttribute('data-i18n-html');
  const en = HTML_EN[key];
  if (!en) return;
  const cur = el.innerHTML;
  let st = HTML_STORE.get(el);
  if (!st || (cur !== st.out && cur !== st.orig)) {
    st = { orig: cur, out: en };
    HTML_STORE.set(el, st);
  }
  if (el.innerHTML !== st.out) el.innerHTML = st.out;
}
function restoreHtmlEl(el) {
  const st = HTML_STORE.get(el);
  if (st && el.innerHTML === st.out) el.innerHTML = st.orig;
}

function walkRoot(root, fnText, fnEl) {
  if (!root) return;
  if (root.nodeType === 3) { fnText(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 9) return;
  const stack = [root];
  while (stack.length) {
    const node = stack.pop();
    if (node.nodeType === 1) {
      fnEl(node);
      if (node.getAttribute && node.getAttribute('data-i18n-html')) continue; // 내부는 통째로 처리
      for (let i = node.childNodes.length - 1; i >= 0; i--) {
        const c = node.childNodes[i];
        if (c.nodeType === 1) stack.push(c);
        else if (c.nodeType === 3) fnText(c);
      }
    } else if (node.nodeType === 9) {
      for (let i = node.childNodes.length - 1; i >= 0; i--) stack.push(node.childNodes[i]);
    }
  }
}

function applyTree(root) {
  walkRoot(root, applyTextNode, (el) => {
    if (el.getAttribute && el.getAttribute('data-i18n-html')) applyHtmlEl(el);
    for (const a of DOM_ATTRS) applyAttr(el, a);
  });
}
function restoreTree(root) {
  if (!root) return;
  if (root.nodeType === 3) { restoreTextNode(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 9) return;
  const all = root.nodeType === 9 ? root.documentElement : root;
  const walker = document.createTreeWalker(all, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = walker.currentNode;
  while (n) {
    if (n.nodeType === 3) restoreTextNode(n);
    else {
      if (n.getAttribute && n.getAttribute('data-i18n-html')) restoreHtmlEl(n);
      for (const a of DOM_ATTRS) restoreAttr(n, a);
    }
    n = walker.nextNode();
  }
}

function applyLocaleToDom() {
  if (typeof document === 'undefined') return;
  try {
    document.title = locale === 'en' ? 'Yonggungsa — Temple of Wishes (3D)' : '용궁사 — 소원이 이루어지는 절 (3D)';
  } catch (e) { /* 무시 */ }
  const root = document.body || document.documentElement;
  if (!root) return;
  if (locale === 'en') {
    applyTree(root);
    startObserver();
  } else {
    stopObserver();
    restoreTree(root);
  }
}

function onMutations(muts) {
  if (locale !== 'en') return;
  for (const m of muts) {
    if (m.type === 'characterData') applyTextNode(m.target);
    else if (m.type === 'attributes') applyAttr(m.target, m.attributeName);
    else if (m.type === 'childList') {
      for (const n of m.addedNodes) {
        if (n.nodeType === 3) applyTextNode(n);
        else if (n.nodeType === 1) applyTree(n);
      }
    }
  }
}
function startObserver() {
  if (observer || typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
  observer = new MutationObserver(onMutations);
  observer.observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: DOM_ATTRS.concat(['data-i18n-html'])
  });
}
function stopObserver() {
  if (observer) { try { observer.disconnect(); } catch (e) { /* 무시 */ } observer = null; }
}

/** 앱 시작 시 한 번 부르면 정적 HTML 번역 + 이후 동적 DOM 자동 번역 시작 */
export function startDomLocalizer() {
  if (typeof document === 'undefined') return;
  const go = () => applyLocaleToDom();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
}

/* 하위 호환 export (기존 game.js import 이름 유지) */
export { applyLocaleToDom as localizeDom, STRUCT_ALIAS };
