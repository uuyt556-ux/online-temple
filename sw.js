/* 용궁사 — 소원이 이루어지는 절 (v3.10.1) 서비스 워커 · 캐시 online-temple-v3.10.1
   v3.2.0: 저작권 프리 공유저작물 염불 음원으로 교체(banya/cheonsu)
   v3.2.1: 금동불좌상 사진 릴리프 교체 · 캐릭터 얼굴 개선 · 해안 절벽과 바다 배경
   v3.2.2: 108염주 3D·소리·진동·재질 개편
   v3.2.4: 실시간 채팅 안정화 · v3.2.3: 실시간 참배객 마주침 · 채팅 · 머리 위 말풍선
   v3.2.5: 108염주 입체 개편(Canvas 3D 염주 고리 · 스와이프/탭 · 나무 부딪힘 소리 · 진동 · 6가지 재질)
   v3.3.0: 전통 아치 다리 · 제2대웅전 삼존불 · 황금 부처님 입상과 불전함 · 구역 빠른 이동
   v3.3.1: 제2대웅전 삼존불을 보내주신 황금 좌불상 사진의 입체 릴리프(광배·연화좌 포함)로 교체 ·
           입상 광장에 계단식 석조 기단·수인 입상·햇살 광배·빛기둥 · 기도 자리(방석 8석)와 불전함 ·
           입장 화면 하단 '원철프로그램연구소' 제작 표기
   v3.3.2: 다리 건너 입상 광장의 부처님 동상을 대표님이 보내주신 석조 부처님 입상 사진의
           입체 릴리프(높이맵·노멀맵·석조 뒷면 볼륨·2단 연꽃 대좌 복원)로 교체 ·
           새 석상 비율에 맞춰 햇살 광배·빛기둥 크기/밝기 조율
   v3.3.3: 108염주 알 소리 보강(재질별 나무/옥 음색 · 전용 fx 버스 · 모바일 제스처 오디오 잠금 해제 ·
           '소리 켜짐/꺼짐' 토글) · 제2대웅전 천장 연등 자리와 불단 촛불 자리 추가(법당에 맞게 배치)
   v3.4.0: 두 번째 전통 아치 목교(제2대웅전 섬 ↔ 산언덕 오르막) · 산언덕 전망대와 돌난간 ·
           산언덕 제3대웅전(금동불좌상 릴리프·후불 만다라·방석 24석·불전함·연등·촛불) ·
           산언덕 큰 범종각(기단·4기둥·단청 지붕·종대·당목·대형 청동 범종 타종) ·
           이벤트 스팟 3곳(행운의 소원 연못 동전 던지기 · 소원 돌탑 쌓기 · 해돋이 전망 포토존) ·
           구역 빠른 이동 5곳 추가(소원 연못 · 제3대웅전 · 큰 범종각 · 해돋이 전망 포토존 · 소원 돌탑)
   v3.4.1: 산언덕 꼭대기 입구를 2단 석조 기단·굵은 붉은 기둥 4기·단청 들보·맞배 기와지붕·금빛 현판
           「해탈문」·연꽃 봉오리 장식의 웅장한 대문으로 개편(돌난간 개구부 확장·입구 돌길 확장·
           안내 표지판·석등 정리) · 제3대웅전 기단 앞으로 넓은 3단 석조 계단(폭 6.4m)을 돌출시켜
           마당→계단→마루→방석→불전함까지 걸어 들어갈 수 있게 진입 판정·지면 높이 수정
   v3.4.2: 산언덕 큰 범종을 캐릭터 눈높이로 내리고(종구 기단 위 0.74m · 당좌 1.36m) 늘어난 현수 사슬·
           당목 줄·당목 걸이대·타종 각도·충돌 반경 동기화 · 제2대웅전 기단 앞으로 3단 석조 계단
           (폭 6.4m · 깊이 1.35m) 돌출 및 계단/기단 진입 판정·지면 높이 수정(HALL3과 같은 양식) ·
           배경음(BGM) 출력 배율 45% 로 낮춰 염불소리가 또렷이 들리도록 밸런스 조정
   v3.4.3: 산언덕 남쪽 가장자리에서 바다 건너 12지신 동상 광장으로 이어지는 세 번째 전통 아치 목교와
           해상 석조 테라스 광장(화강암 12지신 석상 12기·한자/한글 띠 명패·황토 담장·붉은 기둥·단청 띠·기와 담장·소나무) ·
           중앙 태극·방위석 제단(오늘의 수호신 점괴·순례 스탬프) · 12지신 수호신 참배(공덕 +15, 하루 1회 띠별 · 12띠 완성 +50) ·
           구역 이동 '12지신 광장' 추가 · 불전함 금액 버튼에 2,000원·3,000원 추가 ·
           법당 자동 안내 배너·도반 안내 배너 10초 후 자동 숨김(고정 버튼으로 언제든 실행)
   v3.4.4: 산언덕 꼭대기 마당(해탈문 안쪽 평지)을 사방으로 크게 넓혀 남쪽 다리 어귀·범종각 앞뒤·제3대웅전 둘레를 모두 걸을 수 있게 함
           (평지 타원 29.5×25m · 지형/돌난간 메시·판정 동기화 · 해탈문 0.25m 서쪽 이동) · 범종각을 (85.55, 4.7) 로 옮겨 앞·서·남 통로 3m 확보 ·
           세 번째 다리(BRIDGE3) 어귀를 z 11.9 로 옮기고 폭 확장(안쪽 2.9m · 마루 3.8m · 12지신 광장 어귀 개구부 확장) ·
           석등·표지판을 통로 밖 난간가·여유 공간으로 정리(남쪽 난간가 석등 2기 · 전망대 앞 통로 확보)
   v3.5.0: 제1대웅전 서쪽(왼쪽) 네 번째 전통 아치 목교(BRIDGE4 · 실폭 3.2m)와 사천왕 입구 천왕문(사천왕 4기 · 비파·칼·용/여의주·보탑 · 이름표·안내도) ·
           아주 큰 치유의 공원(잔디·원형 산책로·석등·소나무/활엽수/꽃나무·치유의 정자·인연의 쉼터) ·
           중앙 연꽃 연못과 근엄한 금동 대불(연화대좌 · 높이 약 18m) · 이벤트(대불 참배 +30 · 소원 연꽃 띄우기 +15 · 치유 한마디 뽑기 +20) ·
           구역 이동 '🌿 치유의 공원' · 다리 위로 삐져나오던 가장자리 바위 정리(BRIDGE1~4) · 수직 빛줄기(빛기둥) 삭제
   v3.5.1: 치유의 공원 중앙 연못의 대불을 대표님이 보내주신 참고 사진의 청동 대불로 교체 —
           녹청(patina) 청동 바탕 + 금빛 두광·배광 아치 · 연꽃 부조가 있는 타원형 거신광(뒷면 청동판 마감) ·
           나발 육계·백호·반쯤 감은 눈·긴 귓불 · 오른손 시무외인·왼손 받친 수인 · 통견 법의 주름 ·
           두 겹 청동 연화대좌(복련·앙련) · 높이 약 18.6m · 위치/방향 유지
   v3.5.2: 치유의 공원 대불을 대표님이 보내주신 사진을 배경만 지운 실사 PNG 패널 그대로 교체 —
           사진 외곽선을 그대로 따라 내려온 두께 0.45 청동 배광판(녹청 청동 옆면 · 뒷면 동심 거신광 홈 + 8엽 연꽃 문양) ·
           실사 연화대좌 밑면이 화강암 좌대 위 청동 원판·테에 얹힘 · 높이 약 19.2m · 위치/방향 유지
   v3.5.3: 안내판 글자 잘림 수정 — 모든 안내판(makeBoardSign 6종 · 길안내 표지판 · 소원 돌탑 돌판 · 전망대 표지석)을
           1024px 캔버스 + measureText 자동 맞춤(drawBoardText)으로 다시 그려 좌우·상하 여백 안에 글자가 다 들어가게 하고,
           게시판 기둥을 뒤로 돌려 글자를 가리지 않게 · 천왕문 안내도를 다리 끝 석등에 가리지 않는 남쪽 잔디(다리 쪽을 향해)로,
           천왕문 안쪽 치유의 공원 안내판을 문 안쪽 길가(북서쪽 · 길을 향해)로 옮김 ·
           한지 톤 미니멀 첫 화면(스플래시) + 회원가입·로그인 게이트(계정/법명/캐릭터) + 설정의 로그인 계정·로그아웃 ·
           js/auth.js 추가 · sw 캐시 online-temple-v3.5.3
   v3.6.0: Google Play 인앱결제(Digital Goods API) 연동 — TWA 앱(?source=twa&channel=play)에서 소원 연등 3,000원 ·
           수능기원 촛불 3,000원 · 불전(시주) 1,000~700,000원 프리셋(소모성 상품, PaymentRequest + consume) 결제 ·
           일반 웹 브라우저는 기존 테스트 모달 fallback 유지 · 결제 직전 입력값 보관 + listPurchases 복구 ·
           회원 탈퇴(설정 → 확인 모달 → POST /api/auth/delete, 계정·세션 즉시 삭제) · 개인정보처리방침(privacy.html) 추가 ·
           sw 캐시 online-temple-v3.6.0
   v3.7.0: 12지신 광장 등 월드 좌표 잘림 수정(Worker ±60 → ±150 · 12지신 점괘 보면 지인 캐릭터가 사라지던 문제) ·
           생존 신호(hb) 4초 고정 전송 + 서버 활성 30초로 보강(모달 열어 가만히 있어도 사라지지 않음) ·
           🎨 아바타 꾸미기(법복 색·가사 색·머리/모자·염주/소품 — 무료 기본 + 공덕 해금) ·
           실시간 참배객 아바타 동기화(join·pos·hb·state) · Worker users.avatar 저장(POST /api/auth/avatar) ·
           js/deco.js 추가 · sw 캐시 online-temple-v3.7.0
   v3.8.0: 🏮 공양품점(법물점) — 제1대웅전 앞마당 남동쪽 모서리의 기와 한옥 상점(진열대: 소원 연등·수능 촛불·염주·목탁 ·
           현판 「공양품점」 · drawBoardText 안내판 · 상점 안내 도반) · 구역 이동 '🏮 공양품점' 추가 ·
           상점 시트(소원 연등 3,000원 · 수능기원 촛불 3,000원 · 불전 올리기 · 🎨 아바타 꾸미기) ·
           연등·촛불 시트에서 올릴 법당(제1·제2·제3대웅전) 선택 → 선택한 대웅전 부처님 앞에 실제 연등·촛불 표시 ·
           구매 완료 말풍선의 「대웅전에서 내 공양 보기」 바로 이동 버튼 ·
           Play 1회성 인앱 상품 한도에 맞춰 불전 최고 금액 1,000,000원 → 700,000원(SKU temple_donate_1000000 유지) ·
           sw 캐시 online-temple-v3.8.0
   v3.8.1: 🕯️ 수능기원 촛불 앞 명패 — 제1·제2·제3대웅전 모두 촛불 앞쪽(참배객 쪽)에 세우고 글자 면이 참배객을
           정면으로 마주 보게 수정(제3대웅전 촛불 그룹 -90° 회전 · 무작위 yaw 제거 · 명패 512×160 고해상도와
           금빛 받침 · 불단 턱을 넓혀 촛불 자리 재배치) ·
           🔊 접속·입장 뒤 첫 터치에서 염불(반야심경)과 배경음(산새·바람·계곡물)이 바로 재생되도록 오디오 깨우기 보강 ·
           sw 캐시 online-temple-v3.8.1
   v3.8.2: 🪷 제2대웅전 불상을 대표님이 보내주신 청동 와불상(열반상)으로 교체 — 흰 배경을 지운 실사 사진(투명 · 노멀맵)을
           높이맵 입체 릴리프로 모시고(앞면 부푼 사진 · 뒷면 도톰한 청동 볼륨 · 거신광 만다라 문양) 옆·뒤에서도 종이처럼 얇지 않게 ·
           3D 청동 연화 좌대(2단 · 연꽃잎 띠 · 금빛 테) · 머리 뒤 3D 금빛 두광(광선 · 연꽃 · 금테 2겹) · 은은한 금빛 법당 조명 ·
           제2대웅전 뒷벽을 금빛 연화 만다라 · 보리수 · 법륜 · 단청 장엄 후불탱화(16.4×9.2m)로 개편 · sw 캐시 online-temple-v3.8.2
   v3.9.0: 🪔 전체 이벤트 공간 확장 — 제1대웅전 앞마당(좌우 ±13.2m) · 산언덕 꼭대기 마당(16.0×13.2m) · 치유의 공원 둘레길(17.8m) ·
           12지신 광장(반지름 14.2m)을 두루 넓혀 보행 여백 확보 ·
           🌿 야외 공양단(석재·목재 제단 · 대형 청동 향로 · 청자 꽃병 · 찻잔 올림대 · 안내판) — 향 · 꽃 · 차 올리기(3D 연기·연꽃·국화·찻잔 김) ·
           🍵 사찰 공양간(한옥 다실·툇마루·다과상·방석·현판·안내판·공양간 도반) — 연잎차 마시기 · 공양 한 그릇 · 잠시 쉬어가기 ·
           🔔 공동 이벤트 3종(합동 타종 · 소원등 함께 띄우기 · 광장 공동 발원) — Worker v1.3.0 `ev` 이벤트 동기화 ·
           구역 이동에 야외 공양단 · 사찰 공양간 추가 · js/strings.js(향후 EN 전환용 문구 분리) · sw 캐시 online-temple-v3.9.0
   v3.10.0: 🌍 한국어(KO) ↔ English(EN) 다국어 전환 — 첫 화면·로그인·HUD 상단·설정 시트의 원터치 KO/EN 토글 ·
           localStorage('onlineTemple.lang') 저장 · 첫 방문 navigator.language 로 자동(ko면 한국어, 그 외 English) ·
           js/strings.js 에 STRINGS.en · EN_PHRASES(약 640개 원문) · DOM 자동 번역 · js/data.js 에 영문 콘텐츠(법문 24편·12지신·치유 한마디 등) 추가 ·
           전 모달·프롬프트·토스트·도반 대화·아바타 꾸미기·공양품점·12지신·구역 이동 14곳·108염주·실시간 채팅 영어 번역 ·
           3D 안내판·현판은 한국어 사찰 미감 유지(근접 프롬프트·모달은 선택 언어로 표시) · sw 캐시 online-temple-v3.10.0
   v3.10.1: 🍵 사찰 공양간·🌿 야외 공양단 3D 연출 — 버튼을 누르면 모달이 닫히고 내 아바타가 다과상 앞 방석/툇마루
           또는 야외 공양단 정면으로 걸어가 연잎차 마시기(3D 연잎찻잔·김) · 공양 한 그릇(밥·국·수저·김) ·
           잠시 쉬어가기(명상 호흡·평온 파동·연잎 페탈) · 야외 공양단 향/꽃/차 올리기(두 손으로 올려 합장 인사)를
           실제로 행하고 돌아온다 · 카메라가 아바타와 공양상/제단을 가까이 비추고 머리 위 말풍선(KO/EN) 표시 ·
           이동 키/조이스틱 입력 시 즉시 중단하고 정상 보행 복귀 · 🌟 야외 공양단 바로 뒤에 금빛 포대화상(미륵보살 좌상 — 사진 알파 매트 입체 릴리프
           + 금빛 뒷면 볼륨 + 3D 화강암 연화 좌대 + 금빛 두광 · 주변 가장자리 바위를 뒤로 물림) 모심 · sw 캐시 online-temple-v3.10.1 */
const CACHE = 'online-temple-v3.10.1';
const ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './styles.css?v=3.10.1',
  './styles-live.css?v=3.10.1',
  './manifest.json',
  './js/game.js?v=3.10.1',
  './js/strings.js?v=3.10.1',
  './js/mala.js?v=3.10.1',
  './js/world.js?v=3.10.1',
  './js/avatar.js?v=3.10.1',
  './js/deco.js?v=3.10.1',
  './js/devotees.js?v=3.10.1',
  './js/live.js?v=3.10.1',
  './js/audio.js?v=3.10.1',
  './js/data.js?v=3.10.1',
  './js/store.js?v=3.10.1',
  './js/auth.js?v=3.10.1',
  './vendor/three.module.min.js',
  './assets/font-serif-ko.woff2',
  './assets/taenghwa.png',
  './assets/heal-buddha-photo.png?v=3.5.3',
  './assets/buddha-v321.webp?v=3.2.2',
  './assets/buddha-v321-normal.webp?v=3.2.2',
  './assets/buddha-v321-height.png?v=3.2.2',
  './assets/triad-v331.webp?v=3.3.2',
  './assets/triad-v331-normal.webp?v=3.3.2',
  './assets/triad-v331-height.png?v=3.3.2',
  './assets/recline-v382.webp?v=3.10.1',
  './assets/recline-v382-normal.webp?v=3.10.1',
  './assets/recline-v382-height.png?v=3.10.1',
  './assets/hall2-taenghwa.webp?v=3.10.1',
  './assets/hotei-v3101.webp?v=3.10.1',
  './assets/hotei-v3101-normal.webp?v=3.10.1',
  './assets/hotei-v3101-height.png?v=3.10.1',
  './assets/statue-v332.webp?v=3.3.2',
  './assets/statue-v332-normal.webp?v=3.3.2',
  './assets/statue-v332-height.png?v=3.3.2',
  './assets/audio/temple-ambience.mp3?v=3.1.0',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 채팅 워커 등 외부 API 는 서비스 워커가 손대지 않는다
  if (url.origin !== self.location.origin) return;

  // 화면 이동은 네트워크 우선, 오프라인이면 캐시된 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 스크립트·스타일은 네트워크 우선(업데이트 즉시 반영) + 캐시 폴백
  const isCode = /\.(js|css|html|json)$/.test(url.pathname);
  if (isCode) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // 그 외 정적 파일(염불·산사 앰비언스 MP3 · 탱화 · 폰트)은 캐시 우선 + 백그라운드 갱신
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
