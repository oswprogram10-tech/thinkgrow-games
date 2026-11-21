# thinkgrow-games

ThinkGrow 게임 전용 저장소입니다. 게임을 앱 코드와 떼어 **버전이 있는 패키지(zip)**로 만들고, 앱에 올려 검사·검토·승인을 받습니다. 앱을 다시 배포하지 않고 게임만 갱신할 수 있습니다.

근거 문서: 앱 저장소 `docs/game-modules/game-platform-plan-2026-11-15.md` 5장(공통 SDK, 단계 R)·6장(게임 저장소, 단계 G).

## 구성

| 폴더 | 내용 |
|---|---|
| `sources/<이름>/` | 빌드가 필요한 게임의 소스(React+Vite 등). `npm run build:source -- <이름>`이 빌드해 `games/<이름>/`에 넣음. 지금은 `drawer-sort`(나머지는 단계 T에서 옮겨 옴) |
| `games/<이름>/` | 게임 하나가 폴더 하나. 예제 `games/_example/`, 빌드본 `games/drawer-sort/`(manifest id는 `tg-drawer-sort`). 폴더 이름은 manifest id와 같거나, `tg-<폴더 이름>`(`_`는 `-`)이어야 함 |
| `server-games/<이름>/` | **서버형 게임**(서버 프로그램이 있는 게임). 예제 `server-games/_example/`. 만드는 법은 `server-games/README.md` |
| `server-kit/` | 서버형 게임의 공용 모듈(신원·방·상태 보관·정적 서빙·WebSocket·화면용 `TgClient`). 패키지 안에서 `kit/`가 됨 |
| `sdk/` | `thinkgrow-game-sdk` v1 — 게임이 셸과 대화하는 ES 모듈, 메시지 스키마(`sdk/schema/v1/`), 작은 스키마 검사기 |
| `tools/` | `package.js`(zip 만들기), `check-manifest.js`(manifest 검사), `dev-shell/`(가짜 실행 화면), `package-server.js`(서버형 zip), `dev-gateway/`(서버형 게임 로컬 시험 관문), `lib/`(규칙·zip·검사) |
| `tests/` | `node --test`로 도는 테스트 |

## 빠른 시작

Node.js 22.2 이상, 브라우저 테스트에는 Google Chrome이 필요합니다.

```bash
npm install
```

```bash
npm test
```

```bash
npm run dev -- games/_example
```

`npm run dev`는 가짜 실행 화면을 띄웁니다. 브라우저에서 `http://127.0.0.1:4710/`을 열면 게임이 실제와 같은 샌드박스·CSP로 뜨고, 오른쪽에 받은 메시지가 보입니다. 폴더를 주면 다시 시작할 때마다 새로 읽고, `dist/…zip`을 주면 만든 패키지 그대로 띄웁니다.

```bash
npm run build:source -- drawer-sort
```

`sources/drawer-sort/`에서 `npm ci`와 `npm run build`를 돌리고, 결과를 `games/drawer-sort/`에 넣습니다(`manifest.json`은 그대로). 빌드본도 커밋하므로 빌드 없이 같은 패키지를 다시 만들 수 있습니다. SDK는 번들에 넣지 않고, 패키지 맨 위의 `thinkgrow-game-sdk.js`를 실행 때 불러옵니다.

```bash
npm run package -- games/<id>
```

`dist/<id>-<version>.zip`이 생깁니다. 이 zip을 앱에 올립니다. `npm run package -- --all`은 `_`로 시작하지 않는 모든 게임을 만듭니다.

| 명령 | 하는 일 |
|---|---|
| `npm test` | 모든 테스트(헤드리스 Chrome 확인 포함) |
| `npm run test:unit` | 브라우저 테스트를 뺀 나머지 |
| `npm run build:source -- <이름>` | `sources/<이름>/`을 빌드해 `games/<이름>/`에 넣기 |
| `npm run check:manifest` | `games/*/manifest.json` 검사 |
| `npm run package -- <폴더…> \| --all [--out dir]` | 패키지 zip 만들기 |
| `npm run dev -- <폴더 또는 zip> [--port 4710]` | 가짜 실행 화면(셸은 4710, 게임 출처는 4711) |
| `npm run package:server -- <server-games/id…> \| --all [--out dir] \| --sync-kit <폴더>` | 서버형 게임 zip 만들기(`dist/server/`) |
| `npm run dev:server [-- --port 4720]` | 서버형 게임 로컬 시험 관문(앱 역할 4720, 게임 출처 4721) |

## 게임이 도는 환경

게임은 앱과 **다른 출처**에서 `<iframe sandbox="allow-scripts allow-forms">` 안에 뜨고, 게임 출처는 이 헤더를 보냅니다(`tools/dev-shell/csp.js`).

```
Content-Security-Policy: sandbox allow-scripts allow-forms; default-src 'self' data: blob:;
  script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none';
  frame-ancestors <앱 출처>; object-src 'none'; base-uri 'none'
Access-Control-Allow-Origin: *
```

그래서 게임은:

- 네트워크를 쓸 수 없습니다(`fetch`, `XMLHttpRequest`, WebSocket, JSON 모듈 import 모두 막힘). 데이터는 `.js` 모듈로 둡니다.
- 쿠키·`localStorage`·`sessionStorage`·`indexedDB`가 오류를 냅니다. 이어 하기는 `saveState`/`loadState`를 씁니다.
- 인라인 `<script>`, `onclick=` 같은 인라인 이벤트, `eval`, CDN·Google Fonts 같은 외부 주소를 쓸 수 없습니다.
- `alert`/`confirm`/`prompt`/`window.open`이 동작하지 않습니다.
- 앱과는 SDK의 `postMessage`로만 대화합니다.

## SDK (`sdk/thinkgrow-game-sdk.js`, v1.1.0)

```js
import * as sdk from './thinkgrow-game-sdk.js';   // 패키저가 패키지 맨 위에 넣는 파일

const info = await sdk.ready();              // { runId, alias, lang, mode, config, permissions, ... }
const saved = await sdk.loadState();         // 저장한 값 또는 null            (권한 save)
await sdk.saveState({ level: 3 });           // JSON 값, 32KB 이하            (권한 save)
sdk.reportProgress(0.4, 'q2');               // 0~1, 초당 1회로 합쳐서 보냄    (권한 progress)
await sdk.submitResult({ score, maxScore, durationMs, correct, total });  // 실행당 1회 (권한 result)
sdk.onPause(fn); sdk.onResume(fn); sdk.onEnd(fn);   // 교사가 멈춤·재개·종료할 때
const set = await sdk.loadContent();         // 교사가 고른 문항 세트(정답 없음) 또는 null (권한 content, 1.1.0)
await sdk.checkAnswer(itemId, leftId, rightId); // 두 카드가 짝인지 셸(서버)이 판정 → true/false (권한 content, 1.1.0)
sdk.reportError(err, 'where');               // 코드와 짧은 메시지만. 이메일·긴 숫자·URL 쿼리는 지움
sdk.exit('completed');                       // 게임이 스스로 끝냄(응답을 기다리지 않음)
```

- 시작 정보에는 실명·학번·이메일이 없습니다. `alias`(별칭)만 옵니다.
- 실패하면 `SdkError`가 나고 `err.code`로 구분합니다: `TIMEOUT`, `NOT_READY`, `PERMISSION_DENIED`, `ALREADY_SUBMITTED`, `STATE_TOO_LARGE`, `INVALID_PAYLOAD`, `EXITED`, 그리고 셸이 돌려준 코드(`RATE_LIMITED`, `RUN_ENDED`, `VERSION_UNSUPPORTED` …).
- 응답 대기 시간: 기본 5초, `ready`는 10초.
- `submitResult`가 시간 초과 등으로 실패하면 다시 부를 수 있습니다. 셸이 한 번 받은 뒤에는 `ALREADY_SUBMITTED`입니다.

### 메시지 형식

모든 메시지는 `{ sdk: 'thinkgrow', v: <주 버전>, id, type, payload }`입니다. 셸은 요청에 `type: 'reply'`, **같은 `id`**로 `{ ok: true, data }` 또는 `{ ok: false, error: { code, message } }`를 돌려줍니다.

| type | 방향 | 응답 | 권한 | payload |
|---|---|---|---|---|
| `ready` | 게임→셸 | 시작 정보 | - | `{ sdkVersion }` |
| `progress` | 게임→셸 | ack | progress | `{ value: 0~1, stage? }` |
| `result` | 게임→셸 | ack | result | `{ score, maxScore, durationMs, correct?, total? }` |
| `save` | 게임→셸 | ack | save | `{ state }` (JSON 32KB 이하) |
| `load` | 게임→셸 | `{ state }` | save | `{}` |
| `content` | 게임→셸 | `{ set }` (아래) | content | `{}` |
| `check` | 게임→셸 | `{ correct }` | content | `{ itemId, leftId, rightId }` |
| `error` | 게임→셸 | ack | - | `{ code, message, where? }` |
| `exit` | 게임→셸 | 없음 | - | `{ reason? }` |
| `pause` / `resume` / `end` | 셸→게임 | 없음 | - | `{}` / `{}` / `{ reason? }` |

`content`의 `set`은 `null` 또는 `{ id, title, items: [{ id, type: 'matching', title, pairCount, left: [{ id, text }], right: [{ id, text }] }] }`입니다(문항 1~30개, 한쪽 카드 2~8장). `pairCount`는 그 문항의 짝 수입니다(짝 없는 카드가 섞여 있을 수 있음). 정답 짝은 들어 있지 않고, 카드 id도 짝을 드러내지 않습니다. 짝 판정은 `check`로 셸에 묻고, 앱은 서버에서 채점·기록합니다. 가짜 실행 화면은 `--content set.json`(정답 포함 형식: `tools/dev-shell/shell-core.js`의 `options.content`)으로 시험할 수 있습니다.

메시지마다 JSON 스키마가 `sdk/schema/v1/<type>.schema.json`에 있고, `sdk/schema/v1/index.json`에 방향·응답 여부·권한·상한이 모여 있습니다. `sdk/schema/validate.js`는 이 스키마들이 쓰는 키워드만 구현한 작은 검사기입니다(모르는 키워드가 있으면 오류).

### 버전 규칙

- 게임은 `manifest.json`의 `"sdk": "1"`에 SDK **주 버전**을 적습니다.
- 셸은 **현재 주 버전과 그 바로 앞 주 버전**을 받습니다(`isSupportedMajor(v, current)`). 주 버전 안에서는 기능 추가만 하고, 바꾸거나 빼지 않습니다.
- SDK는 자기 주 버전과 같은 `v`의 메시지만 받습니다. 셸은 게임이 보낸 `v`로 답합니다.

## manifest.json

게임 폴더의 `manifest.json`(원본 형식, `tools/manifest.schema.json`):

```json
{
  "id": "example-sums",
  "name": "덧셈 다섯 문제 (예제)",
  "version": "1.0.0",
  "entry": "index.html",
  "sdk": "1",
  "permissions": ["result", "progress", "save"],
  "author": "ThinkGrow 예제",
  "description": "선택, 1000자 이하",
  "category": "선택, 60자 이하"
}
```

| 필드 | 규칙 |
|---|---|
| `id` | 영문 소문자·숫자로 시작, 소문자·숫자·`-`·`_` 2~32자. 앱 예약어(`admin`, `api`, `play` …) 금지. 폴더 이름과 같거나 `tg-<폴더 이름>`이어야 함 |
| `version` | `1.0.0` 형식(SemVer, `-beta.1` 같은 꼬리 허용) |
| `entry` | 패키지 안의 `.html` 상대 경로 |
| `sdk` | SDK 주 버전 문자열. 이 저장소는 지금 `"1"`만 빌드 |
| `permissions` | `result`, `progress`, `save`, `content` 중 쓰는 것. 코드가 쓰는데 선언하지 않으면 패키징 거부, 선언만 하고 안 쓰면 경고 |
| `author`, `name` | 1~100자 |
| `contentScoring` | 선택. `{ pointsPerPair: 1~1000, pointsPerMiss: 0~1000 }`. `permissions`에 `content`가 있을 때만. 교사 문항 판의 결과를 앱이 서버가 본 짝·틀린 횟수로 다시 계산하는 공식: `max(0, pointsPerPair × 찾은 짝 − pointsPerMiss × 틀린 횟수)`, 만점 `pointsPerPair × 전체 짝`. 없으면 앱은 점수를 `만점 × 찾은 짝 / 전체 짝`으로 자르기만 함 |

다른 필드는 거부합니다. 패키저가 zip에 넣는 `manifest.json`에는 앱 업로드 경로가 읽는 필드(`schema_version: "1.0"`, `runtime: {type: "static", entry_file}`, `endpoints`, `transports`, `storage`)와 `sdkVersion`을 더합니다.

## 패키지 규칙 (`tools/package.js`)

앱의 `cloud/game_package.py` `inspect_package`, `cloud/game_service.py`, `cloud/local_compat.py`와 같은 규칙입니다(`tools/lib/rules.js`, 앱 저장소가 옆에 있으면 `tests/rules-parity.test.js`가 비교). 둘이 다르면 엄격한 쪽을 따릅니다.

- zip 50MB, 풀었을 때 200MB, 항목 1000개 이하. manifest 256KB 이하, UTF-8(BOM 없음).
- 허용 확장자: `.html .css .js .mjs .json .png .jpg .jpeg .gif .svg .webp .ico .mp3 .wav .ogg .woff .woff2 .ttf .glb .gltf .md .txt`. 확장자 없는 파일·`.sig`·`.map`·`.wasm`·실행 파일은 거부.
- 경로: `..`, `.`, `:`, 역슬래시, 제어 문자, Windows 예약 이름(`con`, `aux` …), 심볼릭 링크 금지. 점으로 시작하는 파일과 `node_modules/`는 넣지 않음.
- HTML: 인라인 `<script>`(importmap 포함), 외부 주소의 `<script src>`·`<link href>`·`<img src>` 등, 인라인 이벤트 속성, `javascript:` 주소, `<base>`, `<object>`/`<embed>`, meta refresh는 거부. 가리킨 로컬 파일이 없어도 거부.
- JS: 외부 주소 import, 번들되지 않은 패키지 이름 import(`import x from 'lib'`), JSON 모듈 import, 없는 파일 import는 거부. 네트워크·저장소·`eval`·대화상자는 경고.
- CSS: 외부 주소 `url()`·`@import`는 거부(`data:`는 허용).
- `thinkgrow-game-sdk.js`는 패키저가 `sdk/`에서 패키지 맨 위에 넣습니다. 게임 폴더에 같은 이름의 파일이 있으면 거부합니다.
- 같은 입력이면 같은 zip(경로 정렬, 고정 시각)이 나옵니다. 만든 뒤 zip을 다시 읽어 같은 규칙으로 한 번 더 검사합니다.

알아 둘 점: 앱의 설치판 호환 표시(`local_compat`, 정보용)는 `permissions`가 객체여야 한다고 보므로, SDK 게임은 "설치판 비호환"으로 표시됩니다. SDK 게임은 온라인 셸이 있어야 돌기 때문에 맞는 표시입니다. 또 지금 앱은 내장 게임 id(drawer-sort 등)로 올리는 것을 막으므로, 그 id는 패키저가 경고만 합니다(단계 T에서 앱 쪽 정리 필요).

## 가짜 실행 화면 (`tools/dev-shell/`)

- `server.js`: 서버 두 개. 셸(기본 4710)과 게임 출처(기본 4711)가 서로 다른 출처입니다. 게임 응답에는 위의 운영과 같은 CSP·샌드박스 헤더가 붙습니다.
- `shell.html`/`shell.js`: 게임을 `sandbox="allow-scripts allow-forms"` iframe으로 띄우고, 가짜 시작 정보(편집 가능)를 넣고, 받은 메시지·결과·저장 상태를 보여 줍니다. 일시정지·재개·종료 버튼이 있습니다.
- `shell-core.js`: DOM 없는 셸 쪽 메시지 규칙. 앱 셸(단계 S2/R)의 참고 구현입니다.

## 서버형 게임

`games/`의 게임은 브라우저 안에서만 돕니다. 서버 프로그램이 있고 학급마다 방이 있는 게임(alley8, donut, pico, edu-runner-3d, eduworld-3d)은 `server-games/`에서 만들고, 앱에 **서버형 게임**으로 올립니다. 앱에서는 교사가 설치하면 게임 서버가 하나 생기고 방을 열 때만 켜집니다. 이 단계(GAME-V6)에서는 자리와 도구만 만들었고 게임은 아직 옮기지 않았습니다.

- 만드는 법·계약 v1·`server-kit`·상태 보관·검사 규칙·로컬 시험 관문과 앱의 차이: **`server-games/README.md`**
- `npm run dev:server` → `http://127.0.0.1:4720/?game=_example&class=c1&students=3`에서 교사 1명 + 학생 3명의 실행 화면을 앱과 같은 샌드박스·CSP로 열고, 게임 서버를 죽였다 살리고, 방을 다시 열 수 있습니다.
- `npm run package:server -- server-games/_example` → `dist/server/tg-server-example-1.0.0.zip`(루트에 `manifest.json`, `package.json`, `package-lock.json`, `server.js`, `public/`, `kit/`)
- 앱 저장소가 옆에 있으면 `tests/server-rules-parity.test.js`가 검사 상수를, `tests/server/app-inspect.test.js`가 앱의 `inspect_server_package`와의 일치를 확인합니다.

## 릴리스 태그 (아직 만들지 않음)

| 태그 | 언제 |
|---|---|
| `sdk@<version>` (예: `sdk@1.0.0`) | `sdk/package.json`의 version을 올리고 테스트가 통과한 커밋에 |
| `<id>@<version>` (예: `drawer-sort@1.2.0`) | `games/<id>/manifest.json`의 version을 올리고, 그 커밋에서 만든 zip을 앱에 올릴 때 |

- 같은 태그를 다시 쓰지 않습니다. 앱에 올린 버전은 바꿀 수 없으므로, 고치려면 version을 올립니다.
- SDK 주 버전을 올리면(`sdk@2.0.0`) `sdk/schema/v2/`를 새로 만들고 v1 스키마는 남깁니다. 셸은 v2와 v1을 함께 받습니다.
- 출시 흐름: 태그한 커밋에서 `npm test` → `npm run package -- games/<id>` → 앱 업로드 → 4개 도구 검사 → 검토 → 승인.

## 앱 셸(단계 S2/R)이 이 저장소에서 가져갈 것

1. `sdk/schema/v1/*.json`과 `sdk/schema/validate.js`를 복사하고, 이 저장소와 같은지 확인하는 테스트를 둡니다.
2. 메시지 확인은 `event.source === iframe.contentWindow`로 합니다. sandbox에 `allow-same-origin`이 없으므로 게임 메시지의 `event.origin`은 문자열 `"null"`이라 출처로는 게임을 가릴 수 없습니다. 셸이 게임에 보낼 때도 targetOrigin은 `'*'`여야 합니다.
3. 규칙은 `tools/dev-shell/shell-core.js`와 `tests/shell-core.test.js`에 있습니다: 지원하지 않는 주 버전·형식 오류·모르는 type·선언하지 않은 권한·`ready` 전 요청·결과 2회·점수>최대 점수·정답 수>문항 수·진행 보고 초당 1회 초과·종료 뒤 진행/저장·`exit` 뒤 모든 요청 → 거부.
4. 게임 출처는 `Access-Control-Allow-Origin: *`을 보내야 합니다. 샌드박스 문서는 출처가 없어서 `<script type="module">`과 글꼴을 CORS로 받는데, 이 헤더가 없으면 모듈 스크립트가 아예 실행되지 않습니다(헤드리스 Chrome에서 확인).
5. 시작 정보는 `sdk/schema/v1/start-info.schema.json` 모양이어야 합니다(실명·학번·이메일 필드가 없음).
