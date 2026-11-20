# GAME-S3 — 에듀런 맵 나눔 (화면, 게임 서버, 로컬 시험 관문)

공통 규칙: `docs/tasks/GAME-V7-V11-common.md`. 앞 카드: `docs/tasks/GAME-V10.md`(에듀런 이전).

배경(읽기만, 앱 저장소 `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`)
- 계획 `docs/game-modules/server-games-separation-plan-2026-11-20.md` 9장(게임 자료 나눔).
- 앱 쪽 카드와 코드: `docs/game-modules/tasks/GAME-S1.md`·`cloud/game_content_shares.py`(저장과 규칙, 응답 모양, 오류 코드), `docs/game-modules/tasks/GAME-S2.md`·`cloud/server_game_library.js`(게임에 주는 `ThinkgrowGame.library`와 관문 경로 `/__thinkgrow_library`)·`cloud/server_game_service.py`의 `library_gateway`(세션으로 교사·게임을 고정하는 방식).

## 작업 폴더와 브랜치
- 작업 폴더: `D:\ThinkGrow-Work\thinkgrow-games-GV10`(V10을 한 폴더. 두 곳의 `node_modules`가 이미 설치되어 있다)
- 브랜치: `task/GAME-S3-sonnet` (`task/GSPLIT-games` ac02823에서 가름. 5종이 모두 들어 있다)

## npm
- **새로 설치하지 않는다.** `server-games/tg-edu-runner-3d/node_modules`와 `sources/edu-runner-3d/node_modules`는 V10에서 설치한 그대로 쓴다. 교사 화면은 `sources/edu-runner-3d/`에서 `npm run build`로 다시 만든다.
- 의존 모듈을 더하거나 버전을 바꾸지 않는다. `package.json`·`package-lock.json`의 의존 부분을 고치지 않는다. `npm install`, `npm ci`, `npx <새 패키지>`를 돌리지 않는다.
- `node_modules`가 없거나 깨져서 빌드가 안 되면 고치려 하지 말고 멈춰서 보고한다.

## 목표
교사가 에듀런에서 만든 맵(문제 세트)을 다른 교사와 나눈다. 규칙은 앱의 "게임 자료 나눔"이 정한다(올릴 때 권리·개인정보 두 가지 동의, 올린 것은 고칠 수 없음, 철회, 신고, 가져가면 독립 사본). 게임은 `ThinkgrowGame.library`만 부른다.

## 만들 것과 고칠 것
- 게임: `server-games/tg-edu-runner-3d/game.json`(`permissions.content_sharing: ["question_set"]`), `server.js`(맵 내보내기·가져오기 API), 교사 화면 소스 `sources/edu-runner-3d/client/src/**`와 그 빌드 결과 `server-games/tg-edu-runner-3d/public/teacher/**`
- 도구(이 카드에서 허용): `tools/lib/server-build.js`·`tools/server-manifest.schema.json`·`tools/lib/server-rules.js`(`permissions.content_sharing`을 받아 manifest에 넣기), `tools/dev-gateway/**`(나눔 흉내. `runner.js`는 고치지 않는다), `server-games/README.md`
- 시험: `tests/server/edu-runner.test.js`, `tests/server/edu-runner.browser.test.js`, 관문 나눔 시험 `tests/server/gateway-library.test.js`, 패키지 도구 시험

## 구현 결정

### 1. 패키지 도구
- `game.json`의 `permissions.content_sharing`: 배열, 항목은 `[a-z][a-z0-9_]{1,30}`, 4개까지, 중복 없음(앱의 `cloud/server_game_package.py`가 받는 것과 같게). 없거나 빈 배열이면 manifest에 이 키를 넣지 않는다(다른 게임의 zip이 바뀌지 않아야 한다. 기존 게임 4종과 `_example`의 zip 해시가 전과 같은지 시험으로 확인한다).
- 앱 접수 검사(`tests/server/app-inspect.test.js`가 하는 방식, `THINKGROW_APP_REPO`)에서 이 항목이 든 manifest가 통과하는지 본다.

### 2. 로컬 시험 관문의 나눔 흉내
- 앱과 같은 것: 게임 쪽 경로 `/__thinkgrow_library`(POST만, 본문 `{op, args}`, 1.5MB까지)를 관문이 직접 답하고 게임 서버로 보내지 않는다. 교사 세션이고 그 게임의 `content_sharing`이 비어 있지 않을 때만 처리하고, 아니면 다른 없는 경로와 같은 404. 주입 스크립트에 `ThinkgrowGame.library`(앱의 `cloud/server_game_library.js`의 게임 쪽 함수를 그대로 옮긴다. 출처를 주석으로 적고, 앱 저장소가 옆에 있으면 두 복사본이 같은지 시험이 본다. V11이 자료 중계에 한 방식과 같다). 학생 세션에는 없다.
- 흉내 내는 저장소: 관문 프로세스 안의 메모리(`tools/dev-gateway/.data/library.json`에 남겨도 된다). 지키는 규칙은 앱 S1의 것 중 화면이 겪는 것: 두 가지 동의가 없으면 `SHARE_REVIEW_REQUIRED`, 본문이 객체가 아니거나 1MB 초과면 거부, 같은 교사의 같은 내용은 같은 문서, 철회는 올린 사람만, 철회·숨김은 목록·상세에서 사라짐, 응답에 내부 값 없음, 목록은 최근 순 30개와 커서, `get(…, {purpose:'import'})`는 `import_count`를 올린다(올린 사람 본인은 세지 않음), 신고는 자기 것 불가. 응답 모양과 오류 코드는 앱 S1·S2의 것을 그대로 쓴다(`cloud/game_content_shares.py`의 `public_row`, S2 보고의 오류 목록).
- 교사가 둘 이상 있어야 나눔을 시험할 수 있다. 관문의 가짜 신원을 **학급마다 다른 교사**로 한다(예: 학급 c1의 교사 t1, c2의 교사 t2. 지금은 교사가 하나다). 기존 게임들의 시험이 교사 id에 기대는 곳이 있으면 그 시험이 그대로 통과하게 맞춘다.
- 관문 화면(입장 링크 목록)에 "나눔 저장소 비우기"와 운영자 흉내("이 자료 숨기기") 버튼을 둔다(시험이 숨김을 확인할 수 있게).
- `server-games/README.md`의 계약 설명과 "로컬 관문과 앱의 차이" 표에 나눔을 더한다.

### 3. 게임 서버 (`server.js`)
- `GET /api/maps/:id/export` (교사만): V10의 `exportMap`으로 맵 하나를 나눔용 JSON으로 준다. 들어가는 것: 제목, 설명, 학년군, 교과, 태그, 라이선스, 규칙, 문항(지문·정답·해설). 넣지 않는 것: 맵 id, 작성자 id·이름, `playCount`·`forkCount`, 학급 id, `isPublic`, 시각. 형식 표시 `{"format": "tg-edu-runner-map/v1", …}`.
- `POST /api/maps/import` (교사만) 본문 `{data, source?}`: V10의 `importMap`으로 평소 저장과 같은 검사를 거쳐 그 학급의 맵으로 넣는다. 형식 표시가 다르면 거부. 문항 60개·본문 256KB·학급당 맵 100개 한도는 그대로 적용. 작성자는 지금 교사, `forkedFromId`는 비우고 `sharedFrom`에 `source.id`(나눔 자료 id, 형식 검사)와 `source.author_name`(40자)을 적어 둔다(화면에 "○○ 선생님의 나눔에서 가져옴"으로 보인다). 가져온 맵은 독립 사본이다.
- 다른 교사가 만든 본문이다. 서버는 모든 문자열을 길이 제한하고 모르는 칸은 버린다(`cleanMap`이 이미 한다. 빠진 칸이 없는지 확인한다). 화면은 이 값을 HTML로 넣지 않는다(React가 기본으로 이스케이프한다. `dangerouslySetInnerHTML`을 쓰지 않는다. 학생 화면 `game.js`가 문항을 `innerHTML`로 넣는 곳이 있으면 이스케이프하는지 확인하고, 안 하면 고친다).

### 4. 교사 화면 (React, 다시 빌드)
- `ThinkgrowGame.library`가 있고 `kinds`에 `question_set`이 있을 때만 "나눔" 탭이 보인다. 없으면 V10 때와 같은 화면이다.
- **나눔 탭**(V10에서 숨긴 `Hub` 컴포넌트를 되살려 쓴다)
  - 목록: 검색어, 학년군, 교과로 거른다. 항목에는 제목, 설명, 학년군, 교과, 태그, 올린 사람 이름, 문항 수(본문을 받기 전에는 알 수 없으므로 올릴 때 `description`과 별도로 `tags`나 제목에 넣지 말고, 목록에는 크기 대신 "문항 N개"를 보여 주려면 올릴 때 `data`와 함께 공개 정보에 넣을 방법이 없다. 그러니 목록에는 문항 수를 보여 주지 않고, 상세를 열었을 때 보여 준다), 가져간 횟수. "더 보기"로 다음 30개.
  - 상세: `library.get(id)`로 받아 문항을 읽기 전용으로 미리 보여 준다. "가져오기"를 누르면 `library.get(id, {purpose: 'import'})` → `POST /api/maps/import` → "내 맵" 탭에 나타난다. 이미 가져온 자료(같은 `sharedFrom.id`가 학급에 있음)는 "이미 가져옴"으로 보이고 다시 가져올 수도 있다(사본이 하나 더 생긴다고 알린다).
  - 신고: 이유를 고르거나 적는 화면 안 창 → `library.report`. 자기 것은 신고 버튼이 없다.
- **내 맵에서 올리기**(V10에서 숨긴 `PublishModal`을 되살려 쓴다)
  - 맵 카드와 편집 화면에 "나눔에 올리기". 창에는 올라갈 공개 정보(제목, 설명, 학년군, 교과, 태그)와 두 가지 확인 칸이 있다: "내가 만들었거나 나눌 권리가 있는 자료입니다"(원본의 저작권 서약 문구를 쓴다), "학생 이름·사진 등 개인정보가 들어 있지 않습니다". 둘 다 체크해야 올리기 버튼이 눌린다.
  - 올리면 `GET /api/maps/:id/export` → `library.publish({kind: 'question_set', …, data})`. "올린 것은 고칠 수 없습니다. 고치려면 철회하고 다시 올리세요."를 창에 적는다.
  - 학년군·교과는 앱이 받는 값만 보낸다(`초등 1~2학년`·`초등 3~4학년`·`초등 5~6학년`, 교과는 앱의 초등 목록). 게임의 `전학년`·`기타`처럼 앱 목록에 없는 값은 빈 값으로 보낸다.
- **내 나눔**: `library.mine()` 목록. 상태(나눔 중, 철회함, 운영자가 숨김), 가져간 횟수, "철회" 버튼(화면 안 확인 창).
- 오류는 `error.code`로 가른다: `SHARE_REVIEW_REQUIRED`, `GAME_CONTENT_TOO_LARGE`, `GAME_CONTENT_SHARE_LIMIT`·`GAME_CONTENT_DAILY_*`(한도), `GAME_NOT_INSTALLED`(이 게임을 설치한 교사만 — 공동 담당 교사에게 나올 수 있다), `GAME_CONTENT_RATE_LIMITED`, `network`·`timeout`. 그 밖은 서버가 준 `message`를 그대로 보여 준다.
- 공유 코드(`shareSlug`) 입력·복사, 다른 교사의 "공개 맵" 서버 목록(`/api/maps`의 공개 조회)은 되살리지 않는다. V10이 남겨 둔 서버의 `isPublic` 처리는 쓰이지 않으므로 맵 저장 때 항상 거짓으로 둔다.
- 문구에 중·고등 표현을 넣지 않는다.

## 시험
- 패키지 도구: `content_sharing`이 manifest에 들어간다. 형식이 틀리면 거부. 없는 게임의 zip 해시가 전과 같다. 앱 접수 검사 통과.
- 관문 나눔(`gateway-library.test.js`): 학생 세션 404, 권한 없는 게임 404, 여섯 동작, 두 가지 동의 없으면 거부, 철회·숨김 뒤 사라짐, 다른 게임의 자료가 섞이지 않음, 게임 서버로 요청이 가지 않음, `/__thinkgrow/…` 차단은 그대로.
- 게임 서버: 학생은 내보내기·가져오기 불가. 내보낸 JSON에 id·작성자·학급 값이 없다. 가져오기는 형식 표시·한도·길이를 검사하고 모르는 칸을 버린다. 가져온 맵은 원본과 독립이다(한쪽을 고쳐도 다른 쪽이 그대로).
- 브라우저(로컬 시험 관문, 교사 둘): 교사 A가 맵을 만들어 올린다(두 확인 칸을 체크하기 전에는 버튼이 잠겨 있다) → 다른 학급의 교사 B가 나눔 탭에서 찾아 미리 보고 가져온다 → B의 내 맵에 나타나고 그 맵으로 수업을 열어 학생이 달릴 수 있다 → A가 철회하면 B의 나눔 목록에서 사라지지만 B가 가져온 맵은 남는다 → B가 다른 자료를 신고한다 → 운영자 흉내로 숨기면 목록에서 사라지고 A의 내 나눔에 "숨김"으로 보인다. `<script>`·`<img onerror>`가 든 제목·문항을 올려도 B의 화면(교사 미리보기와 학생 게임)에서 실행되지 않는다. 학생 화면에는 나눔이 없다.
- 기존 시험: V10의 에듀런 시험, 다른 게임 4종과 관문 시험이 그대로 통과한다. 끝나기 전에 `node --test --test-concurrency=1`로 전체를 한 번 돌린다(이 PC는 병렬로 돌리면 부하로 흔들린다. 뒤에서 돌린다).
- 환경: `NODE_PATH=D:\ThinkGrow-Work\thinkgrow-games\node_modules`, `TEST_BROWSER_EXECUTABLE=C:\Users\oswtv\AppData\Local\ms-playwright\chromium-1248\chrome-win64\chrome.exe`, `THINKGROW_APP_REPO=D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`.

## 건드리지 말 것
- 앱 저장소 전체(읽기만). 다른 게임 폴더(`tg-donut`, `tg-alley8`, `tg-pico`, `tg-eduworld-3d`, `_example`)의 게임 코드. `server-kit/**`. `tools/dev-gateway/runner.js`. 브라우저형 도구.
- 에듀런의 게임 규칙과 학생 게임 화면(위 3의 이스케이프 확인만).

## 하지 않을 것
- 새 설치(위 npm 절). 외부 네트워크 호출(127.0.0.1만). 푸시, 병합, 브랜치 전환. 다른 세션의 프로세스 종료.

## 사용자 할 일
- 없음.
