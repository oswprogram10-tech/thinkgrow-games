# GAME-V11 — eduworld-3d를 서버형 게임으로 옮긴다 (게임 코드)

공통 규칙: `docs/tasks/GAME-V7-V11-common.md`(먼저 읽는다). 이 카드는 eduworld-3d에만 해당하는 것을 적는다. 이미 옮긴 게임 `server-games/tg-donut/`(SSE)와 `server-games/tg-alley8/`(3D, 브라우저 시험에서 WebGL을 켜는 방법)를 본보기로 본다.

배경(읽기만, 앱 저장소 `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`)
- 계획 `docs/game-modules/server-games-separation-plan-2026-11-20.md` 2장(eduworld-3d 줄), 4장(자료 분리 전부), 5장 GAME-V11, 9장(나눔, 나중 카드).
- 측정 `docs/game-modules/reports/GAME-V0-measure.md` 5절(실시간 스트림의 바이트)과 스크립트 `docs/game-modules/reports/GAME-V0/load_probe.js`.
- 자료 묶음 도구 `scripts/eduworld_asset_pack.py`, 그 카드 `docs/game-modules/tasks/GAME-V12.md`.
- 앱 관문의 자료 중계 `cloud/server_game_assets.js`와 그 카드 `docs/game-modules/tasks/GAME-V5.md`.

## 작업 폴더와 브랜치
- 작업 폴더: `D:\ThinkGrow-Work\thinkgrow-games-GV11`
- 브랜치: `task/GAME-V11-opus` (`task/GSPLIT-games` 64aa95e에서 가름)
- 같은 시각에 pico(V9, `thinkgrow-games-GV9`)와 edu-runner-3d(V10, `thinkgrow-games-GV10`)가 옮겨지고 있다. V10은 `tools/dev-gateway/runner.js`를 고친다. 이 카드는 그 파일을 고치지 않는다.

## 원본 (읽기만)
- 코드: `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\experiments\eduworld-3d-prototype\` — `server.cjs`, `server/*.cjs`, `src/*.js`, `*.html`, `*.css`, `vendor/`, `tests/`, `tools/`, `integration/`. 이 작업 폴더에는 `assets/`가 없다.
- 자료 원본: `D:\ThinkGrow-Work\thinkgrow-school-apply\experiments\eduworld-3d-prototype\assets\`(GLB 6,070개, 목록 `asset-catalog.json`). 읽기만 한다. 넓게 훑지 않는다.
- 자료 묶음 빌드 결과(이미 만들어져 있다, 읽기만): `D:\ThinkGrow-Work\thinkgrow-school-apply-GV12\tests\tmp_game_v12\out\`(`blobs/`, `packs/eduworld-library/1/pack.json`, 약 280MB)와 `…\tests\tmp_game_v12\game\`(`asset-catalog.json` — `hash`·`bytes` 열이 붙은 전체 목록, `asset-pack.json` — `{id, version, files}`).
- `Open game.cmd`, `Start classroom.cmd`는 가져오지 않는다.

## 만들 파일
`server-games/tg-eduworld-3d/**`, `tests/server/eduworld.test.js`, `tests/server/eduworld.browser.test.js`, 로컬 시험 관문의 자료 묶음 지원(`tools/dev-gateway/` 안), 이 카드.

## 구현 결정

### 서버
- 진입 파일은 `server.js`(원본 `server.cjs`의 내용). 루프백이 아닌 주소에 묶이는 것을 거부하는 로직은 넣지 않는다(`0.0.0.0:$PORT`). `server/platform.cjs`의 HMAC 검증과 자체 계정·학급·학생 코드(`/api/register`, `/api/classes`, `/api/join`)를 걷어내고 `kit/context`를 쓴다. 원본에 관문 뒤에서 도는 모드(proxy)가 이미 있으니 그 길을 바탕으로 한다.
- 상태: 원본의 `store.export()`와 복원을 `kit/state`의 `persist`에 잇는다. 디스크의 `state.json`과 잠금 파일은 쓰지 않는다.
  - 학급 데이터(방을 다시 열어도 남음): 교사가 만든 수업과 맵, 게시 상태.
  - 한 판 데이터(다시 열면 비움): 실행 중인 수업의 진행, 학생 위치·역할·점수, 접속 상태.
  - 저장본은 12MB까지다. 원본의 상한 검사를 유지하고, 넘기 전에 교사에게 알리는 지금의 동작이 있으면 그대로 둔다.
- 사용자당 분당 요청 제한 등 원본의 보호 장치는 그대로 둔다. 키는 `actor_id`다.

### 자료 (계획 4장)
- 패키지에 GLB를 넣지 않는다. 내장 모델(목록에 없는 GLB 39개, 한옥 포함)도 자료 묶음에서 받는다.
- 패키지에 넣는 것: 전체 목록 `asset-catalog.json`(약 3.7MB, 서버가 맵을 검증할 때 쓴다)과 `asset-pack.json`. 위 빌드 결과의 `game/` 폴더에서 복사한다. `game.json`의 `asset_packs`는 `[{"id": "eduworld-library", "version": "1"}]`.
- 화면이 자료 주소를 만드는 곳(원본 `src/assets.js`의 6곳과 `src/spaces.js`)을 함수 하나로 모은다. 그 함수는 `ThinkgrowGame.assets.load({hash})`로 바이트를 받는다. `EduGLBLoader`에 주소 대신 버퍼를 받아 파싱하는 입구를 둔다. `register()`는 `assets/…` 경로 대신 해시를 받는다.
  - 목록에 있는 자료: 목록 행의 `hash`.
  - 목록에 없는 내장 모델: `asset-pack.json`의 `files`에서 경로로 해시를 찾는다.
- `ThinkgrowGame.assets`의 정확한 모양(앱 V5가 정한 것)
  - `packs`: `[{id, version}]`
  - `load({pack?, hash, kind?='glb'}) → Promise<ArrayBuffer>`. 실패하면 `Error('asset <코드>')`.
  - `manifest(pack?) → Promise<object>`(`pack.json`)
  - 같은 해시를 여러 번 부르면 부모가 한 번만 받고 요청마다 따로 버퍼를 준다. 게임 쪽에서도 같은 모델을 여러 번 놓을 때 파싱 결과를 다시 쓴다(원본이 하던 대로).
- 목록을 누가 받나
  - 서버: 패키지 안의 전체 목록으로 검증한다. 없는 `assetId`는 원본과 같은 오류(`ASSET_UNKNOWN`).
  - 교사 화면(편집기): `assets.manifest()`로 `pack.json`을 받고, 종류를 펼칠 때 그 종류의 조각만 `assets.load({hash: <조각 해시>, kind: 'json'})`으로 받는다. 전체 목록(3MB대)을 한 번에 받지 않는다.
  - 학생 화면: 목록을 받지 않는다. 서버가 수업 데이터를 줄 때 그 맵이 쓰는 자료의 행(`assetId`, `hash`, 크기·충돌 정보 등 화면이 쓰는 열)만 함께 넣어 준다.
- 수업을 저장할 때 `packVersion`을 적는다. 검증은 "그 id가 지금 목록에 있는가"만 엄격히 보고, 배치 겹침은 새로 저장할 때만 본다(계획 4-5절).
- 자료를 받지 못했을 때(네트워크 오류, 묶음 없음) 화면이 멈추지 않는다. 그 자료만 자리 표시(상자 등 원본의 대체 표시가 있으면 그것)로 두고 다시 받을 수 있게 한다.

### 실시간 스트림 (V0에서 찾은 문제)
- 원본은 바뀐 것이 없어도 100ms마다 전체 상태(기본 수업에서 약 10KB)를 연결마다 보낸다. 측정: 연결당 52~94KB/s, 수업 한 번에 4~7GB.
- 바꾼다: 앞에 보낸 것과 내용이 같으면 보내지 않고, 5초마다 살아 있다는 신호(작은 주석 줄)만 보낸다. 내용이 바뀌는 동안에도 너무 크면 바뀐 부분만 보내거나 주기를 늘린다. 목표는 **V0와 같은 장면에서 바이트가 1/5 이하**다. 화면에서 다른 학생의 움직임이 눈에 띄게 끊기면 안 된다(원본 화면이 중간 위치를 보간하는지 보고 정한다).
- 원본이 관문 뒤 모드에서 15초마다 스트림을 끊던 동작(`began>15000`)은 넣지 않는다. 권한 재확인은 관문이 한다.
- 교사 화면이 `/api/state`를 1.5초마다 부르는 폴링은 스트림이 붙어 있는 동안 하지 않는다.
- 앞뒤를 잰다: 앱 저장소의 `load_probe.js`가 한 방법(가짜 사용자 31명, 이동자 0·15·30명, 60초)을 이 게임에 맞춰 `tests/tmp_game_v11/`에서 돌리고(커밋하지 않음) 연결당 바이트/초와 동시 요청 수를 보고에 적는다.

### 화면
- 공통 규칙대로. 내려받기(`src/api.js`의 `download`: 수업·맵 JSON 내보내기)를 실제로 쓰는 곳이 있으면 `ui.downloads: true`를 신청하고, 포인터 잠금·전체 화면은 쓰는 것만 신청한다. 쓰는 곳과 신청한 것을 보고에 적는다.
- `home.html`(자체 입장), 계정·학급 관리 화면은 가져오지 않는다. 교사는 `teacher.html`, 학생은 `student.html`·`room.html`로 바로 간다. `map-lab.html`·`performance.html` 같은 개발용 화면은 넣지 않는다(쓰는 곳이 있으면 보고).
- `vendor/`의 라이브러리는 라이선스 고지와 함께 `public/vendor/`에 둔다.
- 초등 전용: 학년·교과 선택지에 중·고등 값이 있으면 뺀다.
- 수업 하나를 JSON으로 내보내고, 받은 JSON을 평소 저장과 같은 검사를 거쳐 그 학급의 수업으로 넣는 서버 함수를 따로 떼어 둔다(나중 카드 GAME-S4 "수업 나눔"이 쓴다). 새 API나 화면은 이 카드에서 만들지 않는다.

### 로컬 시험 관문의 자료 묶음 지원 (이 카드에서 허용하는 도구 수정)
- `tools/dev-gateway/`에 앱 V5와 같은 것을 넣는다: 실행 화면(부모)이 `tg-asset` 메시지를 받아 자료를 대신 받아 넘기고, 주입 스크립트가 `ThinkgrowGame.assets`를 준다. 메시지 형식·오류 코드·동시 6개·해시 확인·`event.source` 확인·nonce와 CSP(`script-src 'nonce-…'`, `connect-src <묶음 주소>`)를 앱의 `cloud/server_game_assets.js`와 같게 한다. 그 파일의 두 함수(`launchAssetBroker`, `gameAssetClient`)를 그대로 옮겨 와도 된다(같은 프로젝트의 코드다. 출처를 주석으로 적는다).
- 로컬의 "버킷": 관문이 자료 묶음 빌드 결과 폴더를 127.0.0.1의 별도 포트로 내준다(`Content-Encoding: gzip`, `Cache-Control: public, max-age=31536000, immutable`, CORS). 폴더는 관문 옵션(`--asset-pack eduworld-library=<폴더>` 같은 모양)으로 준다. 기본값은 없음이고, 묶음을 쓰는 게임인데 폴더가 없으면 관문이 알려 주는 오류를 낸다.
- 패키지 도구가 `game.json`의 `asset_packs`를 manifest에 넣는지 확인한다(V6이 넣게 해 두었다).
- `tools/dev-gateway/runner.js`와 그 밖의 `tools/**`·`server-kit/**`는 고치지 않는다(모자란 것은 보고).
- `server-games/README.md`의 "로컬 관문과 앱의 차이" 표를 맞춘다.

## 시험에 더할 것 (공통 시험 외)
- 교사가 자료 5개를 놓은 맵을 저장한다 → 학생이 입장한다 → 로컬 버킷에 온 조각 요청이 그 5개(와 수업이 쓰는 내장 모델)뿐이다. 학생 화면은 `pack.json`도 목록 조각도 받지 않는다.
- 교사 화면이 종류 하나를 펼치면 그 종류의 목록 조각 하나만 받는다.
- 없는 `assetId`가 든 맵은 `ASSET_UNKNOWN`으로 거부된다. 다른 학급의 수업 id로는 읽거나 쓸 수 없다.
- 실행 화면을 다시 연 두 번째 방문에서 같은 자료 요청이 로컬 버킷에 오지 않는다.
- 스트림: 아무도 움직이지 않는 10초 동안 연결 하나가 받는 바이트가 살아 있다는 신호 수준이다. 한 학생이 움직이면 다른 학생 화면에 반영된다. 교사 화면이 스트림이 붙어 있는 동안 `/api/state`를 주기적으로 부르지 않는다.
- 수업을 만든다 → 방을 다시 연다 → 수업은 남고 진행은 비워진다. 서버를 죽였다 살린다 → 수업과 진행이 복원된다.
- 수업 내보내기 → 다른 학급에 넣기 → 같은 수업(검사를 통과한 독립 사본).
- 3D 화면이 실제로 그려지고(모델이 실제로 로드됨: 장면 안의 메시 수나 캔버스 색으로 확인) 콘솔 오류가 없다.
- 패키지: 통과, 두 번 만들면 같은 zip, 앱 접수 검사 통과(`THINKGROW_APP_REPO`), zip에 `.glb`가 없고 크기 한도(16MB) 안이다.
- 로컬 관문의 자료 지원: 해시 형식이 아님·승인되지 않은 묶음·내용이 해시와 다름이 각각 실패한다. 묶음을 쓰지 않는 게임(`_example`, donut, alley8)의 실행 화면이 전과 같다.

## 옮기다가 찾으면 보고할 것
- 규칙대로 하면 진행할 수 없는 버그. 고치지 말고 근거 줄과 함께 보고한다.
- 원본의 계정·학급 관리에 있던 것 중 버리기 애매한 것(예: 교사가 정한 모둠·역할 배정이 학급 데이터인지 한 판 데이터인지).

## 사용자 할 일
- 없음. 실제 버킷을 만들고 자료를 올리는 일은 앱 저장소의 `docs/game-modules/runbooks/eduworld-asset-pack.md`에 있다(전환 전).
