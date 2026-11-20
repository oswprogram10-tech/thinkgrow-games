# GAME-V7~V11 공통 — 서버 게임을 이 저장소로 옮길 때의 규칙

게임 카드(GAME-V7 donut, V8 alley8, V9 pico, V10 edu-runner-3d, V11 eduworld-3d)가 함께 따르는 규칙이다. 게임 카드에 다르게 적힌 것이 있으면 게임 카드가 이긴다.

배경(읽기만): 앱 저장소 `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\docs\game-modules\server-games-separation-plan-2026-11-20.md` 2장(게임별 정리), 3-2·3-3절(계약), 5장 단계 4. 이 저장소의 `server-games/README.md`(계약 v1, kit 사용법, 로컬 시험 관문)를 먼저 읽는다.

## 원본
- 앱 저장소의 LAN 사본을 복사해 온다. 읽는 곳은 `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`뿐이다. 앱 저장소에는 아무것도 쓰지 않는다.
- 복사한 뒤 이 저장소 안에서 고친다. LAN 사본은 앱 저장소에 그대로 남는다(설치판이 쓴다).

## 놓는 곳
```
server-games/tg-<게임>/
  server.js            진입 파일 (node server.js)
  public/              화면 (교사·학생이 폴더가 다르면 public/teacher, public/student)
  game.json            게임이 정하는 값
  package.json         "type" 없음(CommonJS). 의존 모듈이 없어도 있어야 한다
  package-lock.json    의존 모듈이 없어도 있어야 한다 (_example을 본보기로)
tests/server/<게임>.test.js            단위·관문 시험
tests/server/<게임>.browser.test.js    브라우저 시험 (이름을 browser:로 시작)
```

## 꼭 바꿀 것
1. **신원**: `서버/classroom_security.js`의 서명 검증과 자체 로그인·쿠키·세션을 걷어내고 `kit/context`를 쓴다. 교사·학생 판정은 `ctx.role`, 사람 구분은 `ctx.actor_id`, 화면에 보일 이름은 `ctx.display_name`이다. 이름을 사람 구분에 쓰지 않는다(동명이인).
2. **입장 화면**: 학생이 이름·PIN·방 코드를 입력하는 화면을 없앤다. 관문이 이미 학급과 사람을 확인했다. 들어오면 바로 그 학급의 방이다. 교사도 방 만들기·코드 보여 주기 없이 바로 관제 화면이다.
3. **방**: 전역 상태를 방 객체로 묶고 `kit/rooms`로 학급별로 나눈다. 프로세스 하나에 학급 여러 개가 얹힌다.
4. **한 판과 학급의 데이터를 가른다**: 교사가 방을 다시 열면 `run_id`가 바뀌고 `create(ctx, previous)`가 불린다.
   - 한 판의 데이터(점수, 진행, 참가자 접속 상태)는 새로 시작한다.
   - 학급에 딸린 데이터(교사가 만든 문제 세트, 맵, 수업)는 `previous`에서 옮겨 담는다.
   - 무엇을 어느 쪽에 뒀는지 보고에 표로 적는다.
5. **상태 보관**: `cloud/engine_state.js`(IPC 스냅샷) 의존을 `kit/state`의 `persist`로 바꾼다. 저장 내용은 지금 스냅샷과 같은 범위에 학급 데이터를 더한 것. `game.json`의 `storage.persists_data: true`.
6. **바인딩과 상태 확인**: `0.0.0.0:$PORT`(기본 8080), `GET /api/health`는 헤더 없이 200.
7. **화면**
   - 주소는 모두 상대경로(`kit`의 `TgClient.url`). 고정 포트·`location.host` 조합·절대경로(`/api/...`)를 없앤다.
   - 쿠키, `localStorage`, `sessionStorage`, IndexedDB를 쓰지 않는다(샌드박스에서 막힌다). 꼭 필요하면 `TgClient.memory`나 서버 상태로 옮긴다.
   - `alert`·`confirm`·`prompt`를 화면 안 알림·확인 창으로 바꾼다. `ui.modals`는 신청하지 않는다.
   - 외부 주소(CDN, 글꼴, 분석)를 쓰지 않는다. 필요한 라이브러리는 `public/vendor/`에 넣고 라이선스 고지를 같이 둔다. QR 코드와 접속 주소 안내는 뺀다.
   - 실시간 연결(SSE·WebSocket)은 `TgClient.sse`·`TgClient.socket`으로 바꿔서 끊기면 스스로 다시 붙게 한다. 다시 붙으면 서버가 그 사람의 지금 상태를 다시 보내야 한다.
   - **실시간 연결이 붙어 있는 동안에는 주기적인 상태 확인 요청(`/api/status` 폴링)을 하지 않는다.** 앱의 모든 게임 요청이 한 서버를 거치므로 요청 수가 곧 수용 학급 수다(측정: 학급 하나가 초당 9~17건을 이 폴링에 쓴다). 연결이 끊긴 동안에만 폴링해도 된다.
8. **LAN 전용 코드는 넣지 않는다**: 로컬 IP 찾기, TLS, 포트 설정, `.bat`·`.cmd`, 자체 교사 비밀번호, 설치판 결과 전송(`/api/results`).
9. **초등 전용**: 화면 문구에 중·고등 선택지를 넣지 않는다. 원본에 있으면 뺀다.

## `game.json`
- `id`: `tg-<게임>`, `version`: `1.0.0`, `category`·`description`·`author`는 원본 `manifest.json`을 참고한다.
- `permissions.identity`: `"display_name"`(운영자가 내는 게임이라 실명을 받는다).
- `ui`: 실제로 쓰는 것만. 게임 카드에 적힌 것 말고는 신청하지 않는다.
- `transports`: 쓰는 것만. `resources`는 기본값(실시간이면 제한 시간 3600).

## 시험 (게임마다)
- 패키지: `npm run package:server -- server-games/tg-<게임>`이 통과하고 두 번 만들면 zip이 같다. 앱 저장소가 옆에 있으면 앱의 접수 검사도 통과한다(`tests/server/app-inspect.test.js`가 하는 방식, `THINKGROW_APP_REPO=D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`).
- 서버 단위 시험: context 없는 요청 403, 학생이 교사 전용 동작을 못 함, 두 학급이 섞이지 않음, `run_id`가 바뀌면 한 판 데이터는 비고 학급 데이터는 남음, 상태 내보내기 → 새 프로세스에 넣기 → 같은 상태.
- 브라우저 시험(로컬 시험 관문, 교사 1 + 학생 3): 입장 → 한 판을 끝까지 → 결과가 교사 화면에 보임. 도중에 학생 한 명의 연결을 끊었다 붙여도 이어짐. 게임 서버를 죽였다 살리면 화면이 스스로 다시 붙고 진행이 복원됨. 샌드박스 콘솔에 저장소·모달 차단 오류가 없음.
- 끝나기 전에 `npm test` 전체를 돌려 기존 시험이 그대로 통과하는지 본다.
- 환경: `NODE_PATH=D:\ThinkGrow-Work\thinkgrow-games\node_modules`, `TEST_BROWSER_EXECUTABLE=C:\Users\oswtv\AppData\Local\ms-playwright\chromium-1248\chrome-win64\chrome.exe`. 기존 `tests/server/gateway.browser.test.js`가 브라우저와 관문을 띄우는 방법을 따른다.

## 건드리지 말 것
- 앱 저장소 전체(읽기만). 다른 게임 폴더. `games/`, `sources/`, `sdk/`, 브라우저형 도구.
- `server-kit/**`, `tools/**`. 게임을 옮기다 kit이나 도구가 모자라면 **고치지 말고** 무엇이 왜 필요한지 보고한다(여러 게임이 동시에 옮겨지는 중이라 한 곳에서만 고친다). 그동안은 게임 폴더 안에서 풀 수 있는 방법으로 진행한다.

## 하지 않을 것
- `npm ci`, `npm install`(작업 폴더에 `node_modules`나 junction·symlink를 만들지 않는다). 외부 네트워크 호출(127.0.0.1만). 푸시, 병합, 브랜치 전환. 다른 세션의 프로세스 종료.

## 보고에 꼭 넣을 것
- 커밋 해시, 만든 파일.
- 원본에서 뺀 것(기능 단위로)과 이유. 교사나 학생이 보기에 달라지는 것.
- 한 판 데이터와 학급 데이터를 가른 표.
- 클라이언트 하나가 여는 연결 수와 플레이 중 주기 요청(초당 건수).
- 돌린 시험과 결과(통과·실패 수). 건너뛴 시험은 개수와 이유.
- kit·도구에 필요한 것, 계약에서 모호했던 점, 범위 밖에서 발견한 문제.
