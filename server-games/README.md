# 서버형 게임 만들기

`games/`의 게임은 브라우저 안에서만 돕니다(정적 파일). 이 폴더의 게임은 **서버 프로그램이 있는 게임**입니다. 학급마다 방이 있고, 학생과 교사가 실시간으로 같은 방 상태를 봅니다(alley8, donut, pico, edu-runner-3d, eduworld-3d가 이 방식입니다. pico(피코)는 서버가 모둠마다 판을 돌리는 협동 게임입니다: `docs/tasks/GAME-P1.md`). 앱에서는 교사가 마켓에서 설치하면 Cloud Run에 게임 서버가 하나 생기고, 방을 열고 입장할 때만 켜집니다.

근거: 앱 저장소 `docs/game-modules/server-games-separation-plan-2026-11-20.md` 3-2~3-5절(계약 v1, 상태 보관, 배치).

## 한눈에 보기

```
server-kit/                공용 모듈(의존 모듈 없음, CommonJS). 패키지 안에서는 kit/가 됨
server-games/<id>/         게임 하나
  game.json                게임이 정하는 값(이름, 버전, 통신 방식, 권한, ui …)
  server.js                진입 파일(node server.js)
  public/                  화면 파일
  package.json             "type"을 쓰지 않음(CommonJS)
  package-lock.json        의존 모듈이 없어도 필요함
tools/package-server.js    zip 만들기 + 검사
tools/dev-gateway/         로컬 시험 관문(앱의 관문과 브라우저가 겪는 것이 같게)
```

```bash
npm run dev:server                       # 로컬 시험 관문. http://127.0.0.1:4720/?game=_example&class=c1&students=3
npm run package:server -- server-games/_example     # dist/server/tg-server-example-1.0.0.zip
npm run package:server -- --all                     # _로 시작하지 않는 모든 게임
npm run package:server -- --sync-kit server-games/<id>   # kit/를 게임 폴더에 복사(아래 "개발 중 kit 경로")
npm test                                 # 모든 시험(브라우저 시험 포함). npm run test:unit은 브라우저 시험을 뺌
```

`server-games/_isolation-probe/`는 운영자용 격리 확인 게임입니다(마켓에 내는 게임이 아님). 게임 컨테이너가 밖으로 통신하지 못하고 계정 토큰을 얻지 못하는지 7가지로 확인해 교사 화면에 표로 보여 줍니다. 쓰는 법은 그 폴더의 `README.md`.

## 새 게임 시작하기

1. `server-games/_example/`을 `server-games/<이름>/`으로 복사합니다. 폴더 이름은 `game.json`의 `id`와 같거나 `tg-<폴더 이름>`이어야 합니다(`_`로 시작하는 폴더는 이 규칙을 건너뜀).
2. `game.json`을 고칩니다(아래 표). `id`는 2~32자 영문 소문자·숫자·`-`·`_`, 앱 예약어(`admin`, `api`, `play` …) 금지.
3. `server.js`를 씁니다. 뼈대는 `_example/server.js`를 보세요. 순서는 이렇습니다.
   ```js
   const { requireContext, readContext } = require('./kit/context');   // 호출한 사람
   const { createRooms } = require('./kit/rooms');                     // 학급별 방
   const state = require('./kit/state');                               // 상태 보관(선택)
   const { serveStatic } = require('./kit/static');                    // public/ 서빙
   const ws = require('./kit/ws');                                     // WebSocket(선택)

   server = http.createServer((req, res) => {
     const { pathname } = new URL(req.url, 'http://x');
     if (pathname === '/api/health') { res.writeHead(200); return res.end('ok'); }   // 헤더 없이 200
     if (state.handle(req, res, pathname)) return;        // /__thinkgrow/state (관문만 부름)
     const ctx = requireContext(req, res); if (!ctx) return;   // 없거나 깨졌으면 403
     if (!state.guard(req, res, ctx)) return;                  // 저장본이 오기 전에는 503
     if (!rooms.guard(req, res, ctx)) return;                  // 방을 다시 열기 전 탭은 409 RUN_REPLACED
     ... // ctx.class_id별로 rooms.for(ctx)
   });
   server.listen(Number(process.env.PORT) || 8080, '0.0.0.0');
   ```
4. 화면(`public/`)은 `<script src="tg-client.js">`로 `TgClient`를 읽습니다(`serveStatic`이 kit의 파일을 그 주소로 내어 줌). 주소는 항상 상대경로나 `TgClient.url()`을 씁니다.
5. 의존 모듈이 필요하면 게임 폴더에서 `npm install --package-lock-only --ignore-scripts`로 `package-lock.json`을 만듭니다. 실서버 빌드는 `npm ci --ignore-scripts --omit=dev`와 공개 npm 미러뿐이라 **설치 스크립트가 돌지 않습니다**. 도구는 `npm`을 부르지 않습니다. 의존 모듈이 없으면 `_example/package-lock.json`을 본떠 손으로 씁니다.
6. `npm run dev:server`로 눌러 보고, `npm run package:server`로 zip을 만들어 앱에 올립니다.

## 계약 v1 (게임 컨테이너가 지킬 것)

kit이 대신 해 주는 것에 ◎를 붙였습니다.

| 항목 | 내용 |
|---|---|
| 환경 변수 | `PORT`(기본 8080), `NODE_ENV=production`, `THINKGROW_RUNTIME_ISOLATION=1`. 그 밖에는 읽지 않음 |
| 바인딩 | `0.0.0.0:$PORT` |
| 상태 확인 | `GET /api/health` → 헤더 없이 200 |
| 신원 ◎ | 요청마다 `x-thinkgrow-context` = base64url(UTF-8 JSON). 필드 `actor_id, role, game_id, class_id, room_code, run_id, version, display_name`. 없거나 깨졌거나 필수 필드가 없으면 403(`/api/health`와 `/__thinkgrow/` 제외). `role`은 `teacher`·`student`뿐 |
| 방 ◎ | `class_id`별로 분리. 같은 학급에서 `run_id`가 바뀌면 그 학급의 진행 상태를 새로 시작 |
| 화면 ◎ | 주소는 상대경로. 쿠키·`localStorage`·`sessionStorage`를 쓰지 않음(막혀 있음). 실시간 연결은 끊기면 스스로 다시 붙음 |
| 관문 전용 경로 | `/__thinkgrow/`로 시작하는 경로는 관문만 부름. 브라우저 요청은 관문이 404로 막음 |

- 게임은 헤더를 그대로 믿습니다(실서버에서는 Cloud Run이 관문만 부르게 막음). kit은 서명을 검증하지 않습니다.
- `display_name`은 관문이 항상 넣습니다(게임이 `permissions.identity: "display_name"`을 승인받았으면 실명, 아니면 `플레이어-xxxx` 별명). kit은 40자로 자르고 제어 문자를 뺍니다.
- 게임 화면은 `<iframe sandbox="allow-scripts allow-forms">`(`ui`로 신청한 것만 더함) 안에서 **출처 없는 문서**로 돕니다. `alert`·전체 화면·포인터 잠금·내려받기는 `ui`로 신청해 승인받아야 합니다. `allow-same-origin`·`allow-top-navigation`·`allow-popups`는 어떤 경우에도 주어지지 않습니다.
- 관문이 만든 오류 응답(404·403·502 …)에는 CORS 헤더가 없어서, 샌드박스 안 `fetch`는 상태 코드 대신 `TypeError`를 받습니다(앱의 관문도 같음). 게임이 보낸 응답(503 포함)에는 헤더가 붙습니다.
- 게임 서버로 가는 HTTP 요청은 5분 동안 데이터가 없으면 관문이 끊습니다. SSE는 15초쯤마다 `: beat` 같은 주석 줄을 보내세요(`_example` 참고).

## server-kit

모두 `require('./kit/<이름>')`로 씁니다(zip 안에서 `server-kit/**`가 `kit/**`가 됨).

| 모듈 | 하는 일 |
|---|---|
| `context.js` | `readContext(req)` → 호출한 사람 객체(얼려 있음) 또는 `null`. `requireContext(req, res)`는 실패하면 403 JSON을 쓰고 `null`. WebSocket `upgrade` 이벤트의 `req`에도 씀 |
| `rooms.js` | `createRooms({create})` → `rooms.for(ctx)`가 그 학급의 방. `run_id`가 바뀌면 `create(ctx, previous)`로 새로 만들고(`previous`는 그 학급의 직전 방 또는 `null`) 그 뒤 옛 방의 `dispose()`(있으면)를 부름. 수업 맵·문제 세트처럼 한 판이 아니라 학급에 딸린 데이터는 `create`에서 `previous`의 것을 옮겨 담는다. `rooms.all()` → `[{class_id, run_id, room}]`, `rooms.get(class_id)` → 그 항목 또는 `null`, `rooms.restore(class_id, run_id, room, retired?)`. 학급이 떠난 `run_id`(최근 20개)는 기억하고 저장본에도 담음: 그 `run_id`로 온 요청(방을 다시 열기 전에 열어 둔 탭)은 방을 되돌리지 않음(`for`는 지금 방을 줌). `rooms.guard(req, res, ctx)`는 `state.guard` 다음에 불러 그런 요청에 409 `{error: 'RUN_REPLACED'}`로 답하고, WebSocket 승격은 `rooms.isReplaced(ctx)`로 거부. 앱 관문도 닫힌 회차의 세션을 거부하지만 확인 결과를 3초 재사용하므로, 그 틈을 게임이 막음 |
| `state.js` | 상태 보관(아래). `persist({rooms, exportState, importState})`, `handle(req, res, pathname)`, `guard(req, res, ctx)`, `isRestored(class_id)` |
| `static.js` | `serveStatic(root, {mounts})` → `(req, res, pathname) => boolean`. 폴더 밖 경로·`..`·역슬래시·NUL·숨김 파일(점으로 시작)·심볼릭 링크·드라이브 문자를 거부. `Content-Type`은 확장자로, `X-Content-Type-Options: nosniff`. `/tg-client.js`는 기본으로 kit의 화면용 스크립트 |
| `ws.js` | 의존 모듈 없는 작은 WebSocket 서버. `ws.accept(req, socket, {maxMessageBytes, pingMs})` → 연결(`send`, `on('message')`, `on('close')`, `close(code)`) 또는 `null`. 글·바이너리, 조각 메시지, ping/pong, 닫기. 기본 메시지 상한 1MB |
| `http.js` | `sendJson`, `readBody`, `readJson`, `rejectUpgrade(socket, status, headers)` |
| `client/tg-client.js` | 화면용 `TgClient`(아래) |

### 화면용 `TgClient`

| | |
|---|---|
| `TgClient.url(path)` | 관문이 주는 기준 경로(`window.ThinkgrowGame.base_path`)에 맞춘 주소. 없으면 `./path` |
| `TgClient.fetch(path, opts)` | `fetch` + 쿠키 없음 + 503(상태를 불러오는 중)이면 1초 간격으로 5번 다시 시도 |
| `TgClient.sse(path, {onopen, onmessage, onerror, on: {이름: fn}})` | 끊기면 1·2·4·8초(최대 8초) 간격으로 다시 붙음. 붙을 때마다 `onopen`. `close()`로 멈춤. 다시 붙으면 서버가 전체 상태를 먼저 보내야 함(`Last-Event-ID`는 쓰지 않음) |
| `TgClient.socket(path, {onopen, onmessage, onclose, onerror})` | 같은 간격으로 다시 붙음. `send(data)`는 열려 있을 때만 보내고 `true/false`, `isOpen`, `close()` |
| `TgClient.memory` | `localStorage`와 같은 모양의 메모리 저장소(이 화면이 사는 동안만) |
| `TgClient.me` | `{role, display_name, actor_id}` 또는 `null` |

`window.ThinkgrowGame`(관문이 넣음)에는 위 신원 필드와 `base_path`가 있습니다. `game.json`에 `asset_packs`가 있으면 `ThinkgrowGame.assets`도 생깁니다(앱 V5): `packs`(`[{id, version}]`), `load({pack?, hash, kind: 'glb'|'json'})`(내용 해시로 파일 하나, `ArrayBuffer`), `manifest(pack?)`(그 묶음의 `pack.json`). 파일은 실행 화면(부모 페이지)이 받아 SHA-256을 확인하고 넘겨 줍니다. 게임은 묶음이 어디서 오는지 모르고, 주소를 만들 수 없습니다. 쓰는 예: `tg-eduworld-3d/public/src/glb-loader.js`(`loadHash`)와 `assets.js`(`loadGroup`).

### 게임 자료 나눔 (`ThinkgrowGame.library`, 앱 GAME-S1·S2)

`permissions.content_sharing`을 승인받은 게임의 **교사 세션**에서만, 게임 화면의 `window.ThinkgrowGame.library`(얼린 객체)가 생깁니다. 학생 세션과 권한 없는 게임에는 없고, 그 게임의 `/__thinkgrow_library` 요청은 다른 없는 경로와 같은 404입니다. 모두 `Promise`이고, 실패하면 `error.code`·`error.status`·`error.message`(한국어)를 가진 `Error`입니다(`network`·`timeout`도 있음).

| | |
|---|---|
| `kinds` | 허용된 종류 배열 |
| `list({kind?, q?, subject?, grade_band?, cursor?})` | `{items, next_cursor}`. 최근 순 30개. 공개 정보만(본문 없음) |
| `get(id, {purpose?})` | 공개 정보 + `status` + `data`(올린 JSON 객체). `purpose: 'import'`는 가져간 횟수를 올림(올린 사람 본인과 같은 날 두 번째는 세지 않음) |
| `publish({kind, title, description?, subject?, grade_band?, tags?, data, rights_confirmed, privacy_reviewed})` | 두 확인이 `true`가 아니면 `SHARE_REVIEW_REQUIRED`. `data`는 JSON 객체 1MB까지. 올린 것은 고칠 수 없음. 같은 교사의 같은 내용은 같은 자료 |
| `withdraw(id)` | 올린 사람만. 철회하면 목록·상세에서 사라짐(가져간 사본은 독립이라 남음) |
| `mine()` | 내가 올린 것과 `status`(`published`·`withdrawn`·`hidden`) |
| `report(id, reason)` | 자기 것은 불가, 한 사람이 한 자료에 한 번 |

게임이 할 일: 자기 자료를 나눔용 JSON으로 내보내고(`GET /api/maps/:id/export` 같은 교사 전용 길. 교사·학급·학생·시각 값을 넣지 않는다), 받은 JSON을 **서버에서** 평소 저장과 같은 검사(형식 표시, 한도, 길이, 모르는 칸 버리기)로 넣습니다. 다른 교사가 쓴 문자열은 화면에서 HTML로 넣지 않습니다. 예: `tg-edu-runner-3d`(`server.js`의 `exportSharedMap`·`/api/maps/import`, `sources/edu-runner-3d/client/src/teacher/Share.tsx`), `tg-eduworld-3d`(종류 `lesson`. `server/classroom.cjs`의 `exportLesson`·`importLesson`과 `GET /api/lessons/<id>/export`·`POST /api/lessons/import`, 형식 `tg-eduworld-lesson/v1`에 자료 묶음 버전을 함께 적고 가져올 때 지금 목록에 없는 `assetId`는 `ASSET_UNKNOWN`과 그 id로 거부, 가져온 수업은 검수 표시를 지운 초안. 화면은 빌드 없는 `public/src/share.js`).

로컬 관문(`tools/dev-gateway/library.js`가 앱의 `cloud/server_game_library.js`의 게임 쪽 코드를 그대로 옮긴 것, `library-store.js`가 앱의 S1 서비스를 메모리로 흉내)은 같은 이름·같은 오류 코드로 답합니다. 입장 링크 목록에 나눔 자료 목록, **이 자료 숨기기**(운영자 흉내), **나눔 저장소 비우기** 버튼이 생깁니다(`permissions.content_sharing`이 있는 게임만).

## 상태 보관 (`storage.persists_data: true`)

게임 서버는 재시작되면 메모리가 비므로, 남겨야 할 방 상태는 관문이 대신 보관합니다.

```js
state.persist({
  rooms,
  exportState: (room) => ({ ... }),            // 방 → JSON(소켓 같은 것을 넣지 않음)
  importState: (ctx, data) => room,            // JSON → 방. ctx는 {class_id, run_id}
});
```

- 관문이 부르는 길(브라우저는 404): `GET /__thinkgrow/state?class_id=…&have=<sha256>` → `{boot_id, loaded, rev, digest, state}`(`have`와 `digest`가 같으면 304). `rev`는 같은 `boot_id` 안에서 그 학급 상태가 몇 번째 내용인지입니다: 0에서 시작하고(`PUT`으로 복원된 직후가 0), `GET`이 계산한 `digest`가 그 학급의 직전 `GET`과 다르면 1 올립니다. 관문이 둘일 때 같은 `boot_id`에서 `rev`가 작아지는 저장(늦게 온 옛 저장)을 거부하는 데 씁니다, `PUT /__thinkgrow/state?class_id=…` 본문 `{state}`(`null`이면 "저장본 없음, 빈 채로 시작") → 204. 본문 상한 12MB(넘으면 413).
- 저장되는 것은 학급마다 `{run_id, data}`입니다(그 학급이 떠난 `run_id`가 있으면 `retired: [...]`도 함께. 다시 켜진 뒤에도 옛 탭을 막는 데 씀). `run_id`가 달라지면 그 학급은 `create(ctx, previous)`로 새 방을 만듭니다. 복원된 방도 `previous`로 넘어오므로, 방을 다시 열어도 남아야 하는 데이터는 거기서 옮겨 담으면 됩니다. 옮기지 않은 것은 사라집니다.
- **복원 전 보호**: 그 학급의 `PUT`이 오기 전에는 `state.guard()`가 게임 요청에 `503` + `x-thinkgrow-state: required`로 답합니다(`/api/health`·`/__thinkgrow/` 제외). 관문이 이것을 보면 저장본을 넣습니다. 화면 로드(`Accept: text/html`)에는 1초 뒤 스스로 다시 읽는 작은 페이지를, 그 밖에는 JSON을 줍니다. WebSocket 승격은 `state.isRestored(ctx.class_id)`를 확인해 직접 `rejectUpgrade(socket, 503, {'x-thinkgrow-state': 'required'})`로 거부합니다.
- 학급마다 **첫 `PUT`만 적용**됩니다. 이미 복원된 학급에 오는 `PUT`은 204만 주고 무시해서, 늦게 온 복원이 새 상태를 덮지 못합니다.
- 관문은 쓰기 요청(GET·HEAD가 아닌 것) 뒤 1초 안, SSE·WebSocket 연결이 있는 동안 10초마다, 마지막 연결이 끊긴 직후에 `GET`으로 가져가 저장합니다. 따라서 마지막 쓰기 뒤 1초 안에 서버가 죽으면 그 변경은 잃습니다. `loaded: false`인 상태는 저장하지 않습니다.
- LAN(설치판)용 "파일 저장" 뒷단은 자리만 있습니다(`persist({backend})`는 지금 오류).

## game.json

게임이 정하는 값만 씁니다. `runtime`(엔진 `node:22`, 진입 `node server.js`, 포트 8080, 상태 확인 `/api/health`), `lockfile`, `endpoints`, `max_instances: 1`, `network_egress: "none"`, `allowed_roles`는 도구가 고정하며 쓰면 오류입니다.

| 필드 | 규칙 |
|---|---|
| `id`, `name`, `version`, `author` | 필수. 앱 규칙(id 2~32자, SemVer, 이름·제작자 100자 이하) |
| `category`, `description` | 선택. 기본 `학습 게임`, 설명 1000자 이하 |
| `transports` | `http`, `https`, `websocket`, `wss`, `sse` 중에서. 기본 `["http"]` |
| `permissions.identity` | `"alias"`(기본) 또는 `"display_name"` — 화면에 실명을 받을지 |
| `permissions.content_sharing` | 교사끼리 나눌 자료 종류의 배열(기본 없음). 항목은 `[a-z][a-z0-9_]{1,30}`, 4개까지, 중복 없음. 없거나 빈 배열이면 manifest에 이 키가 들어가지 않습니다(zip이 달라지지 않음). 승인은 운영자가 낸 게임만(앱 GAME-S2). 있으면 교사 화면에 `ThinkgrowGame.library`가 생깁니다(아래) |
| `ui` | `modals`, `pointer_lock`, `fullscreen`, `downloads`(참·거짓, 기본 모두 거짓). 다른 키는 오류 |
| `storage.persists_data` | 상태 보관을 쓰는지(기본 거짓) |
| `asset_packs` | `[{"id": "...", "version": "..."}]`(기본 빈 목록, 앱 V5 이후) |
| `resources.memory` | `512Mi`~`1Gi`(기본 `512Mi`) |
| `resources.timeout_seconds` | `transports`에 `sse`가 있으면 300까지, `sse` 없이 `websocket`·`wss`가 있으면 3600까지, 둘 다 없으면 300까지(기본은 그 상한). SSE는 페이지를 닫아도 Cloud Run이 이 시간까지 요청을 붙잡아 게임 서버가 꺼지지 않기 때문입니다(앱 예행 2026-11-30). 앱 관문도 SSE를 5분마다 끊고, 화면은 TgClient가 다시 붙입니다 |
| `resources.max_concurrency` | 250까지(기본 80) |

`permissions.identity`, `ui`, `storage`, `asset_packs`는 앱이 GAME-V1·V3·V5에서 받기 시작하는 항목입니다. 지금 앱 코드는 이 항목을 모르고 무시하며, `timeout_seconds` 3600과 `max_concurrency` 250은 앱 V1이 병합되어야 통과합니다.

## 패키지와 검사

`npm run package:server -- server-games/<id>`는 `dist/server/<id>-<version>.zip`을 만듭니다. zip **루트**에 `manifest.json`(도구가 `game.json`에서 만듦, 스키마 `tools/server-manifest.schema.json`), `package.json`, `package-lock.json`, `server.js`, `public/**`, 게임의 나머지 파일, `kit/**`(= `server-kit/**` 복사)가 옵니다. 같은 입력이면 같은 zip입니다(파일 순서·시각·권한 고정). 만든 뒤 zip을 다시 읽어 같은 검사를 한 번 더 합니다.

검사(`tools/lib/server-rules.js`)는 앱의 `cloud/server_game_package.py`·`server_game_build.py`와 같습니다(앱 저장소가 옆에 있으면 `tests/server-rules-parity.test.js`가 상수를 비교하고, `tests/server/app-inspect.test.js`가 앱의 `inspect_server_package`에 `_example` zip을 직접 넣어 봄).

- zip 16MB, 푼 크기 100MB, 파일 500개, 압축률 10배(푼 크기가 10MB를 넘을 때만 적용, 앱과 같음)
- 금지 확장자(`.exe .dll .so .bat .cmd .ps1 .sh …`), 민감한 파일 이름(`.env`, `*.pem`, `*.key`, `id_rsa` …), 비밀값 패턴(OpenAI 키, 개인 키, AWS 키, 서비스 계정), Windows 장치 이름, 경로 순회, 심볼릭 링크, 중복 경로
- `package-lock.json`이 **zip 루트**에 있을 것(없으면 만드는 법을 알려 주며 실패), 그 안의 모든 `resolved`가 `https://registry.npmjs.org/…`일 것
- 진입 파일(`server.js`)이 있을 것. 앱보다 엄격한 곳: 경로의 빈 조각(`a//b`)과 진입 파일 존재 확인
- 게임 폴더의 `kit/`, `node_modules/`, `.git/`은 넣지 않습니다. `.env` 같은 점 파일은 넣어서 검사가 거부하게 합니다.

## 개발 중 `kit` 경로

게임 코드는 `require('./kit/context')`처럼 씁니다. 이 경로가 개발 중에도 같도록, 다음 두 길을 둡니다. 심볼릭 링크·junction은 쓰지 않습니다.

1. **로컬 시험 관문(권장)**: 게임을 패키지한 zip을 임시 폴더에 풀어서 `node server.js`로 돌리므로 `kit/`가 자동으로 있습니다. 게임 폴더에 아무것도 만들지 않습니다. 게임을 다시 켜면(서버 죽이기 → 살리기) 고친 코드로 다시 패키지합니다.
2. **게임 폴더에서 직접 실행**: `npm run package:server -- --sync-kit server-games/<id>`가 `server-kit/`를 `server-games/<id>/kit/`로 복사합니다. 그 뒤 게임 폴더에서 `PORT=8080 node server.js`. 이 `kit/`는 `.gitignore`(`server-games/*/kit/`)에 있고, 패키지 때는 무시합니다(zip의 `kit/`는 항상 `server-kit/`에서 옴). `server-kit/`을 고치면 다시 복사하세요.

## 로컬 시험 관문 (`npm run dev:server`)

```
http://127.0.0.1:4720/?game=_example&class=c1&students=3
http://127.0.0.1:4720/?game=_example&class=c1&students=3&class=c2&students=1     # 학급 둘
```

- 4720은 앱 역할(입장 링크 목록), 4721은 게임 출처(실행 화면과 게임 응답)입니다. 서로 다른 출처입니다. `--port`, `--gateway-port`, `--host`로 바꿉니다.
- 링크 하나가 사람 한 명입니다: 교사 1명 + 학생 N명, 학급 최대 4개. 누르면 새 탭에서 앱의 관문과 같은 **실행 화면**(뒤로 가기 링크 + 샌드박스 iframe)이 뜹니다.
- 학급마다 **방 다시 열기**(`run_id`를 바꿈), 게임마다 **게임 서버 죽이기 / 살리기**, **실명/별명 전환** 버튼이 있습니다. 서버를 죽이면 화면이 "끊김"이 되고, 살리면 스스로 다시 붙고 저장된 상태가 돌아옵니다.
- 의존 모듈이 있는 게임(`package.json`의 `dependencies`)은 먼저 게임 폴더에서 `npm ci --ignore-scripts`로 설치합니다(`node_modules/`는 git이 무시하고 패키지에도 들어가지 않음). 설치하지 않았으면 관문이 "먼저 설치하라"는 오류로 게임을 켜지 않습니다. `devDependencies`만 있거나 의존 모듈이 없으면 설치가 필요 없습니다(`NODE_PATH`는 `node_modules`가 있을 때만 줌).
- 게임 서버는 관문이 자식 프로세스로 띄웁니다(패키지한 것을 임시 폴더에 풀어 `node server.js`, 환경 변수는 계약의 세 개만, `127.0.0.1`의 빈 포트). 처음 입장할 때 켜지고, 스스로 죽으면 다음 요청에 다시 켜집니다(버튼으로 죽인 것은 버튼으로 살릴 때까지 502).
- 상태는 `tools/dev-gateway/.data/<게임>/<학급>.json`에 저장됩니다(git이 무시). 지우면 빈 상태로 시작합니다.
- `GET /control/status`가 게임·학급 상태를 JSON으로 줍니다.
- 자료 묶음을 쓰는 게임(`asset_packs`, 예: `tg-eduworld-3d`)은 묶음 빌드 폴더를 알려 주어야 들어갈 수 있습니다: `npm run dev:server -- --asset-pack eduworld-library=<폴더>`. 폴더는 앱의 `scripts/eduworld_asset_pack.py`가 만든 것(`blobs/`와 `packs/<id>/<version>/pack.json`)입니다. 관문은 이 폴더를 자기 `127.0.0.1` 포트에서 버킷처럼 내줍니다(blob은 gzip·`immutable`, `pack.json`은 1시간 캐시, 관문 출처에만 CORS). 폴더가 없거나 그 버전이 없으면 실행 화면 대신 무엇을 하라는 503 안내가 뜹니다. 묶음이 없는 게임의 실행 화면은 전과 같습니다.

앱의 관문과 같게 만든 것: 실행 화면과 CSP, iframe `sandbox`/`allow`(`ui`에서), 게임 경로 접두사(세션 값이 든 긴 경로), 게임 응답의 `no-store`와 CSP·`nosniff`, 게임 HTML에 넣는 주입 스크립트(`/__thinkgrow_gateway.js`: `fetch`·XHR·WebSocket·EventSource 주소 고치기, `window.ThinkgrowGame`, HTML의 `src`/`href`/`action` 절대경로 고치기, 스크립트에 `crossorigin`), 게임 서버로 가는 요청에 `x-thinkgrow-context`를 붙이고 브라우저가 보낸 같은 이름의 헤더는 버림(허용 목록에 없는 헤더는 모두 버림), `/__thinkgrow/` 요청은 404(`%5f` 같은 인코딩·`//`·대소문자 포함), 상태 보관.

### 로컬 관문과 앱의 차이

| | 앱(실서버) | 로컬 관문 |
|---|---|---|
| 입장권·세션 | 5분 HMAC 입장권, 권한을 5초마다 다시 확인(방이 닫히면 끊김) | 메모리의 무작위 값. 입장권은 5분 동안 다시 써도 됨(새로고침용). 재확인 없음. 대신 "방 다시 열기" 때 그 학급의 SSE·WebSocket을 끊어 화면이 새 `run_id`로 다시 붙게 함 |
| 앱 쪽 화면 | 게임 관제실·학생 배움터 | 입장 링크 목록. 실행 화면의 뒤로 가기는 이 목록. 실행 화면에 개발용 이름표(`#dev-who`)가 더 있음 |
| 신원 | 앱이 학급·교사·학생을 확인 | 학급마다 다른 가짜 교사 1명(`teacher-<학급>`, 이름은 `c1` 김은지, `c2` 이도현 … 그 밖의 학급 이름은 해시로 고름)·학생 N명. 별명은 `플레이어-` + `sha256(run_id:actor_id)` 앞 4자(앱의 규칙이 아님. 교사도 같은 규칙) |
| 게임 서버 | 교사마다 Cloud Run 서비스 1개, 학급 여럿이 한 서비스, ID 토큰, IAM | 게임당 자식 프로세스 1개, 학급 여럿이 한 프로세스. 토큰·IAM 없음(같은 PC의 다른 프로그램이 127.0.0.1 포트를 직접 부를 수 있음. 개발용) |
| 한도 | 시간 제한·동시 요청·메모리·CPU를 Cloud Run이 강제 | 강제하지 않음(`game.json`에서 검사만). 3600초 연결 끊김도 흉내 내지 않음 |
| 상태 보관 | Cloud Storage + Firestore, fence, 관문 여럿 | JSON 파일. fence 없음. 관문이 12MB 넘는 본문은 저장하지 않음 |
| 시작 | 콜드 스타트 몇 초, 설치 때 서비스 생성 30~90초 | 빠름 |
| 환경 변수 | 계약의 세 개 | 계약의 세 개와, 게임 폴더(`server-games/<id>/`)에 `node_modules`가 있을 때 그 폴더를 가리키는 `NODE_PATH`(**로컬 전용**: 임시 폴더에 푼 패키지에는 `node_modules`가 없어서 `require`가 의존 모듈을 찾게 하려는 것. 실서버는 이미지를 만들 때 `npm ci --ignore-scripts --omit=dev`를 함). Windows는 운영체제가 기본 변수(PATH, TEMP …)를 더 붙임. `SystemRoot`는 직접 넘김 |
| `ui` | 앱 V1 병합 뒤부터 읽음 | 지금부터 반영(`sandbox`와 CSP의 `sandbox` 토큰 양쪽) |
| 자료 묶음 | 앱 V5: 공개 Cloud Storage 버킷, 승인 목록(`cloud/asset_packs.json`)의 묶음만, 버킷 주소는 `https://storage.googleapis.com/<버킷>` | `--asset-pack <id>=<폴더>`로 준 빌드 폴더를 `http://127.0.0.1:<빈 포트>`에서 내줌(승인 목록 없음. 폴더를 준 묶음이 승인된 것). 실행 화면의 중개 스크립트와 게임의 `ThinkgrowGame.assets`는 앱의 `cloud/server_game_assets.js`를 그대로 복사(같은 한도·오류 코드·해시 확인·CSP nonce). 앱 저장소가 옆에 있으면 시험이 두 복사본이 같은지 봄 |
| 게임 자료 나눔 | 앱 GAME-S1·S2: Firestore + Cloud Storage(본문 1MB, sha256 확인, 철회·숨김 때도 본문은 보관), 교사가 그 게임을 **설치했는지** 확인(`GAME_NOT_INSTALLED`), 마켓 접근 확인, 운영자 승인 종류(`content_sharing`)만, 승인 기록과 방 snapshot 이중 확인, 세션 1분 60번·교사 하루 올리기 50개·열어 보기 500번, 운영자 검토 도구 | 관문 프로세스의 **메모리**(껐다 켜면 비어 있음. 버튼으로도 비움). 설치 확인과 마켓 확인이 없어 `GAME_NOT_INSTALLED`는 나오지 않음. 한도(1분 60번, 하루 50개·500번, 200개)와 오류 코드·메시지는 같음. 검색은 소문자·공백 정리만(앱의 마켓 정규화는 옮기지 않음). 본문 정렬 키 순서와 숫자 표기는 JS 방식. 운영자 숨김은 입장 링크 목록의 버튼. 앱의 게임 쪽 코드(`gameLibraryClient` 등)는 그대로 복사, 앱 저장소가 옆에 있으면 `tests/server/gateway-library.test.js`가 같은지 봄 |

## 시험 쓰기

- 시험은 `tests/server/`에 있습니다. `kit-*.test.js`(kit), `package-server.test.js`(도구·검사), `gateway.test.js`(관문, 브라우저 없이), `gateway-assets.test.js`(관문의 자료 묶음, 작은 가짜 묶음), `gateway-library.test.js`(관문의 게임 자료 나눔: 여섯 동작, 두 확인, 철회·숨김, 게임별 분리, 한도), `app-inspect.test.js`(앱의 검사에 넣어 봄, 앱 저장소와 `python`이 있을 때), `gateway.browser.test.js`(Playwright, 이름이 `browser:`로 시작해 `npm run test:unit`에서 빠짐).
- `tests/server/helpers.js`의 `startTestGateway()`·`enter()`·`asGame()`으로 관문을 띄워 게임을 두드릴 수 있습니다.
- `eduworld.browser.test.js`는 진짜 자료 묶음 빌드 폴더(약 280MB, 저장소에 넣지 않음)가 필요합니다. `TG_EDUWORLD_PACK_DIR`로 가리키고, 없으면 이유를 적고 건너뜁니다.
- 브라우저 시험은 Playwright와 Chrome이 필요합니다. 설치돼 있지 않으면 `NODE_PATH=<playwright가 있는 node_modules>`, `TEST_BROWSER_EXECUTABLE=<chrome 실행 파일>`을 줍니다. `TG_SKIP_BROWSER=1`이면 건너뜁니다.
- 앱 저장소를 옆에 두려면(`../thinkgrow-school-apply`) 또는 `THINKGROW_APP_REPO`로 가리키면 `tests/server-rules-parity.test.js`와 `app-inspect.test.js`가 돕니다.
