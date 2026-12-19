"""용궁사 실시간 채팅 워커 라이브 테스트
- 두 명의 참배객(테스트1·테스트2)이 동시에 접속해 위치·채팅이 실시간으로 오가는지 확인
- CORS, /state, /chat, 도배 쿨다운, 80자 제한, 욕설 마스킹
"""
import asyncio
import json
import sys
import time
import urllib.request

import websockets

BASE = "https://online-temple-chat.uuyt556.workers.dev"
WS = "wss://online-temple-chat.uuyt556.workers.dev/ws"
ORIGIN = "https://woncheollab.com"

results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS " if ok else "FAIL ") + name + ((" · " + detail) if detail else ""))


def http(method, path, body=None, origin=ORIGIN):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Origin", origin)
    req.add_header("User-Agent", "Mozilla/5.0 (live-test)")
    if data:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status, dict(r.headers), json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), json.loads(e.read().decode() or "{}")


async def main():
    # 1) 헬스 · CORS
    st, hd, js = http("GET", "/health")
    check("health", st == 200 and js.get("ok") is True, f"HTTP {st}")
    # v3.5.3 이후 응답 헤더는 Access-Control-Allow-Origin: * (회원가입·로그인 API 를 앱·TWA 에서도 부르기 위해)
    # 다만 Origin 이 허용 목록이 아니면 Worker 진입점에서 403 으로 막는다(다음 검사)
    check("CORS woncheollab", hd.get("Access-Control-Allow-Origin") in ("*", ORIGIN), hd.get("Access-Control-Allow-Origin", "-"))
    st, hd, js = http("GET", "/health", origin="https://evil.example.com")
    check("CORS 다른 출처 차단", st == 403, f"HTTP {st}")

    # 2) /state 폴백
    st, hd, js = http("GET", "/state?room=qa")
    check("state 폴백", st == 200 and js.get("ok") is True, f"HTTP {st}")

    # 3) 두 참배객 WebSocket
    a_msgs, b_msgs = [], []
    async with websockets.connect(f"{WS}?room=qa&nick=%ED%85%8C%EC%8A%A4%ED%8A%B81&gender=male&x=1.5&z=4.0",
                                  additional_headers={"Origin": ORIGIN}) as a:
        wa = json.loads(await asyncio.wait_for(a.recv(), 10))
        check("A welcome", wa.get("t") == "welcome" and wa.get("you", {}).get("nick") == "테스트1", str(wa.get("you")))

        async with websockets.connect(f"{WS}?room=qa&nick=%ED%85%8C%EC%8A%A4%ED%8A%B82&gender=female&x=2.2&z=5.1",
                                      additional_headers={"Origin": ORIGIN}) as b:
            wb = json.loads(await asyncio.wait_for(b.recv(), 10))
            check("B welcome", wb.get("t") == "welcome" and wb.get("you", {}).get("nick") == "테스트2")
            check("B 가 A를 봄", any(u.get("nick") == "테스트1" for u in wb.get("users", [])),
                  json.dumps(wb.get("users", []), ensure_ascii=False)[:160])

            # A: join 알림 수신
            join = None
            try:
                while True:
                    m = json.loads(await asyncio.wait_for(a.recv(), 5))
                    if m.get("t") == "join":
                        join = m
                        break
            except asyncio.TimeoutError:
                pass
            check("A가 B 입장 감지", join is not None and join.get("u", {}).get("nick") == "테스트2")

            # 위치 이동 동기화
            await a.send(json.dumps({"t": "pos", "x": 1.62, "z": 4.35, "rot": 1.57, "action": None}))
            pos = None
            try:
                while True:
                    m = json.loads(await asyncio.wait_for(b.recv(), 5))
                    if m.get("t") == "pos":
                        pos = m
                        break
            except asyncio.TimeoutError:
                pass
            check("위치 동기화 B←A", pos is not None and abs(pos["u"]["x"] - 1.62) < 0.01,
                  json.dumps(pos, ensure_ascii=False) if pos else "no pos")

            # 채팅
            await a.send(json.dumps({"t": "chat", "text": "안녕하세요, 반갑습니다!", "cid": "c1"}))
            chat = None
            try:
                while True:
                    m = json.loads(await asyncio.wait_for(b.recv(), 5))
                    if m.get("t") == "chat":
                        chat = m
                        break
            except asyncio.TimeoutError:
                pass
            check("채팅 B가 수신", chat is not None and chat["m"]["text"] == "안녕하세요, 반갑습니다!" and chat["m"]["nick"] == "테스트1",
                  json.dumps(chat, ensure_ascii=False)[:200] if chat else "no chat")
            check("채팅 발신 위치 포함", chat is not None and abs(chat["m"]["x"] - 1.62) < 0.01)

            # 1초 쿨다운
            await a.send(json.dumps({"t": "chat", "text": "도배1", "cid": "c2"}))
            await asyncio.sleep(0.1)
            await a.send(json.dumps({"t": "chat", "text": "도배2", "cid": "c3"}))
            errs = []
            t0 = time.time()
            while time.time() - t0 < 3:
                try:
                    m = json.loads(await asyncio.wait_for(a.recv(), 1.2))
                except asyncio.TimeoutError:
                    continue
                if m.get("t") == "err":
                    errs.append(m)
            check("도배 쿨다운", any(e.get("code") == "rate" for e in errs), json.dumps(errs, ensure_ascii=False)[:120])

            # 80자 제한
            await asyncio.sleep(1.1)
            long_text = "가" * 200
            await a.send(json.dumps({"t": "chat", "text": long_text, "cid": "c4"}, ensure_ascii=False))
            got = None
            t0 = time.time()
            while time.time() - t0 < 4:
                try:
                    m = json.loads(await asyncio.wait_for(a.recv(), 1.2))
                except asyncio.TimeoutError:
                    continue
                if m.get("t") == "chat" and m["m"]["text"].startswith("가"):
                    got = m
                    break
            check("80자 제한", got is not None and len(got["m"]["text"]) == 80, f"len={len(got['m']['text']) if got else -1}")

            # 욕설 마스킹
            await asyncio.sleep(1.1)
            await a.send(json.dumps({"t": "chat", "text": "씨발 진짜", "cid": "c5"}))
            got2 = None
            t0 = time.time()
            while time.time() - t0 < 4:
                try:
                    m = json.loads(await asyncio.wait_for(a.recv(), 1.2))
                except asyncio.TimeoutError:
                    continue
                if m.get("t") == "chat" and "진짜" in m["m"]["text"]:
                    got2 = m
                    break
            check("욕설 마스킹", got2 is not None and "씨발" not in got2["m"]["text"], got2["m"]["text"] if got2 else "none")

            # HTTP 폴백 채팅
            await asyncio.sleep(1.1)
            st, hd, js = http("POST", "/state" if False else "/chat", {"nick": "테스트3", "gender": "male", "x": 0.5, "z": 5.0, "text": "HTTP 폴백 인사"})
            check("HTTP /chat 폴백", st == 200 and js.get("ok") is True and js["m"]["text"] == "HTTP 폴백 인사", f"HTTP {st}")

            # B가 A에게 답장
            await b.send(json.dumps({"t": "chat", "text": "네, 반가워요!", "cid": "d1"}))
            reply = None
            t0 = time.time()
            while time.time() - t0 < 4:
                try:
                    m = json.loads(await asyncio.wait_for(a.recv(), 1.2))
                except asyncio.TimeoutError:
                    continue
                if m.get("t") == "chat" and m["m"]["nick"] == "테스트2":
                    reply = m
                    break
            check("A가 B 답장 수신", reply is not None and reply["m"]["text"] == "네, 반가워요!")

            # 히스토리 30개 제한 · /state 확인
            st, hd, js = http("GET", "/state?room=qa")
            hist = js.get("chat", [])
            check("히스토리 ≤ 30", st == 200 and 0 < len(hist) <= 30, f"{len(hist)}개")
            check("히스토리 최신순 끝", hist and hist[-1]["text"] == "네, 반가워요!")

        # B 퇴장 → A 가 leave 수신
        leave = None
        t0 = time.time()
        while time.time() - t0 < 5:
            try:
                m = json.loads(await asyncio.wait_for(a.recv(), 1.2))
            except asyncio.TimeoutError:
                continue
            if m.get("t") == "leave":
                leave = m
                break
        check("B 퇴장 감지", leave is not None, json.dumps(leave, ensure_ascii=False)[:120] if leave else "none")

    ok = sum(1 for r in results if r[1])
    print(f"\n=== {ok}/{len(results)} PASS ===")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
