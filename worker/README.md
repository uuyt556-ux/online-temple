# 용궁사 실시간 참배객 · 채팅 서버 (`online-temple-chat`)

온라인 사찰(`https://woncheollab.com/online-temple/`)에서 **동시 접속한 참배객끼리 서로 보이고 대화**할 수 있게 하는 방(room) 서버입니다.
Cloudflare Workers + Durable Object(SQLite 저장소) 로 돌아가며 **무료 플랜(0원)** 안에서 동작합니다.

- 주소: `https://online-temple-chat.uuyt556.workers.dev`
- 계정: `uuyt556@gmail.com` (Cloudflare) · 계정 ID `4b7ad863db76a61d5dcb1ed2dfb602d0`
- 방 이름: `lobby` (프론트 `js/live.js`의 `LIVE_ROOM`)

## 엔드포인트

| 경로 | 방식 | 설명 |
| --- | --- | --- |
| `/ws?room=&nick=&gender=&x=&z=&av=` | WebSocket | 실시간 방. 입장 시 `welcome`(내 정보 · 동시 접속자 · 최근 30개 대화)을 받는다 · `av` = 아바타 `법복,가사,모자,소품` (v3.7.0) |
| `/state?room=` | GET | 폴링 폴백. 최근 30초 내 활성 참배객 + 최근 30개 대화 |
| `/chat?room=` | POST | 폴링 폴백용 채팅 `{nick, gender, x, z, text}` |
| `/pos?room=` | POST | 폴링 폴백용 위치 `{id, nick, gender, x, z, rot, action, avatar}` — 폴링 접속자도 방에 남는다(v3.7.0) |
| `/ev?room=` | POST | **v3.9.0** 폴링 폴백용 공동 이벤트 `{id, nick, kind:'bell'|'wish'|'vow', text, x, z}` — 방에 방송하고 최근 20초 참여자 수 `count`를 돌려준다 |
| `/api/auth/*` | POST/GET | 회원가입 · 로그인 · me · 로그아웃 · 회원 탈퇴 · `POST /api/auth/avatar` 아바타 저장 (v3.7.0) |
| `/health` | GET | 상태 확인 |

### WebSocket 메시지

클라이언트 → 서버: `{t:'pos', x, z, rot, action, avatar}`, `{t:'hb'}`, `{t:'chat', text, cid}`, `{t:'rename', nick}`, **`{t:'ev', kind:'bell'|'wish'|'vow', text, x, z}` (v3.9.0)**
서버 → 클라이언트: `welcome`(최근 공동 이벤트 `events` 포함), `join`, `pos`, `hb`, `chat`, `rename`, `leave`, `err`(`rate`/`empty`), **`ev` (v3.9.0)** — `e = {id, kind, from, nick, text, x, z, ts, count}` 이며 `count`는 같은 종류의 이벤트가 최근 20초 안에 모인 서로 다른 참여자 수다(2명 이상이면 클라이언트가 공동 공덕 보너스를 준다). 참배객 `u` 에는 `avatar`(법복·가사·모자·소품)가 함께 온다

### 서버가 강제하는 규칙

- 채팅 **80자** 제한, **1초 쿨다운**(도배 방지)
- 욕설 목록은 `＊` 로 마스킹
- 활성 판정 **30초** (v3.7.0 · 그 사이 신호가 없는 참배객은 목록에서 빠짐. 15초 → 30초)
- 월드 좌표 범위 **±150** (v3.7.0 · 예전 ±60 은 12지신 광장(91,36)·치유의 공원(−83)을 잘라내 지인 캐릭터가 사라졌다)
- 아바타 값은 서버 화이트리스트로 검사한다(`basic, navy, pink, mugwort, ochre, white` 등)
- 대화 히스토리 **최근 30개** (Durable Object 저장소에 보관)
- 공동 이벤트(v3.9.0) — `bell`(합동 타종) · `wish`(소원등 함께 띄우기) · `vow`(광장 공동 발원) · 최근 **20초** 안에 같은 종류로 모인 서로 다른 참여자 수를 `count`로 방송 · 최근 30개까지 보관 · 같은 소켓 연속 이벤트 최소 간격 250ms · 욕설 마스킹 · 발원 문구 40자 제한
- CORS 허용: `https://woncheollab.com`, `https://www.woncheollab.com`, `http://localhost:*`, `http://127.0.0.1:*` (그 외 Origin 은 403, WebSocket 도 동일)

## 배포 · 수정

```bash
# 금고의 CF_TEMPLE_DEPLOY_TOKEN 을 쓰는 셸에서
bash worker/deploy.sh                 # 이후 배포(마이그레이션 태그 v1 유지)
FIRST_DEPLOY=1 bash worker/deploy.sh  # 워커를 지우고 처음부터 다시 만들 때
```

- 토큰: vault `CF_TEMPLE_DEPLOY_TOKEN` (Workers Scripts 편집 권한만)
- 업로드는 Cloudflare API 멀티파트(`main_module: index.js`, `type=application/javascript+module`)로 한다.
  `application/javascript` 로 보내면 ES 모듈로 인식되지 않아 `Unexpected token 'export'` 오류가 난다.
- migrations 는 `{"old_tag":"v1","new_tag":"v1"}` (변경 없음) 형식이어야 한다.

## 테스트

```bash
python3 worker/test/live_chat_test.py   # 방 이름 qa 에서 19개 항목 확인
```

두 접속이 동시에 붙어 위치·채팅·입장/퇴장·쿨다운·80자·욕설·HTTP 폴백·히스토리를 확인한다.
