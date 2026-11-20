# GAME-S4 — 에듀월드 수업 나눔

공통 규칙: `docs/tasks/GAME-V7-V11-common.md`. 앞 카드: `docs/tasks/GAME-V11.md`(에듀월드 이전), `docs/tasks/GAME-S3.md`(에듀런 맵 나눔 — 이 카드의 본보기. 패키지 도구와 로컬 시험 관문의 나눔 흉내는 거기서 만들어졌다).

배경(읽기만, 앱 저장소 `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`)
- 계획 `docs/game-modules/server-games-separation-plan-2026-11-20.md` 9장(게임 자료 나눔), 4-5절(자료 묶음 버전과 수업).
- 앱 쪽: `docs/game-modules/tasks/GAME-S1.md`·`cloud/game_content_shares.py`(규칙, 응답 모양, 오류 코드), `GAME-S2.md`·`cloud/server_game_library.js`(게임에 주는 `ThinkgrowGame.library`).

## 작업 폴더와 브랜치
- 작업 폴더: `D:\ThinkGrow-Work\thinkgrow-games-GV11`
- 브랜치: `task/GAME-S4-opus` (`task/GSPLIT-games` d0ed4c4에서 가름. 5종과 에듀런 나눔이 들어 있다)

## 목표
교사가 에듀월드에서 만든 수업(맵과 과제)을 다른 교사와 나눈다. 원본에는 없던 기능이다. 규칙은 앱의 "게임 자료 나눔"이 정한다(올릴 때 권리·개인정보 두 가지 동의, 올린 것은 고칠 수 없음, 철회, 신고, 가져가면 독립 사본). 게임은 `ThinkgrowGame.library`만 부른다. 자료 종류 이름은 `lesson`이다.

## 고칠 것
- `server-games/tg-eduworld-3d/game.json`(`permissions.content_sharing: ["lesson"]`), `server.js`와 `server/*.cjs`(수업 내보내기·가져오기 API), 교사 화면 `public/teacher.html`·`public/src/teacher.js`와 필요한 화면 파일, `public/classroom.css`
- 시험: `tests/server/eduworld.test.js`, 새 `tests/server/eduworld-share.browser.test.js`
- 문서: `server-games/README.md`에 한두 줄
- `tools/**`·`server-kit/**`는 고치지 않는다. 패키지 도구와 로컬 시험 관문은 S3에서 이미 나눔을 안다(`permissions.content_sharing`이 있는 게임이면 관문이 `/__thinkgrow_library`와 `ThinkgrowGame.library`를 준다. 교사는 학급마다 다른 사람이다. 입장 링크 목록에 "이 자료 숨기기"·"나눔 저장소 비우기" 버튼이 있다). 모자란 것이 있으면 고치지 말고 보고한다.
- 이 게임은 원본처럼 의존 모듈과 빌드 단계가 없다. npm을 돌리지 않는다.

## 구현 결정

### 1. 내보내기와 가져오기 (게임 서버)
V11이 서버에 "수업 하나를 JSON으로 내보내는 함수"와 "받은 JSON을 평소 저장과 같은 검사를 거쳐 그 학급의 수업으로 넣는 함수"를 떼어 두었다(V11 보고: 수업 내보내기 → 다른 학급에 넣기 시험이 있다). 그것에 HTTP를 잇는다.

- `GET /api/lessons/<id>/export` (교사만): 나눔용 JSON. `{"format": "tg-eduworld-lesson/v1", "packVersion": "<자료 묶음 버전>", …수업 내용…}`.
  - 들어가는 것: 제목, 교과, 학년, 설명, 과제·문항, 맵(지형과 놓인 자료의 `assetId`·위치·회전·크기), 수업 설정.
  - 넣지 않는 것: 수업 id, 판본 번호·게시 상태, 작성 교사·학급·학생을 가리키는 값, 실행 기록·점수·명단, 시각. 내보낼 수 있는 것은 그 학급의 수업뿐이다.
  - 어느 판본을 내보내나: 지금 저장된 초안(교사가 편집기에서 보는 것). 게시 판본만 있고 초안이 없으면 게시 판본.
- `POST /api/lessons/import` (교사만) 본문 `{data, source?: {id, author_name}}`:
  - `data.format`이 다르면 400. `source.id`는 64자리 소문자 16진수가 아니면 400.
  - 평소 저장과 같은 검사를 서버에서 한다(V11의 `/api/lessons/check`가 쓰는 검사: 전체 자료 목록으로 `assetId` 확인, 크기·개수 한도, 배치 겹침). 없는 `assetId`가 있으면 원본과 같은 오류(`ASSET_UNKNOWN`)로 거부하고 어떤 id인지 알려 준다.
  - **자료 묶음 버전**: `data.packVersion`이 이 게임 서버의 묶음 버전과 다르면, `assetId`가 모두 지금 목록에 있을 때는 받아들이고(계획 4-5절: 새 버전은 옛 id를 모두 포함한다) 수업의 `packVersion`을 지금 버전으로 적는다. 없는 id가 있을 때의 오류 메시지에 "이 수업은 더 새로운 자료 묶음으로 만들어졌습니다"를 덧붙인다(가져오는 쪽이 옛 게임 버전일 때).
  - 가져온 수업은 **초안**으로 들어간다(게시되지 않은 상태. 교사가 열어 보고 게시한다). 작성자는 지금 교사, id는 새로 만든다. `sharedFrom: {id, authorName(40자)}`를 적어 둔다(화면에 "○○ 선생님의 나눔에서 가져옴").
  - 본문 한도: 수업 하나의 상한을 서버에서 정한다(기존 저장 한도를 따른다. 앱의 나눔 본문 상한은 1MB다. 수업 하나가 1MB를 넘을 수 있으면 올리기 전에 화면에서 알려 준다).
  - 모든 문자열은 길이 제한하고 모르는 칸은 버린다(기존 정리 함수가 한다. 빠진 칸이 없는지 확인한다). 외부에서 온 id·작성자·게시 상태·`sharedFrom`은 무시하거나 덮어쓴다.
- 학급당 수업 수 한도가 원본에 있으면 그대로 적용한다. 없으면 100개로 둔다(넘으면 409).

### 2. 다른 교사가 쓴 글이 화면에서 실행되지 않게
- 가져온 수업의 글(제목, 설명, 과제·문항 지문, 보기, 해설, 표지판·안내문 글)은 다른 교사가 썼다. **교사 화면과 학생 화면 모두**에서 이 값들이 `innerHTML`·속성·주소에 이스케이프 없이 들어가는 곳이 없는지 수업 글이 그려지는 길을 전부 따라가 확인한다(`public/src/` 전체. `innerHTML`을 쓰는 곳은 `entry-controls.js`, `entry-editor.js`, `map-editor.js`에 있다. 그 밖에 `insertAdjacentHTML`, `outerHTML`, 템플릿 문자열로 만든 HTML도 찾는다). 3D 화면에 글을 그리는 곳(캔버스 텍스처)은 HTML이 아니므로 괜찮지만 길이 제한은 확인한다.
- 이스케이프가 빠진 곳을 찾으면 고친다. 이것은 원본에도 있던 문제일 수 있다(같은 학급의 교사만 쓰던 값이라 드러나지 않았다). 고친 곳을 보고에 적는다.
- 나눔 화면(목록, 상세, 올리기, 내 나눔)의 값은 모두 `textContent`로 넣는다.

### 3. 교사 화면
- `ThinkgrowGame.library`가 있고 `kinds`에 `lesson`이 있을 때만 나눔이 보인다. 없으면 V11 때와 같은 화면이다.
- **나눔 목록**: 검색어, 학년군, 교과로 거르고 "더 보기"로 다음 30개. 항목에는 제목, 설명, 학년군, 교과, 태그, 올린 사람 이름, 가져간 횟수.
- **상세**: `library.get(id)`로 받아 요약을 보여 준다 — 과제 수, 놓인 자료 수, 맵 크기, 과제·문항 지문(읽기 전용, 글자로). 3D 미리보기는 만들지 않는다(가져온 뒤 편집기에서 본다). "가져오기"를 누르면 `library.get(id, {purpose: 'import'})` → `POST /api/lessons/import` → 수업 목록에 초안으로 나타난다. 이미 가져온 자료는 "이미 가져옴"으로 보이고 다시 가져올 수도 있다(사본이 하나 더 생긴다고 알린다). 남의 자료에는 "신고"(이유를 적는 화면 안 창 → `library.report`).
- **올리기**: 수업 목록의 각 수업에 "나눔에 올리기". 창에는 공개 정보(제목, 설명, 학년군, 교과, 태그)와 두 가지 확인 칸: "내가 만들었거나 나눌 권리가 있는 수업입니다", "학생 이름·사진 등 개인정보가 들어 있지 않습니다". 둘 다 체크해야 올리기 버튼이 눌린다. "올린 것은 고칠 수 없습니다. 고치려면 철회하고 다시 올리세요."를 적는다. 올리면 `GET /api/lessons/<id>/export` → `library.publish({kind: 'lesson', …, data})`.
  - 학년군·교과는 앱이 받는 값만 보낸다(`초등 1~2학년`·`초등 3~4학년`·`초등 5~6학년`, 교과는 앱의 초등 목록: `cloud/game_content_shares.py`의 `SUBJECTS`). 게임의 값이 앱 목록에 없으면 빈 값으로 보낸다. 게임의 학년·교과 값을 앱의 값으로 옮기는 표를 화면 코드에 둔다.
- **내 나눔**: `library.mine()` 목록. 상태(나눔 중, 철회함, 운영자가 숨김), 가져간 횟수, "철회"(화면 안 확인 창).
- 오류는 `error.code`로 가른다(에듀런의 `shareError`가 한 방식: `SHARE_REVIEW_REQUIRED`, `GAME_CONTENT_TOO_LARGE`, 한도, `GAME_NOT_INSTALLED`, `GAME_CONTENT_RATE_LIMITED`, `network`·`timeout`. 그 밖은 서버의 `message`).
- `alert`·`confirm`을 쓰지 않는다. 문구에 중·고등 표현을 넣지 않는다.
- 화면은 원본의 문체(빌드 없는 일반 스크립트)를 따른다. 새 화면 코드는 파일 하나(`public/src/share.js`)에 모은다.

## 시험
- 게임 서버(단위): 학생은 내보내기·가져오기 불가. 내보낸 JSON에 수업 id·교사·학급·학생·실행 기록·시각이 없다. 가져오기는 형식 표시·`source.id`·한도·길이를 검사하고 모르는 칸을 버린다. 없는 `assetId`는 `ASSET_UNKNOWN`. 다른 묶음 버전이어도 id가 모두 있으면 받아들이고 `packVersion`이 지금 것으로 적힌다. 가져온 수업은 초안이고 원본과 독립이다. `sharedFrom`이 상태 저장·복원·방 다시 열기를 거쳐도 남는다. 다른 학급의 수업은 내보낼 수 없다.
- 패키지: `content_sharing`이 manifest에 들어가고 앱 접수 검사 통과(`THINKGROW_APP_REPO`). 다른 게임의 zip 해시는 그대로(S3이 시험에 고정해 둔 값. eduworld의 고정값은 이 카드로 바뀌므로 그 한 줄을 고친다).
- 브라우저(로컬 시험 관문, 교사 둘. V11의 브라우저 시험이 자료 묶음을 물리는 방법과 S3의 `edu-runner-share.browser.test.js`가 교사 둘을 띄우는 방법을 따른다): 교사 A가 자료 몇 개를 놓은 수업을 만들어 올린다(두 확인 칸을 체크하기 전에는 버튼이 잠겨 있다) → 다른 학급의 교사 B가 나눔에서 찾아 요약을 보고 가져온다 → B의 수업 목록에 초안으로 나타나고, 편집기에서 열면 자료가 놓여 있고, 게시해서 학생이 들어갈 수 있다 → A가 철회하면 B의 나눔 목록에서 사라지지만 B가 가져온 수업은 남는다 → B가 다른 자료를 신고한다 → 운영자 흉내로 숨기면 목록에서 사라지고 A의 내 나눔에 "숨김"으로 보인다. `<script>`·`<img onerror>`가 든 제목·과제 지문·표지판 글을 올려도 B의 교사 화면과 B 학급의 학생 화면에서 실행되지 않는다. 학생 화면에는 나눔이 없다.
- 기존 시험: V11의 에듀월드 시험(서버 20개, 브라우저 9개)과 관문 시험이 그대로 통과한다. 끝나기 전에 `node --test --test-concurrency=1`로 전체를 한 번 돌린다(뒤에서. 이 PC는 병렬로 돌리면 부하로 흔들린다. 전체는 25분쯤 걸린다. 에듀런 시험은 이 작업 폴더에 `node_modules`가 없어 건너뛴다. 그것은 정상이다).
- 환경: `NODE_PATH=D:\ThinkGrow-Work\thinkgrow-games\node_modules`, `TEST_BROWSER_EXECUTABLE=C:\Users\oswtv\AppData\Local\ms-playwright\chromium-1248\chrome-win64\chrome.exe`, `THINKGROW_APP_REPO=D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`. 자료 묶음 빌드 결과는 `D:\ThinkGrow-Work\thinkgrow-school-apply-GV12\tests\tmp_game_v12\out`(읽기만).

## 건드리지 말 것
- 앱 저장소 전체(읽기만). 다른 게임. `tools/**`, `server-kit/**`. 에듀월드의 게임 규칙과 3D 화면(위 2의 이스케이프 수정만).

## 하지 않을 것
- `npm ci`, `npm install`. 외부 네트워크 호출(127.0.0.1만). 푸시, 병합, 브랜치 전환. 다른 세션의 프로세스 종료.

## 사용자 할 일
- 없음.
