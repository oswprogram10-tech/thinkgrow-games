# GAME-V7 — donut을 서버형 게임으로 옮긴다

공통 규칙: `docs/tasks/GAME-V7-V11-common.md`(먼저 읽는다). 이 카드는 donut에만 해당하는 것을 적는다.

## 작업 폴더와 브랜치
- 작업 폴더: `D:\ThinkGrow-Work\thinkgrow-games-GV7`
- 브랜치: `task/GAME-V7-sonnet` (`task/GSPLIT-games` c7b6105에서 가름. V6의 kit·도구·로컬 시험 관문이 들어 있다)

## 원본 (읽기만)
- `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\교사용_프로그램\donut\` — `server.js`, `teacher.html`, `student.html`, `manifest.json`, `README.md` (`qrcode.min.js`는 가져오지 않는다)
- `D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\학생용_프로그램\donut\` — `index.html`, `student.html`

## 만들 파일
`server-games/tg-donut/**`, `tests/server/donut.test.js`, `tests/server/donut.browser.test.js`, 그리고 공통 문서 `docs/tasks/GAME-V7-V11-common.md`와 이 카드(둘 다 이 브랜치에서 커밋한다).

## 구현 결정
- **통신**: SSE(`/api/stream`) + POST. `transports: ["http", "sse"]`. `ui`는 신청하지 않는다.
- **방**: 원본은 PIN으로 방을 여러 개 만든다. 옮긴 뒤에는 학급 하나에 방 하나다. PIN 입력·방 만들기 화면을 없앤다. 서버 안에서 PIN을 키로 쓰던 자리는 `class_id`로 바꾼다. 화면에 PIN을 보여 주지 않는다.
- **퀴즈(문제) 데이터**: 원본 교사 화면은 `localStorage`의 `donut_room_<PIN>`에 방 설정과 문제를 두고, 학생 화면은 같은 키를 폴백으로 읽는다(같은 PC일 때만 통하는 길). 둘 다 없앤다. 문제와 방 설정은 **서버의 학급 데이터**로 옮기고 교사 화면이 API로 읽고 쓴다. 학생은 서버가 준 문제만 쓴다.
  - 학급 데이터(방을 다시 열어도 남음): 교사가 만든 문제 세트와 게임 설정.
  - 한 판 데이터(다시 열면 비움): 참가 학생, 반지름·단계·맞힌 수·틀린 수, 진행 상태(대기·진행·끝).
- **학생 구분**: 원본은 화면이 만든 `studentId`와 입력한 이름을 쓴다. `ctx.actor_id`와 `ctx.display_name`으로 바꾼다. 클라이언트가 보낸 `studentId`·`studentName`은 믿지 않는다.
- **혼자 시험해 보기**: 교사 화면의 `confirm("접속한 학생이 없습니다. 테스트로 혼자 진행하시겠습니까?")`은 화면 안 확인 창으로 바꾼다.
- **폴링**: 학생 화면은 `/api/status`를 3.5초마다 계속 부른다. SSE가 붙어 있는 동안에는 부르지 않게 한다. SSE로 오지 않는 정보가 폴링에만 있으면 그 정보를 SSE로 보낸다.
- **교사 화면의 학생 진행 표시**와 게임 규칙·그래픽은 바꾸지 않는다.

## 시험에 더할 것 (공통 시험 외)
- 학생이 요청 본문에 다른 학생의 id를 넣어도 자기 기록만 바뀐다.
- 교사가 만든 문제가 방을 다시 연 뒤에도 남고, 서버를 죽였다 살린 뒤에도 남는다.
- 학생 화면이 SSE가 붙어 있는 60초 동안 `/api/status`를 한 번도 부르지 않는다(관문이나 서버에서 요청을 세어 확인. 시간은 짧게 줄여도 된다).

## 사용자 할 일
- 없음(마켓 제출은 V13).
