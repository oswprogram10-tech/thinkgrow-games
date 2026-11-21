# GAME-P1 — pico를 "학생마다 캐릭터 하나" 협동 게임으로 다시 만든다

근거: `docs/reviews/pico-analysis-2026-11-21.md`(분석 보고서와 그 안의 "결정과 설계안").
결정(사용자, 2026-11-21): 모둠원 한 명이 캐릭터 하나를 맡는다. 판의 상태와 클리어 판정은 서버가 정한다.

GAME-V9의 "게임 규칙·맵·그래픽은 바꾸지 않는다"는 이 카드에서 풀린다. 규칙은 아래와 `shared/engine.js` 머리말이 정한다.

## 작업 폴더와 브랜치
- 브랜치: `claude/brave-mayer-3bgdmi`
- 고치는 곳: `server-games/tg-pico/**`, `tests/server/pico*.test.js`, 이 카드.
- 이 카드에서 함께 고친 시험: `tests/server/package-server.test.js`. pico를 zip 해시 고정 목록에서 뺐다. GAME-S4에서 eduworld를 뺀 것과 같은 이유다.

## 규칙(엔진)
- 캐릭터는 모둠원 수만큼, 판 하나에 최대 6명이다.
- 누구 위에나 올라설 수 있고, 위에 선 캐릭터는 아래 캐릭터를 따라 움직인다.
- 점프는 땅에 닿은 것 위에 서 있을 때만 된다. 공중의 친구를 딛고 다시 뛰어 끝없이 오르는 일은 없다.
- 블록
  - 땅에 선 캐릭터가 옆으로 민다. 점프하면 블록을 넘는다. 블록 위에 설 수 있다.
  - 무거운 블록은 같은 쪽으로 미는 캐릭터가 `min(2, 접속 인원)` 명 이상일 때만 움직인다.
- 정답 칸
  - 블록이 칸 안에서 멈추고 글자가 맞으면 잠긴다. 빈 칸은 아무 블록이나 받는다.
  - 틀린 블록은 표시만 하고, 3초 그대로 있으면 처음 자리로 돌아간다.
  - 교사는 잠기지 않은 블록을 모두 처음 자리로 돌릴 수 있다.
- 스위치는 캐릭터나 블록이 누른다. 교사의 '문 열기'는 그 단계가 끝날 때까지 모든 문을 연다.
- 출구는 정답 칸이 다 차면 열린다. 접속 중인 모둠원이 모두 출구 안에 들어오면 클리어다.
- 판 가장자리는 벽이다. 판 밖으로 떨어진 것은 처음 자리로 돌아온다.
- 1/60초 고정 간격이다. 같은 입력이면 늘 같은 결과가 나온다(서버와 다시 돌리기가 같다).

## 단계
| 단계 | 내용 | 상태 |
|---|---|---|
| 1 | 공용 엔진 `server-games/tg-pico/shared/engine.js`와 엔진 시험 `tests/server/pico-engine.test.js`, 새 기본 스테이지 | 끝 (리뷰 반영) |
| 2 | 서버가 모둠마다 판을 돌린다. 입력(`INPUT`) → 상태(`SNAPSHOT`, 초당 20번). 서버가 클리어를 판정하고, 스테이지 묶음·맵을 보내고, 재접속을 처리하고, 메시지 횟수를 제한한다. 시작 규칙(진행 중인 모둠은 다시 시작하지 않음, 빈 모둠은 시작하지 않음). 학생의 `STAGE_CLEARED_EVENT`와 `*_SYNC` 중계를 없앤다. | 끝 |
| 3 | 학생 화면: 입력 보내기, 받은 상태를 0.1초 늦춰 부드럽게 그리기. 판 비율 유지, 터치 버튼을 판 밖으로, 고해상도. 한국어 문구와 조작법. 색 대비. 화면 읽기 안내 | 끝 |
| 4 | 교사 화면·스튜디오: 스테이지 묶음 고르기, 모둠 타이머, '블록 제자리' 버튼. 스튜디오 시험 플레이를 공용 엔진으로 하고 맵 검사(`checkMap`) 결과를 보여 준다. 캔버스 맞춤과 포인터 입력 | 끝 |
| 5 | ~~학년·과목별 기본 스테이지 묶음~~ → 교사가 문제를 직접 입력(스테이지 만들기) | 끝 |
| 6 | 브라우저 시험: 학생 둘이 한 모둠에서 서로 보이는지, 스위치를 밟고 지나가기, 무거운 블록, 모두 출구, 개발자 도구로 클리어를 보내도 안 되는지, 재접속, 30명 모의 부하 | `tests/server/pico.browser.test.js` 16개 끝(키·포인터 입력만 씀). 30명 모의 부하는 아직 |

2~4단계는 함께 들어가야 게임이 다시 끝까지 돈다. 학생 화면이 새 메시지를 알아야 하기 때문이다. 그래서 2~4단계를 한 묶음으로 넣었다. 이 묶음에 맞춰 단위 시험 `tests/server/pico.test.js`를 고쳤다. 학생이 보낸 클리어는 무시하고, 실제로 걸어서 모두 출구에 들어가야 클리어되는지 본다.

## 교사가 입력하는 문제(2026-11-21 결정)
- 교사는 스테이지마다 문제를 한 줄로 쓴다. 띄어쓰기마다 블록 하나다.
  - `[ ]`로 감싼 낱말만 빈칸(학생이 블록으로 채움)이다. 나머지는 판에 미리 박혀 있다. 예: `5 × [4] = [20]`
  - `[ ]`가 없으면 모든 낱말이 빈칸이다(순서 맞추기). 예: `나는 학교에 갑니다`
  - 함정(오답) 블록은 3개까지 더할 수 있다.
- 한도: 낱말 7개까지, 한 낱말 6자까지. 블록은 사이에 캐릭터가 설 수 있게 한 칸씩 띄워 놓으므로, 빈칸과 함정을 합친 수는 판에 들어가는 만큼이다(낱말 7개면 6개, 5개면 7개). 넘으면 교사에게 이유를 보여 준다.
- 판은 정해진 틀로 만든다(`PicoEngine.stageFromProblem`): 시작, 돌, 스위치, 넘을 수 없는 문, 섞인 블록(같은 문제면 늘 같은 순서, 정답 순서는 아님), 빈칸이 둘 이상이면 그중 하나는 무거운 블록, 출구 언덕.
- 학생에게는 정답을 보내지 않는다. 빈칸 자리의 글자는 빈 문자열로, 교사용 정답 문장(`problem`)은 빼고 보낸다. 틀린 블록 안내에도 정답을 싣지 않는다.
- 스테이지 묶음 한 칸은 `{mapId}`(스튜디오 맵) 또는 `{problem, decoys}`(교사가 쓴 문제)다. 묶음은 학급 데이터라 방을 다시 열어도 남는다.

## 수업 운영 보완(2026-11-21)
- 학생을 이번 단계에서 빼기: `TEACHER_INTERVENE {groupId, action:'BENCH'|'UNBENCH', slot}`.
  - 뺀 학생의 캐릭터는 흐리게 남는다. 출구 조건에 세지 않고, 그 학생의 입력도 받지 않는다.
  - 그 학생에게 `TEACHER_COMMAND {action:'BENCHED'|'UNBENCHED'}`를 보낸다.
  - 다음 단계(새 판)가 되면 다시 함께한다.
  - 교사용 모둠 정보의 `members[]`에 `slot`과 `benched`를 싣는다.
- 제한 시간
  - 문제마다 `timeLimit`(30~600초, 기본 300)을 둔다. 맵은 맵의 `time_limit`을 쓴다.
  - 시간이 다 되면 서버가 판을 멈추고 상태를 `TIME_UP`으로 둔다. 모둠에는 `STAGE_TIME_UP {stageId, attempt, elapsedSeconds, timeLimit}`을, 교사에게는 `LOG_STAGE_TIME_UP {groupId, stageId, timeLimit, groups}`를 보낸다.
  - 교사가 그 모둠을 시작하면 같은 판에서 1분 더 이어 간다. "기다리는 모둠 모두 시작"은 `TIME_UP` 모둠을 건드리지 않는다.
- 처음부터 다시: `TEACHER_INTERVENE {groupId, action:'RESTART_STAGE'}`. 진행 중·멈춤·시간 종료인 단계를 새 판으로(시도 번호 +1, 시간 0) 다시 시작한다.

## 메시지 규약(2~4단계)
모든 메시지는 JSON 텍스트 한 개다. 바뀌지 않은 메시지는 "그대로"라고 적었다.

학생 → 서버
- `STUDENT_HELLO`, `JOIN_GROUP_REQUEST {groupId}`, `LEAVE_GROUP`: 그대로. `colorIndex`는 보내지 않는다(서버가 자리 번호로 정한다).
- `INPUT {left, right, jump}`(불린 셋): 키 상태가 바뀔 때마다 보내고, 진행 중에는 0.5초마다 한 번 더 보낸다. 서버는 그 학생의 캐릭터가 있고 모둠이 진행 중일 때만 받는다. 연결마다 초당 40개, 순간 80개를 넘는 메시지는 버린다.
- 없앤 것: `STAGE_CLEARED_EVENT`, `PLAYER_POS_SYNC`, `PLAYER_INPUT_SYNC`, `BLOCK_SYNC`.

서버 → 학생
- `HELLO_OK`, `JOIN_GROUP_SUCCESS`, `JOIN_GROUP_REJECTED`, `LEFT_GROUP`, `NEW_PLAYER_JOINED`, `PLAYER_DISCONNECTED`, `SESSION_CONFIG_CHANGED`, `STAGE_END_SIGNAL`, `ERROR`: 그대로.
  - 모둠이 6명으로 차면 `JOIN_GROUP_REJECTED {code:'GROUP_FULL'}`.
- `STAGE_START_SIGNAL {stageId, attempt, resume, elapsedSeconds, timeLimit, map, roster, you, snapshot}`
  - 시작할 때, 그리고 진행 중에 들어오거나 다시 붙은 학생에게 보낸다.
  - `map`: 맵 본문(`title, subject, time_limit, grid, entities`).
  - `roster`: `{ "<slot>": {name, color} }`.
  - `you`: 내 캐릭터의 slot, 없으면 null.
  - `snapshot`: `PicoEngine.snapshot` 결과.
  - `attempt`: 같은 단계를 다시 시작할 때마다 1씩 오른다.
- `STAGE_PAUSE_SIGNAL {stageId, attempt, elapsedSeconds, map, roster, you, snapshot}`: 판을 멈춘 채로 그릴 수 있게 같은 내용을 싣는다.
- `SNAPSHOT {stageId, attempt, s}`: 진행 중에 초당 20번. `s`는 `PicoEngine.snapshot` 결과.
- `ROSTER {stageId, attempt, roster}`: 캐릭터가 늘거나 줄 때.
- `STAGE_EVENT {kind, text?, token?}`: `kind`는 `socket_filled`, `socket_wrong`, `block_returned`, `exit_open` 중 하나다. 화면 안내용이다.
- `STAGE_CLEARED {stageId, clearTimeStr, nextStage}`: 서버가 판정한 클리어. 모둠원 화면이 모두 함께 멈춘다. `ROOM_STAGE_CLEARED_ANNOUNCEMENT`를 대신한다.
- `TEACHER_COMMAND {action, message}`: `action`은 `SEND_HINT`, `FORCE_OPEN_DOOR`, `RESET_BLOCKS` 중 하나다. 문과 블록은 서버 판에서 이미 바뀌었으므로 화면은 안내만 한다.

교사 → 서버
- 그대로: `REGISTER_TEACHER_DASHBOARD`, `PAUSE_STAGE_COMMAND`, `END_GROUP_SESSION`.
- 없앤 것(2026-11-21): `CONFIG_SUBJECT_ROOM`과 수업 과목·학년·단원 설정. 무엇을 할지는 스테이지 묶음이 정한다. 학생 대기 화면의 과목 글자와 결과 CSV의 과목·단원 칸도 뺐다.
- `START_STAGE_COMMAND {groupId}`: `0`이면 접속자가 있고 WAITING·CLEARED·PAUSED인 모둠만 시작한다. 진행 중인 모둠은 다시 시작하지 않는다.
- `TEACHER_INTERVENE {groupId, action}`: `action`은 `SEND_HINT`(message 포함), `FORCE_OPEN_DOOR`, `RESET_BLOCKS` 중 하나다.
- `SET_STAGE_SET {stages}`: `[{mapId} | {problem, decoys}]`, 20개까지. 빈 목록이면 기본 스테이지를 쓴다. n단계는 목록의 n번째이고, 목록보다 길어지면 마지막 것을 쓴다. 문제 하나라도 쓸 수 없으면 `ERROR {code:'stage_set', message:'N단계 문제: …'}`를 보내고 아무것도 바꾸지 않는다. 예전 `{mapIds}`도 받는다.

서버 → 교사
- 그대로: `INIT_DASHBOARD_STATE`, `DASHBOARD_UPDATE_GROUPS`, `LOG_STAGE_CLEARED`, `MAPS_CHANGED`, `SESSION_CONFIG_CHANGED`.
- 위 메시지에 더하는 것: `stageSet`(맵 id 목록)과, 모둠마다 `characters`(지금 판의 캐릭터 수)·`stageTitle`.

저장(서버를 다시 켤 때): 판 안의 위치는 저장하지 않는다. 다시 켜지면 진행 중이던 단계의 판이 처음 자리부터 다시 놓이고, 시간은 지금처럼 이어진다.

## 1단계에서 확인한 것
- `node --test tests/server/pico-engine.test.js`: 14개 통과.
  - 학생 한 명이 기본 스테이지를 키 입력만으로 클리어한다(게임 시간 약 31초).
  - 정답 칸을 비워 두면 출구에 서 있어도 클리어되지 않는다.
  - 무거운 블록은 둘이 필요하고, 다른 한 명이 자리를 비우면 혼자 민다.
  - 친구 머리를 딛고 혼자 못 오르는 벽을 오른다.
  - 같은 입력이면 같은 결과가 나온다. 상태 묶음은 6명 기준 600바이트 미만이다.
- 기존 pico 시험은 그대로 통과한다. 1단계는 기존 게임 동작을 바꾸지 않는다(엔진은 아직 아무 화면도 쓰지 않는다).

## 1단계 리뷰에서 바꾼 규칙
독립 리뷰가 실제로 막히는 경우를 찾아 규칙을 고쳤다.
- 가까운 블록부터 칸에 넣으면, 잠긴 블록이 벽이 되어 나머지 칸을 막았다. 그래서 잠긴 블록은 칸에 가라앉아 장애물이 아니게 했다. 이제 넣는 순서는 상관없다.
- 칸 위를 지나가기만 해도 블록이 잠겼다(소수 비교 오류). 이제 손을 떼어 실제로 멈춘 블록만 잠긴다.
- 벽에 붙인 블록은 뒤로 돌아가 밀 수 없었다. 이제 블록은 벽 앞에서 캐릭터 한 명이 설 틈을 두고 멈춘다.
- 붙어 있는 블록은 한 줄로 같이 밀린다. 줄에 무거운 블록이 있으면 미는 사람이 더 필요하다.
- 친구를 태운 캐릭터가 점프하지 못했다. 이제 머리가 친구 발에 걸리지 않는다.
- 아래 친구가 나가면 위의 친구는 공중에서 점프하지 못한다.
- 출구는 발끝이 아니라 몸 가운데가 안에 들어와야 한다.
- 다시 나타나는 위치는 자리 번호로 정한다(10px 간격).
- 기본 스테이지 출구 언덕은 2칸 높이로 낮췄다. 혼자서도 갈 수 있다.

## 아직 안 한 것
- 제한 시간은 학생·교사 화면에 보여 주기만 한다. 시간이 지나도 서버가 멈추지 않는다.
- '도움 필요'(STUCK) 자동 판정을 하지 않는다.
- ~~학년·과목별 기본 스테이지 묶음(5단계)~~: 교사가 문제를 직접 입력하기로 정함(2026-11-21). 문제를 입력하지 않으면 기본 스테이지("5 × 4 = 20")를 쓴다.
- 게임 이름을 바꾸지 않았다(사용자 결정).

## 정해 둔 기본값(바꿀 수 있음)
- 늦게 들어온 학생은 시작 위치에 바로 나타난다.
- 연결이 끊긴 학생의 캐릭터는 10초 동안 제자리에 남았다가 사라진다(2단계에서 서버가 처리).
- 혼자인 모둠도 할 수 있다. 교사 화면에 "혼자인 모둠"으로 표시한다(4단계).
- 스테이지: 교사가 수업 전에 "스테이지 묶음"을 고르고, n단계는 묶음의 n번째 맵이다.

## 사용자 할 일
- ~~게임 이름을 정한다~~: "피코"로 정함(2026-11-21). manifest, 화면 제목, 결과·맵 파일 이름(`pico_*`)을 바꿨다.
- 5단계의 문제 내용을 검토한다.
- 3단계 뒤 교실 와이파이에서 직접 해 보고 지연을 확인한다.
