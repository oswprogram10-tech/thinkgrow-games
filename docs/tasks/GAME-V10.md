# GAME-V10 — edu-runner-3d를 서버형 게임으로 옮긴다

공통 규칙: `docs/tasks/GAME-V7-V11-common.md`(먼저 읽는다). 이 카드는 edu-runner-3d에만 해당하는 것을 적는다. 이미 옮긴 게임 `server-games/tg-alley8/`(WebSocket, 포인터 잠금, 3D)와 `server-games/tg-donut/`를 본보기로 본다.

## 작업 폴더와 브랜치
- 작업 폴더: `D:\ThinkGrow-Work\thinkgrow-games-GV10`
- 브랜치: `task/GAME-V10-sonnet` (`task/GSPLIT-games` 64aa95e에서 가름)
- 같은 시각에 pico(V9)가 `thinkgrow-games-GV9`에서 옮겨지고 있다. V9는 `server-kit/**`·`tools/**`를 고치지 않는다.

## 원본 (읽기만)
`D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\교사용_프로그램\edu-runner-3d\`
- `server.js`(604줄: express, Socket.IO, Prisma, 자체 로그인, QR)
- `public/play.html`, `public/js/game.js`(학생 게임, 빌드 없이 도는 ES 모듈), `public/js/game-rules.js`(서버와 화면이 같이 쓰는 규칙)
- `client/`(교사 화면과 입장 화면의 React + TypeScript 소스), `vite.config.ts`, `tsconfig.json`, `frontend_build/`(그 빌드 결과)
- `prisma/schema.prisma`, `package.json`, `package-lock.json`, `test/`
- `node_modules/`, `게임 실행.bat`은 읽지도 가져오지도 않는다.

## 만들 파일
```
server-games/tg-edu-runner-3d/
  server.js, game.json, package.json, package-lock.json
  public/play.html, public/js/game.js, public/js/game-rules.js
  public/vendor/three/            three의 빌드 파일 중 게임이 쓰는 것만 + LICENSE
  public/teacher/                 교사 화면의 빌드 결과 (커밋한다)
sources/edu-runner-3d/            교사 화면 소스 (client/, vite.config.ts, tsconfig.json, package.json, package-lock.json)
tests/server/edu-runner.test.js, tests/server/edu-runner.browser.test.js
```

## npm (사용자가 2026-11-20에 이 카드에 한해 허용함)
허용된 것은 아래뿐이다. 모두 `--ignore-scripts`를 붙인다. 이 두 폴더 밖에서는 npm을 돌리지 않는다. junction·symlink를 만들지 않는다.

| 폴더 | 명령 | 쓰임 |
|---|---|---|
| `server-games/tg-edu-runner-3d/` | `npm install --package-lock-only --ignore-scripts` | 잠금 파일 만들기 |
| 같은 폴더 | `npm ci --ignore-scripts` | 로컬 시험에서 게임 서버 띄우기 |
| `sources/edu-runner-3d/` | `npm install --package-lock-only --ignore-scripts` | 잠금 파일 만들기 |
| 같은 폴더 | `npm ci --ignore-scripts` | 교사 화면 빌드 |

- `node_modules/`는 커밋하지 않는다. `.gitignore`에 `sources/*/node_modules`는 이미 있고 `server-games/*/node_modules/`를 더한다.
- 설치 스크립트를 돌리지 않아서 빌드나 실행이 안 되면(네이티브 모듈 등) 스크립트를 켜지 말고 멈춰서 보고한다.
- 잠금 파일의 `resolved`는 모두 `https://registry.npmjs.org/`여야 한다(패키지 도구가 검사한다).
- 버전은 원본 `package.json`의 범위를 그대로 쓴다. 새 의존 모듈을 더하지 않는다.

## 구현 결정

### 서버 (`server.js`)
- **의존 모듈은 `socket.io` 하나만 남긴다.** `express`는 뺀다(경로가 몇 개뿐이라 `node:http`와 kit으로 쓴다). `@prisma/client`·`prisma`·`node:sqlite`·`qrcode`·자체 로그인(`/api/auth/*`)·`Session`·`GameSession` 테이블·`/api/results`·`/api/qr.svg`를 없앤다. `three`·`react` 등 화면용 모듈은 게임 서버의 의존 모듈이 아니다. 시험에 `socket.io-client`가 필요하면 `devDependencies`에 둔다(실서버 빌드는 `--omit=dev`다).
- **신원**: 모든 HTTP 요청과 Socket.IO 연결(폴링 요청과 WebSocket 승격 둘 다)에서 `kit/context`로 사람을 읽는다. Socket.IO에는 `allowRequest`나 미들웨어로 건다. context가 없으면 연결을 받지 않는다. 클라이언트가 보낸 별명·방 코드·재접속 토큰은 믿지 않는다.
- **방**: 방 코드가 없다. 학급 하나에 방 하나다(`kit/rooms`). Socket.IO의 room 이름에는 `class_id`를 쓴다. 교사는 `ctx.role`로 가른다.
- **데이터**
  - 학급 데이터(방을 다시 열어도 남음): 맵·문제 세트(원본의 `SharedMap`). 빈 상태면 샘플 2개를 넣는 동작은 그대로 둔다.
  - 한 판 데이터(다시 열면 비움): 참가 학생, 진행·점수, 수업 상태.
  - 상태 보관은 `kit/state`의 `persist`. 파일이나 DB에 쓰지 않는다.
- **맵 API**: `/api/maps` 5개와 `/api/maps/:id/fork`, `/api/meta`의 응답 모양은 그대로 둬서 화면 변경을 줄인다. 다만 맵은 학급 안에서만 보인다(다른 교사·다른 학급과 공유되지 않는다). 작성자는 context의 교사다. 받은 맵은 크기와 개수를 서버에서 검사한다(맵 하나의 상한, 학급당 맵 수 상한. 값은 원본 데이터 크기를 보고 넉넉히 정해 보고).
- **초등 전용**: `/api/meta`의 학년·교과 목록에서 중·고등 값을 뺀다(초1~초6, 초등 교과만).
- Socket.IO 서버 옵션: 쿠키를 쓰지 않는다. `path`는 기본값(`/socket.io`) 그대로 두고 화면이 관문 접두사를 붙인 경로로 붙는다.

### 학생 화면 (`play.html`, `js/game.js`) — 빌드 없음
- 입장 화면(별명·방 코드 입력)이 없다. 열면 바로 그 학급의 방이다. 주소의 `room`·`nick` 값과 `sessionStorage`의 재접속 토큰(`skey()`)을 없앤다. 서버가 `actor_id`로 같은 학생임을 알고 진행을 다시 보낸다.
- "처음으로 돌아가기"·"교사 페이지" 링크는 뺀다(돌아갈 입장 화면이 없다). "다시 달리기"는 남긴다.
- Socket.IO 클라이언트 스크립트와 연결 경로는 상대경로로 준다(`TgClient.url('socket.io')` 방식). 관문의 주입 스크립트가 주소를 고쳐 주는 데 기대지 않는다.
- 전송 방식은 `transports: ['websocket', 'polling']`(먼저 WebSocket, 안 되면 폴링). 접속할 때마다 폴링 요청 3~4건이 먼저 가는 것을 줄인다.
- 끊기면 Socket.IO가 스스로 다시 붙고, 붙을 때마다 입장 메시지를 다시 보낸다.
- `three`는 `import … from '../vendor/three/three.module.js'` 같은 상대경로를 유지한다. 파일은 `sources/edu-runner-3d/node_modules/three/build/`에서 게임이 실제로 읽는 것만 `public/vendor/three/`로 복사하고 라이선스 고지를 같이 둔다. 어느 파일을 복사했는지 보고한다(모듈 파일이 다른 파일을 또 읽는지 확인한다).
- 포인터 잠금·전체 화면을 쓰는지 확인하고 쓰는 것만 `ui`에 신청한다.

### 교사 화면 (`sources/edu-runner-3d/` → `public/teacher/`)
- 원본 `client/`를 `sources/edu-runner-3d/`로 옮겨 고치고 `npm run build`로 `server-games/tg-edu-runner-3d/public/teacher/`에 빌드 결과를 낸다. 빌드 결과는 커밋한다. 빌드하는 법을 `sources/edu-runner-3d/README.md`에 적는다. 기존 `tools/build-source.js`(브라우저형 게임용)는 쓰지도 고치지도 않는다.
- 없앨 것: 로그인·가입 화면(`Auth.tsx`), 입장 화면(`join/`), 방 코드·접속 주소 표시와 복사(`navigator.clipboard`), `localStorage`.
- 바꿀 것
  - `confirm` → 화면 안 확인 창.
  - "새 창으로 맵 미리 보기"(`window.open`)는 샌드박스에서 막힌다. 같은 화면에서 `play.html?map=…`으로 가고 돌아오는 길을 두는 방식으로 바꾼다.
  - 맵 "공유 코드 복사"는 뺀다(맵이 학급 안에만 있다). 맵 복제(fork)는 남긴다.
  - 주소는 모두 상대경로, Socket.IO는 위와 같은 방식.
- 남길 것: 문제 세트 편집기, 맵 목록, 수업 관제, CSV 내려받기(양식 템플릿, 수업 성적표), 전체 화면 버튼.
- `game.json`의 `ui`: `downloads: true`(CSV), `fullscreen: true`(전체 화면 버튼). `modals`는 신청하지 않는다. 학생 화면이 포인터 잠금을 쓰면 `pointer_lock: true`.
- 화면 문구에서 중·고등 선택지를 뺀다.

### 로컬 시험 관문이 의존 모듈을 찾게 하기 (이 카드에서만 허용하는 도구 수정)
- 로컬 시험 관문은 패키지를 임시 폴더에 풀어 `node server.js`를 띄운다. 거기에는 `node_modules`가 없어서 `require('socket.io')`가 실패한다(실서버는 이미지 빌드 때 `npm ci`를 한다).
- `tools/dev-gateway/runner.js`를 고친다: 게임 폴더(`server-games/<id>/`)에 `node_modules`가 있으면 자식 프로세스에 `NODE_PATH=<그 폴더>`를 준다. 없으면 지금과 같다. 계약의 환경 변수 세 개 외에 이것이 더해지는 것은 로컬 전용이라고 `server-games/README.md`의 "로컬 관문과 앱의 차이" 표에 적는다. 의존 모듈이 있는데 `node_modules`가 없으면 관문이 무엇을 하라고 알려 주는 오류를 낸다.
- 이 밖의 `tools/**`·`server-kit/**`는 고치지 않는다(모자란 것은 보고).
- 패키지 도구가 `node_modules/`를 zip에 넣지 않는지 확인한다(`tools/lib/server-build.js`의 `SKIP_NAMES`).

## 시험에 더할 것 (공통 시험 외)
- context 없는 Socket.IO 연결(폴링, WebSocket)이 거부된다. 학생이 교사 전용 이벤트(수업 시작·종료, 맵 저장·삭제)를 못 한다.
- 문제 세트를 만든다 → 방을 다시 연다 → 남아 있다. 서버를 죽였다 살린다 → 남아 있다. 빈 학급에는 샘플 2개가 있다.
- 두 학급의 맵과 진행이 섞이지 않는다.
- Socket.IO가 샌드박스 iframe(로컬 시험 관문)에서 WebSocket으로 붙는다. WebSocket을 막은 조건에서는 폴링으로 붙는다.
- 학생이 끊겼다 붙으면 진행이 이어진다(`sessionStorage` 없이).
- 교사 화면: 로그인 없이 바로 열린다, 맵을 만들고 수업을 시작한다, 학생 3명이 달린다, 결과가 보인다, CSV 내려받기가 파일을 만든다(관문 iframe에 `allow-downloads`), 전체 화면 버튼이 오류를 내지 않는다.
- 3D 화면이 실제로 그려진다(alley8 브라우저 시험이 한 방법: `--use-angle=swiftshader`, 캔버스 색 수).
- 패키지: 통과, 두 번 만들면 같은 zip, 앱 접수 검사 통과(`THINKGROW_APP_REPO`), zip에 `node_modules`가 없다.
- `/api/meta`에 중·고등 값이 없다.
- 고친 `runner.js`: `node_modules`가 없는 게임(`_example`, donut, alley8)의 기존 관문 시험이 그대로 통과한다.

## 옮기다가 찾으면 보고할 것
- 규칙대로 하면 진행할 수 없는 버그(alley8의 유턴 골목 같은 것). 고치지 말고 근거 줄과 함께 보고한다.
- 원본이 Prisma에 두던 것 중 이 카드의 "학급 데이터 / 한 판 데이터" 어디에도 넣기 애매한 것.

## 사용자 할 일
- 없음(마켓 제출은 V13).
