# GAME-V8 — alley8을 서버형 게임으로 옮긴다

공통 규칙: `docs/tasks/GAME-V7-V11-common.md`(먼저 읽는다). 이 카드는 alley8에만 해당하는 것을 적는다.

## 작업 폴더와 브랜치
- 작업 폴더: `D:\ThinkGrow-Work\thinkgrow-games-GV8`
- 브랜치: `task/GAME-V8-sonnet` (`task/GSPLIT-games` c7b6105에서 가름. V6의 kit·도구·로컬 시험 관문이 들어 있다)
- 같은 시각에 donut(V7)이 `thinkgrow-games-GV7`에서 옮겨지고 있다. 공통 문서 `docs/tasks/GAME-V7-V11-common.md`는 두 브랜치에 같은 내용으로 들어간다. 이 문서는 고치지 않는다(고칠 것이 있으면 보고).

## 원본 (읽기만)
- `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\교사용_프로그램\alley8\` — `server.js`, `index.html`, `js/teacher.js`, `css/`, `data/default_quizzes.json`, `manifest.json`
- `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\학생용_프로그램\alley8\` — `index.html`, `js/game.js`, `js/three.min.js`, `css/`, `data/quiz_data.json`

## 만들 파일
`server-games/tg-alley8/**`(화면은 `public/teacher/`, `public/student/`), `tests/server/alley8.test.js`, `tests/server/alley8.browser.test.js`, 그리고 공통 문서와 이 카드(이 브랜치에서 커밋).

## 구현 결정
- **통신**: WebSocket(`/ws/teacher`, `/ws/student`) + HTTP. `transports: ["http", "websocket"]`.
  - 원본은 WebSocket을 서버 파일 안에서 직접 구현했다. `kit/ws`(의존 모듈 없는 WebSocket 서버)로 바꾼다. 메시지 형식은 그대로 둔다. `kit/ws`로 바꿀 수 없는 이유가 있으면 원본 구현을 그대로 두고 그 이유를 보고한다.
  - 교사와 학생은 경로가 아니라 `ctx.role`로 가른다. 학생이 `/ws/teacher`에 붙으면 거부한다.
- **방**: 원본은 프로세스 하나에 방 하나다(전역 `roomCode`, `quizData`, `students`, `sessionEnded`). 방 객체로 묶어 학급별로 나눈다. 룸 코드 입력·발급·"새 룸 코드" 버튼을 없앤다.
  - 학급 데이터(방을 다시 열어도 남음): 교사가 고친 퀴즈.
  - 한 판 데이터(다시 열면 비움): 참가 학생과 진행·점수, 세션 마감 여부.
- **퀴즈 파일**: `data/default_quizzes.json`은 기본값으로 패키지에 넣는다. 원본이 퀴즈를 파일에 써서 저장하면(`quiz_data.json`) 그 부분을 학급 데이터로 바꾼다. 컨테이너의 파일에 쓰지 않는다.
- **학생 구분**: 주소의 `name` 값과 `sessionStorage`의 이름(`antigravity_student_name`)을 쓰지 않는다. `ctx.actor_id`와 `ctx.display_name`을 쓴다.
- **3D 라이브러리**: `three.min.js`(r128)는 `public/vendor/three/`에 두고 라이선스 고지 파일을 같이 둔다(MIT. 원본 파일 머리의 고지를 확인한다). `index.html`의 cdnjs 폴백(`document.write`)은 지운다.
- **포인터 잠금**: 학생 화면이 `requestPointerLock()`을 쓴다. `ui.pointer_lock: true`를 신청한다. 전체 화면을 실제로 쓰면 `ui.fullscreen`도 신청하고, 안 쓰면 신청하지 않는다. 포인터 잠금이 거부됐을 때(권한이 없거나 브라우저가 막을 때)도 게임이 멈추지 않는지 확인한다.
- **확인 창**: 교사 화면의 `confirm` 4곳과 `alert`를 화면 안 확인 창·알림으로 바꾼다. "URL 복사" 기능(`navigator.clipboard`)은 뺀다(접속 주소 안내가 필요 없다).
- **폴링과 재접속**: 학생 화면은 `/api/status`를 1.8초마다 계속 부르고, 끊기면 다시 붙지 않는다. `TgClient.socket`으로 바꿔 스스로 다시 붙게 하고, 붙어 있는 동안에는 폴링하지 않는다. 다시 붙으면 서버가 그 학생의 진행(`progress`)과 세션 상태를 다시 보낸다.
- 게임 규칙·맵·그래픽은 바꾸지 않는다.

## 시험에 더할 것 (공통 시험 외)
- 학생이 `/ws/teacher`에 붙거나 교사 전용 메시지를 보내면 거부된다.
- 교사가 고친 퀴즈가 방을 다시 연 뒤에도, 서버를 죽였다 살린 뒤에도 남는다.
- 세션을 마감하면 학생 화면이 멈추고 결과가 교사 화면에 보인다. 방을 다시 열면 새 판이 시작된다.
- 브라우저 시험에서 3D 화면이 실제로 그려지는지(캔버스가 비어 있지 않음, 콘솔 오류 없음) 확인한다. headless에서 WebGL이 안 되면 그 사실과 대신 확인한 것을 보고한다.
- 로컬 시험 관문에서 `ui.pointer_lock`이 iframe의 `sandbox`에 `allow-pointer-lock`으로 나온다.

## 사용자 할 일
- 없음(마켓 제출은 V13).
