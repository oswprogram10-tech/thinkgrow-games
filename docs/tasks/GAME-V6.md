# GAME-V6 — 서버형 게임 자리, 공용 모듈, 패키지 도구, 로컬 시험 관문

관련 계획(앱 저장소): `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\docs\game-modules\server-games-separation-plan-2026-11-20.md` 3-2절(계약 v1), 3-3절(상태 보관 계약), 3-4절, 3-5절, 5장 GAME-V6. 근거: 같은 저장소의 `docs/game-modules/reports/GAME-V0-measure.md` 3절.

## 작업 폴더와 브랜치
- 작업 폴더: `D:\ThinkGrow-Work\thinkgrow-games-GV6`
- 브랜치: `task/GAME-V6-sonnet` (`origin/main` c457482에서 가름)
- 앱 저장소는 `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`를 **읽기만** 한다. 다른 작업 폴더에서는 앱 코드가 바뀌는 중이므로 이 폴더만 본다.

## 목표
서버에서 도는 게임 5종(alley8, donut, pico, edu-runner-3d, eduworld-3d)을 이 저장소로 옮겨 올 자리를 만든다. 이 카드에서는 게임을 옮기지 않는다. 게임이 기대어 쓸 공용 모듈, zip을 만드는 도구, 앱의 관문과 똑같이 구는 로컬 시험 관문, 가장 작은 예제 게임 하나를 만든다.

## 만들 파일
```
server-kit/                     공용 모듈 (의존 모듈 없음)
  package.json                  {"type": "commonjs", "private": true}
  context.js                    x-thinkgrow-context 읽기, 없거나 깨졌으면 403
  rooms.js                      class_id별 방, run_id가 바뀌면 초기화
  state.js                      /__thinkgrow/state, 복원 전 503
  static.js                     폴더 밖으로 못 나가는 정적 서빙
  client/tg-client.js           화면용: 기준 경로, 자동 재접속 소켓·SSE, 메모리 저장소
server-games/
  README.md                     서버형 게임을 만드는 법 (계약 v1 요약)
  _example/                     가장 작은 게임 (server.js, public/, game.json, package.json, package-lock.json)
tools/
  package-server.js             서버형 zip 만들기 + 검사
  server-manifest.schema.json
  lib/server-rules.js           앱의 서버형 패키지 규칙을 옮긴 것
  dev-gateway/                  로컬 시험 관문
tests/server/                   kit, 패키지 도구, 관문, 예제 게임 시험
tests/server-rules-parity.test.js
```
`README.md`에 "서버형 게임" 절을 더하고, `package.json`의 `scripts`에 `package:server`, `dev:server`를 더한다.

## 구현 결정

### 모듈 형식
- 이 저장소의 루트는 ESM(`"type": "module"`)이다. 도구(`tools/**`)와 시험은 지금처럼 ESM으로 쓴다.
- 게임 컨테이너 안에서 도는 코드(`server-kit/**`, `server-games/**`)는 **CommonJS**다. `server-kit/package.json`과 게임마다의 `package.json`이 그 경계를 만든다(게임 `package.json`에는 `"type"`을 쓰지 않는다). `server-kit/client/tg-client.js`는 브라우저에서 `<script>`로 읽는 평범한 스크립트다.
- 엔진은 `node:22`. 외부 모듈을 쓰지 않는다(`_example` 포함).

### 계약 v1 (게임 컨테이너가 지킬 것 — kit이 대신 해 준다)
| 항목 | 내용 |
|---|---|
| 환경 변수 | `PORT`(기본 8080), `NODE_ENV=production`, `THINKGROW_RUNTIME_ISOLATION=1`. 그 밖에는 읽지 않는다 |
| 바인딩 | `0.0.0.0:$PORT` |
| 상태 확인 | `GET /api/health` → 헤더 없이 200 |
| 신원 | 요청마다 `x-thinkgrow-context` = base64url(JSON, UTF-8). 필드: `actor_id, role, game_id, class_id, room_code, run_id, version, display_name`. 헤더가 없거나 깨졌거나 필수 필드가 없으면 403(`/api/health` 제외). `role`은 `teacher`·`student`뿐 |
| 방 | `class_id`별로 분리. 같은 학급에서 `run_id`가 바뀌면 그 학급의 진행 상태를 새로 시작 |
| 화면 | 주소는 상대경로. 쿠키·`localStorage`·`sessionStorage`를 쓰지 않는다. 실시간 연결은 끊기면 스스로 다시 붙는다 |
| 관문 전용 경로 | `/__thinkgrow/`로 시작하는 경로는 관문만 부른다(브라우저 요청은 관문이 404로 막는다) |

- 게임은 헤더를 그대로 믿는다(실서버에서는 Cloud Run이 관문만 부르게 막는다). kit은 서명을 검증하지 않는다.
- `display_name`은 관문이 항상 넣는다(실명 권한이 없으면 별명). kit은 40자로 자르고 제어 문자를 뺀다.

### `server-kit`
- `context.js`: `readContext(req)` → 객체 또는 `null`. `requireContext(req, res)` → 실패하면 403 JSON을 쓰고 `null`. WebSocket 승격 요청(`upgrade` 이벤트의 `req`)에도 쓸 수 있어야 한다.
- `rooms.js`: `createRooms({create})` → `rooms.for(ctx)`가 그 학급의 방을 준다. `run_id`가 바뀌면 `create(ctx)`로 새로 만들고 옛 방의 `dispose()`(있으면)를 부른다. `rooms.all()`, `rooms.get(class_id)`.
- `state.js` (3-3절): 게임이 `persist({rooms, exportState(room), importState(ctx_like, state)})`로 등록한다.
  - `GET /__thinkgrow/state?class_id=…&have=<sha256>` → `{boot_id, loaded, digest, state}`. `digest`가 `have`와 같으면 304. `boot_id`는 프로세스가 뜰 때 한 번 만든 무작위 값. `loaded`는 그 학급의 복원이 끝났는지(저장본이 없어서 빈 채로 시작해도 관문이 "없음"을 알려 주면 참).
  - `PUT /__thinkgrow/state?class_id=…` 본문 `{state}`(`state: null`이면 "저장본 없음, 빈 채로 시작") → 204. 본문 상한 12MB.
  - 복원 전 보호: 보관을 쓰는 게임은 그 학급의 `PUT`이 오기 전에는 게임 요청에 `503` + `x-thinkgrow-state: required`로 답한다(`/api/health`와 `/__thinkgrow/` 제외).
  - `digest`는 `state`를 키 순서를 고정해 JSON으로 만든 것의 sha256.
  - `rev`(정수, 검수 결정 추가): 같은 `boot_id` 안에서 그 학급 상태가 몇 번째 내용인지. 0에서 시작(PUT 복원 직후는 0), GET이 계산한 `digest`가 직전 GET과 다르면 1 올림. 응답 `{boot_id, loaded, rev, digest, state}`(304는 본문 없음). 관문은 같은 `boot_id`에서 `rev`가 작은 저장을 버린다.
  - LAN을 위한 "파일 저장" 뒷단은 자리(주석과 인터페이스)만 둔다. 구현하지 않는다.
- `static.js`: `serveStatic(root)` → `(req, res, pathname) => boolean`. 폴더 밖 경로·숨김 파일·심볼릭 링크를 거부한다. `Content-Type`을 확장자로 정하고 `X-Content-Type-Options: nosniff`를 붙인다.
- `client/tg-client.js`: 전역 `TgClient`.
  - `TgClient.url(path)`: 관문이 주는 기준 경로(`window.ThinkgrowGame.base_path`가 있으면 그것, 없으면 지금 문서 기준 상대경로)에 맞춘 주소.
  - `TgClient.sse(path, handlers)`, `TgClient.socket(path, handlers)`: 끊기면 1·2·4·8초(최대 8초) 간격으로 다시 붙는다. 붙을 때마다 `onopen`을 다시 부른다.
  - `TgClient.memory`: `localStorage`와 같은 모양의 메모리 저장소.
  - `TgClient.me`: `window.ThinkgrowGame`이 주는 신원(역할, 표시 이름). 없으면 `null`.

### 패키지 도구 (`tools/package-server.js`)
- 입력: `server-games/<id>/`. 그 안의 `game.json`은 게임이 정하는 값만 담는다(`id`, `name`, `version`, `category`, `description`, `author`, `transports`, `permissions.identity`, `ui`, `storage.persists_data`, `asset_packs`, `resources`의 `memory`·`timeout_seconds`·`max_concurrency`).
- 출력: `dist/server/<id>-<version>.zip`. zip **루트**에 `manifest.json`, `package.json`, `package-lock.json`, `server.js`, `public/**`, `kit/**`(= `server-kit/**` 복사)가 온다. 게임 코드는 `require('./kit/context')`처럼 쓴다. 개발 중에도 같은 경로가 되도록 하는 방법(예: `server-games/<id>/kit`를 도구가 복사해 두고 `.gitignore`에 넣기, 또는 `require` 경로를 한 곳에서 정하는 작은 파일)을 정해서 `server-games/README.md`에 적는다. 심볼릭 링크·junction은 쓰지 않는다.
- 도구가 만드는 `manifest.json`: `tools/server-manifest.schema.json`에 맞추고, 앱이 받는 모양을 따른다(`D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\cloud\server_game_package.py`의 `normalize_server_manifest`와 `tests/test_server_game_pipeline.py`의 `valid_server_manifest`를 읽고 맞춘다). 도구가 고정하는 값: `runtime.type: "node_server"`, `runtime.engine: "node:22"`, `runtime.entrypoint: "node server.js"`, `runtime.port: 8080`, `runtime.health_path: "/api/health"`, `lockfile: "package-lock.json"`, `resources.max_instances: 1`, `permissions.network_egress: "none"`, `permissions.allowed_roles: ["teacher","student"]`.
  - `permissions.identity`(`"alias"` 기본 / `"display_name"`), `ui`(`modals`, `pointer_lock`, `fullscreen`, `downloads` 참·거짓), `storage.persists_data`, `asset_packs`는 앱 쪽에서 지금 만들고 있는 항목이다(앱 카드 V1·V3·V5). 계획 문서의 모양대로 넣는다. 앱의 지금 코드가 이 항목을 아직 모르는 것은 정상이다.
  - `resources.timeout_seconds`: `transports`에 `websocket`·`wss`·`sse`가 있으면 3600까지, 없으면 300까지. `max_concurrency`는 250까지.
- 잠금 파일: 의존 모듈이 없는 게임도 `package.json`과 `package-lock.json`이 있어야 한다(V0 실측: 앱의 검사는 루트의 잠금 파일만 인정한다). 없으면 도구가 실패하고 만드는 법을 알려 준다. 도구가 `npm`을 부르지 않는다. 의존 모듈이 없는 게임의 잠금 파일은 손으로 쓸 수 있을 만큼 작다(`_example`에 본보기를 둔다).
- 검사(`tools/lib/server-rules.js`, 앱의 `cloud/server_game_package.py`·`cloud/server_game_build.py`에서 옮긴다): zip 16MB, 푼 크기 100MB, 파일 500개, 압축률 10배(앱과 같은 조건), 금지 확장자(`.bat`·`.cmd` 포함), 민감한 파일 이름, 비밀값 패턴, Windows 장치 이름, 경로 순회, 잠금 파일의 `resolved`가 `https://registry.npmjs.org/`로 시작하는지, 진입 파일이 있는지.
- 같은 입력이면 같은 zip(파일 순서·시각·권한 고정). 기존 `tools/lib/zip.js`를 쓴다.
- `tests/server-rules-parity.test.js`: 앱 저장소가 옆에 있으면(`THINKGROW_APP_REPO` 또는 `../thinkgrow-school-apply`) 상수를 비교하고, 없으면 건너뛴다. 기존 `tests/rules-parity.test.js`와 같은 방식. 앱 쪽 한도가 아직 옛 값(동시 100, 제한 시간 300)인 항목은 "앱 V1 병합 뒤 맞춰짐"이라고 주석을 달고 그 항목만 비교에서 뺀다.

### 로컬 시험 관문 (`tools/dev-gateway/`)
앱의 관문(`D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\cloud\server_game_gateway.js`)을 읽고 **브라우저가 겪는 것이 같게** 만든다. 코드를 복사해 오지 않아도 되지만 아래는 같아야 한다.
- 실행 화면(부모 문서)과 그 CSP, 게임 iframe의 `sandbox`(기본 `allow-scripts allow-forms`, `ui` 값에 따라 `allow-modals`·`allow-pointer-lock`·`allow-downloads`, `fullscreen`은 `allow="fullscreen"`). `allow-same-origin`·`allow-top-navigation`·`allow-popups`는 절대 넣지 않는다.
- 게임 경로 접두사(세션 값이 든 긴 경로), 게임 응답의 `no-store`, 게임 문서에 넣는 주입 스크립트(`/__thinkgrow_gateway.js`: fetch·XHR·WebSocket·EventSource 주소 고치기, `window.ThinkgrowGame`).
- 게임 서버로 가는 요청에 `x-thinkgrow-context`를 붙인다. 브라우저가 보낸 같은 이름의 헤더는 버린다.
- `/__thinkgrow/`로 시작하는 브라우저 요청은 404.
- 상태 보관(3-3절): 게임이 `x-thinkgrow-state: required`로 답하면 저장본(없으면 `state: null`)을 `PUT`하고 원래 요청은 503 그대로 돌려준다. 쓰기 요청 뒤 1초 안, 연결이 있는 동안 10초마다, 마지막 연결이 끊긴 직후에 `GET`으로 가져와 `tools/dev-gateway/.data/`(gitignore)에 저장한다. `loaded: false`인 상태는 저장하지 않는다.
- 사람 흉내: 주소 한 줄로 교사 1명과 학생 N명의 실행 화면을 연다(예: `/?game=_example&class=c1&students=3`이 링크 목록을 보여 줌). 학급을 둘 열 수 있다. `run_id`를 바꾸는 버튼(방 다시 열기), 게임 서버를 죽였다 살리는 버튼, 실명/별명 전환.
- 게임 서버는 관문이 자식 프로세스로 띄운다(`server-games/<id>`를 패키지한 것을 임시 폴더에 풀어서 `node server.js`, 환경 변수는 계약의 세 개만). 127.0.0.1의 빈 포트.
- 자료 묶음(`ThinkgrowGame.assets`)은 이 카드에서 만들지 않는다. 자리만 주석으로 둔다(V5·V11).

### `_example`
- SSE 하나(`/api/stream`), WebSocket 하나(`/ws`, Node 내장만으로 최소 구현하거나 kit에 작은 WebSocket 서버를 둔다 — 5종 중 alley8이 직접 구현한 WebSocket을 쓰므로 kit에 두는 편이 낫다), POST 하나, 상태 보관(학급별 카운터와 참가자 목록).
- 교사 화면과 학생 화면을 `role`로 가른다. 표시 이름을 화면에 보여 준다.
- `transports: ["http", "sse", "websocket"]`, `storage.persists_data: true`, `permissions.identity: "display_name"`.

## 시험
- kit 단위 시험: context(없음·깨짐·필수 필드 없음·정상·한글 이름), rooms(학급 분리, `run_id` 변경 시 초기화), state(복원 전 503, `PUT` 뒤 통과, `have`가 같으면 304, 12MB 초과 거부, 다른 학급이 섞이지 않음), static(폴더 밖 거부).
- 패키지 도구: `_example`이 검사를 통과하고 두 번 만들면 zip이 같다. 잠금 파일 없음, `.bat` 있음, 비밀값 패턴, 500개 초과, 잘못된 `ui` 키가 각각 실패한다.
- **앱 검사와 맞는지**: 앱 저장소가 옆에 있으면 `python`으로 `inspect_server_package`에 `_example` zip을 넣어 통과하는지 본다(`docs/game-modules/reports/GAME-V0/pkg_check.py`의 `run_inspect`가 부르는 방법을 참고). 앱이 아직 모르는 항목(`ui` 등) 때문에 거부되면 그 항목을 뺀 manifest로 한 번 더 넣어 나머지가 통과하는지 보고, 어떤 항목이 걸렸는지 보고한다. 앱 저장소나 `python`이 없으면 건너뛴다.
- 브라우저 시험(Playwright, 이름을 `browser:`로 시작해 `test:unit`에서 빠지게): 로컬 시험 관문에서 교사 1 + 학생 2가 `_example`에 입장 → SSE·WebSocket·POST가 통한다 → 게임 서버를 죽였다 살리면 화면이 스스로 다시 붙고 카운터가 복원된다 → 두 학급의 값이 섞이지 않는다 → `run_id`를 바꾸면 새로 시작한다 → iframe 안에서 `localStorage` 접근이 막혀 있고 `/__thinkgrow/state`가 404다.
- 끝나기 전에 `npm test`(전체)를 돌려 기존 시험이 그대로 통과하는지 본다. 브라우저 실행 파일은 `TEST_BROWSER_EXECUTABLE=C:\Users\oswtv\AppData\Local\ms-playwright\chromium-1248\chrome-win64\chrome.exe`가 필요하면 쓴다(기존 브라우저 시험이 어떻게 브라우저를 찾는지 먼저 본다). `playwright` 모듈은 `NODE_PATH=D:\ThinkGrow-Work\thinkgrow-games\node_modules`로 찾는다.

## 건드리지 말 것
- `games/`, `sources/`, `sdk/`, 브라우저형 도구(`tools/package.js`, `tools/lib/rules.js`, `tools/lib/manifest.js`, `tools/manifest.schema.json`, `tools/dev-shell/**`)와 그 시험. `tools/lib/zip.js`는 쓰기만 하고, 고쳐야 하면 기존 시험이 통과하는 범위에서만 고치고 보고한다.
- 앱 저장소 전체(읽기만).

## 하지 않을 것
- `npm ci`, `npm install`(이 작업 폴더에 `node_modules`를 만들지 않는다. junction도 만들지 않는다). 외부 네트워크 호출.
- 게임 5종 옮기기(V7~V11). 푸시, 병합, 브랜치 전환.

## 끝났다고 볼 조건
- 위 시험이 통과하고 기존 시험이 그대로 통과한다.
- `server-games/README.md`만 읽고 새 서버형 게임을 시작할 수 있다.
- 커밋은 `task/GAME-V6-sonnet`에 한다.

## 사용자 할 일
- 없음.
