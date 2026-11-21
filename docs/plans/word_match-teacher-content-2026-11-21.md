# word_match 교사 문항 모드 — 완성 방안 (2026-11-21)

목표: 교사가 자기 낱말·뜻을 만들어 word_match(어휘 매칭)로 수업한다. 게임 저장소(`thinkgrow-games`)와 앱 저장소(`school-class-allinone-platform`, 커밋 `3e2f1e6`)를 함께 바꾼다. 이 문서는 방안만 담는다. 코드는 아직 바꾸지 않았다(앱 저장소 `AGENTS.md`: 소스 변경 전 사람 승인).

## 요약

- 앱에는 이미 **교사 문항 은행**(짝 맞추기 = "연결형" 문항, 2~8쌍), **학급 문항 세트 스냅샷**, **서버 채점**이 있다. 하지만 내장 게임 "공통 문항 퀴즈"(`question-quiz`)에만 연결돼 있다.
- 권장안은 **A. 서버 채점형**이다. SDK에 "문항 받기·짝 확인" 메시지 두 개를 더하고, 앱이 교사가 고른 문항 세트를 word_match에 넘긴다. 짝 판정은 서버가 한다. 정답이 학생 브라우저로 가지 않고, 점수도 서버가 확인한다(앱의 기존 원칙과 같다).
- 더 빠른 길은 **B. 설정 전달형**이다. 짝 목록을 시작 정보 `config`로 그대로 넘긴다. 작업은 작지만 정답이 브라우저에 보인다.
- 어느 쪽이든 먼저 고칠 것이 있다(0단계). 앱 셸이 `config`를 늘 `{}`로, `mode`를 늘 `'play'`로 넘기는 문제와, 교사 종료 뒤 결과가 버려지는 문제다.

## 지금 상태 (코드로 확인)

### 앱 셸 (`cloud/site/game-play.js`, `cloud/game_service.py`)
| 항목 | 현재 | 영향 |
|---|---|---|
| 시작 정보 | `config: {}`, `mode: 'play'` 고정 (`game-play.js` 147행) | word_match의 학년 묶음·짝 수 설정(`config.set/grade/pairs`)이 앱에서는 쓰이지 않음. preview 처리도 쓰이지 않음 |
| 교사 일시정지 | 앱에 멈춤 기능·`pause` 신호 없음 | 게임의 멈춤 처리는 지금 앱에서 쓰이지 않음(가짜 셸에서만) |
| 교사 종료 | 방 상태가 `running`이 아니면 `end`를 보내고, `ended=true`로 그 뒤 메시지를 무시하며, 0.25초 뒤 화면 제거 (`finish`, `handleMessage`) | 게임이 종료 신호를 받고 보내는 결과는 저장되지 않음 |
| 결과 저장 | `save_sdk_result`는 방이 `running`일 때만 받음 (`game_service.py` `_sdk_student_context`) | 위와 같음 |
| 셸 오류 코드 | `ROOM_STOPPED`, `RUN_CHANGED`, `ROOM_NOT_JOINED`, `PERMISSION_DENIED`, `INVALID_PAYLOAD`, 일시 오류 `SAVE_FAILED` | word_match·fraction_blitz의 "다시 보내도 소용없는 오류" 목록에 `ROOM_STOPPED`, `RUN_CHANGED`, `ROOM_NOT_JOINED`, `GAME_REVOKED`가 빠져 있어, 그 경우 "다시 보내기"만 반복됨 |

### 앱의 문항 장치
- **문항 은행** (`cloud/question_types.py`): 연결형(matching)은 왼쪽·오른쪽 항목 2~8개와 짝 목록이다. 편집기 형식 `{pairs:[{left_text,right_text}]}`도 받는다.
- **학생 화면 투영** (`sanitize_question_for_student`): 정답 짝을 빼고, 학생마다 HMAC으로 만든 불투명 ID(`sl_*`, `sr_*`)로 바꾸어 따로 섞는다. 짝 관계가 ID로 드러나지 않는다.
- **문항 세트** (`cloud/game_content.py` `GameContentService`)
  - 교사가 학급별로 문항 1~30개를 골라 바뀌지 않는 스냅샷(`gameContentSets`)을 만든다.
  - 방을 열면 세션(`gameContentSessions`)이 생기고, 학생 답은 서버가 채점한다(`submit_answer` → `auto_grade_answer`, 문항당 3번까지).
  - 지금은 `question-quiz` 게임 하나만 허용한다(`start`에서 `GAME_MODE_UNSUPPORTED`).
- **교사 화면** (`cloud/site/cloud-game-content-teacher.js`): 문항 고르기 → 세트 만들기 → 모드 고르기 → 방 열기.
- **공유**: 교사 사이 문항 공유(`learning_extensions`)와 서버형 게임 콘텐츠 공유(`game_content_shares.py`)가 이미 있다.

## 두 방법 비교

| | A. 서버 채점형 (권장) | B. 설정 전달형 |
|---|---|---|
| 교사가 만드는 곳 | 기존 문항 은행의 연결형 문항 → 문항 세트 | 같음(또는 게임 전용 낱말 목록) |
| 학생에게 가는 것 | 왼쪽·오른쪽 낱말과 불투명 ID만 | 짝 목록 전체(정답 포함) |
| 짝 판정 | 서버(누를 때마다 한 번 요청) | 브라우저 |
| 점수 신뢰 | 서버가 맞은 짝·틀린 횟수를 세고 결과를 확인 | 지금 SDK 게임과 같음(브라우저 값 그대로) |
| 앱 원칙 | `game_content.py` 머리말 "정답은 학생 투영을 넘지 않는다"와 맞음 | 어긋남(정답이 브라우저에 감) |
| 네트워크 | 짝 하나 누를 때마다 요청 1번(학급 30명 × 판당 6~15번) | 시작할 때 한 번 |
| 바꿀 곳 | SDK 프로토콜, 셸 코어, 앱 셸, 앱 서버 2개 엔드포인트, 교사 화면, 게임 | 앱 서버(설정 저장·전달), 앱 셸, 교사 화면, 게임 |
| 크기 | 큼 | 중간 |

A의 요청 수는 지금 진행 보고(초당 1회 제한) 수준이라 감당할 만하다고 본다. 다만 응답 지연(왕복)이 화면 반응에 바로 보인다. 그래서 "누르면 바로 '확인 중' 표시, 응답이 오면 맞음/틀림"으로 그린다. 응답 시간은 앱에서 재 봐야 한다.

## 권장안 A — 단계

### 0단계: 지금 있는 빈틈 (두 저장소, 작음)
1. 게임(word_match·fraction_blitz): "다시 보내도 소용없는 오류"에 `ROOM_STOPPED`, `RUN_CHANGED`, `ROOM_NOT_JOINED`, `GAME_REVOKED`를 더한다.
2. 앱 셸: `play-session` 응답에 `mode`와 `config`를 두고, 셸이 그대로 시작 정보에 넣는다. 빈 값이면 지금처럼 `play`, `{}`.
3. 교사 종료 때 결과 — 둘 중 하나를 정한다.
   - (가) 지금처럼 버린다. 게임의 "종료 때 보내기"는 해가 없으니 둔다.
   - (나) 셸이 `end`를 보낸 뒤 2~3초 동안은 `result`만 받고, 서버도 같은 `run_id`의 결과를 방 종료 뒤 그 시간 안에는 받는다.

### 1단계: SDK v1 확장 (게임 저장소)
- 권한 `content`를 더한다. manifest `permissions`에 쓰고, 패키저는 코드가 쓰는데 선언이 없으면 거부한다(기존 규칙과 같음).
- 메시지 두 개(게임→셸, 응답 있음)
  - `content` `{}` → 응답 `{ set: null }` 또는 `{ set: { id, title, items: [{ id, type:'matching', title, left:[{id,text}], right:[{id,text}] }] } }`
  - `check` `{ itemId, leftId, rightId }` → 응답 `{ correct: boolean }`. 같은 짝을 다시 보내면 같은 답을 돌려준다(멱등).
- 주 버전은 그대로 두고 기능만 더한다(README 버전 규칙). SDK 1.1.0, `sdk/schema/v1/`에 스키마 2개, `index.json`, `shell-core.js`(가짜 셸: 고정 세트로 응답), 시험.
- 앱이 복사해 가는 스키마도 바뀌므로, 앱 쪽 일치 시험(`tests/rules-parity.test.js` 쪽)도 함께 갱신한다.

### 2단계: 앱 서버 (앱 저장소)
- 방 열기(`start_game`)가 SDK 게임에 한해 `content_set_id`를 받는다. 조건은 셋이다.
  - 게임 버전의 `sdk_permissions`에 `content`가 있다.
  - 세트가 그 교사·학급의 것이다.
  - 세트에 연결형 문항이 하나 이상 있다(word_match는 연결형만 씀. 다른 유형은 투영에서 뺌).
- 방 문서에 `content_set_id`와 세트 버전을 남긴다. 새 run마다 그대로 쓴다.
- `GET /api/games/<id>/sdk-content?class_id&run_id`: `_sdk_student_context(permission='content')` 확인 뒤 `sanitize_question_for_student`로 투영한다. 학생 ID의 seed에는 `run_id`를 넣는다.
- `POST /api/games/<id>/sdk-check`
  - 투영 ID → 원래 ID(기존 `get_matching_student_id_maps`)로 바꿔 짝 여부를 판정한다.
  - `gameContentProgress`와 같은 방식으로 학생·run별 기록(맞은 짝 집합, 틀린 횟수)을 트랜잭션으로 남긴다.
  - 요청 수 제한을 둔다. 예: 학생당 초당 5회, run당 500회.
- `save_sdk_result`: 콘텐츠 방이면 브라우저가 보낸 `correct`/`total`/`score` 대신 서버 기록으로 계산한다. 공식은 게임과 같다(25×맞은 짝 − 10×틀린 횟수, 0 이상, 만점 25×전체 짝). 다르면 서버 값을 저장하고 차이를 로그에 남긴다.

### 3단계: 앱 셸·교사 화면 (앱 저장소)
- `game-shell-core.mjs`·`game-play.js`: `content`·`check`를 위 엔드포인트로 중계한다. 실패 코드는 기존 결과 중계와 같은 규칙.
- 게임 관제실에서 SDK 게임 방을 열 때, 게임이 `content` 권한을 가지면 "문항 세트(선택)"를 보인다. 연결형 문항이 든 세트만 고를 수 있게 하고, 고르지 않으면 기본 낱말 묶음을 쓴다.
- 기본 묶음 선택(학년·짝 수)도 같은 화면에서 0단계의 `config`로 넘긴다.
- 문항 만들기는 기존 문항 은행 화면을 그대로 쓴다. 연결형 문항 하나가 word_match 한 판(2~8쌍)이 된다.

### 4단계: word_match (게임 저장소)
- 시작 때 `sdk.loadContent()`로 세트가 오면 "교사 문항" 모드가 된다. 문항(연결형) 하나가 한 판이고, 판을 차례로 진행한다.
- 카드에는 투영 ID를 쓰고, 짝 판정은 `sdk.checkAnswer()`에 맡긴다. 응답을 기다리는 동안 두 카드는 "확인 중"으로 잠근다.
- 세트가 없거나, 앱 밖이거나, 가짜 셸에서 세트를 주지 않으면 지금의 기본 묶음으로 돈다.
- 결과는 지금처럼 보내되, 앱이 서버 기록으로 다시 계산한다.
- 끝 화면의 다시 보기는 서버가 맞다고 한 짝만 "✓"로, 나머지는 정답을 모르므로 "못 찾음"으로만 표시한다(정답을 화면에 보이지 않음).

## 정해야 할 것
1. A(서버 채점)와 B(설정 전달) 중 어느 쪽인가.
2. 0단계 3번: 교사 종료 때 결과를 버릴지(가), 잠깐 받을지(나).
3. 문항 만들기를 기존 문항 은행(연결형)으로 할지, word_match 전용 낱말 목록 편집기를 따로 둘지(권장: 기존 문항 은행. 공유·검증·투영이 이미 있음).
4. 교사 문항 모드의 점수 공식을 기본 모드와 같게 둘지(25점·감점 10점).

## 작업 나누기 (A 기준)
| 순서 | 저장소 | 내용 | 크기 |
|---|---|---|---|
| 0-1 | 게임 | 오류 코드 목록 보강(두 게임) | 작음 |
| 0-2·0-3 | 앱 | `mode`/`config` 전달, 종료 뒤 결과 처리 | 작음~중간 |
| 1 | 게임 | SDK 1.1.0 `content`/`check`, 스키마, 가짜 셸, 시험 | 중간 |
| 2 | 앱 | `start_game` 세트 연결, `sdk-content`·`sdk-check`, 결과 재계산, 시험 | 큼 |
| 3 | 앱 | 셸 중계, 교사 관제실 세트 선택 | 중간 |
| 4 | 게임 | word_match 교사 문항 모드, 시험(가짜 셸) | 중간 |
| 5 | 둘 다 | 실제 앱(에뮬레이터)에서 교사 1·학생 2로 한 판 끝까지 확인 | 중간 |

1단계(SDK)가 2·3·4단계의 계약이므로 먼저 확정한다. 2와 4는 그 뒤 나란히 할 수 있다.

---

## 진행 상황 (2026-11-21)

사용자 결정: A(서버 채점), 기존 문항 은행 사용, 앱 수정 승인. 정하지 않은 두 가지는 이렇게 했다: 교사 종료 뒤 결과는 지금처럼 받지 않음(0단계 3번 (가)), 점수 공식은 기본 모드와 같음.

| 단계 | 저장소·브랜치 | 커밋 | 상태 |
|---|---|---|---|
| 0-1 오류 코드 | 게임 `claude/nifty-edison-dt890n` | `4e081d8` | 완료 (두 게임) |
| 0-2 mode/config 전달 | — | — | 하지 않음(교사 설정 화면이 없어 넘길 값이 없음) |
| 1 SDK 1.1.0 | 게임 | `58b0811`, `efc0094` | 완료. `content`/`check`, 문항마다 `pairCount`(짝 수만) 추가 |
| 2 앱 서버 | 앱 `claude/nifty-edison-dt890n` | `3f23f91b`, `450f2248` | 완료. 방 열기 세트 연결, `sdk-content`, `sdk-check`, 결과 재계산 |
| 3 앱 셸·교사 화면 | 앱 | `e314f870`, `941ef738` | 완료. 셸 중계, 게임 관제실(`cloud-games.js`)의 "문항 세트 (선택)" |
| 4 word_match | 게임 | `1803b33` | 완료. 교사 문항 모드 |
| 5 실제 앱에서 한 판 | — | — | **하지 않음**(아래) |

설계에서 바뀐 점
- 결과 재계산은 게임마다 점수 공식이 달라서 앱이 공식을 갖지 않게 했다. 대신 `correct`/`total`을 서버 기록(찾은 짝 수, 전체 짝 수)으로 바꾸고, 점수를 `만점 × 찾은 짝 / 전체 짝`을 넘지 않게 자른다. 틀린 횟수는 `content_check.mistakes`로 함께 저장한다.
- 학생별 기록은 방 문서가 아닌 새 컬렉션 `gameSdkContentProgress/<게임>__<학급>__<run>__<학생>`에 둔다(학급 전체가 동시에 확인할 때 한 문서에 쓰기가 몰리지 않게). 학생·run마다 확인 600회 상한.

확인한 것
- 게임 저장소
  - SDK·스키마·셸 규칙 시험 43개 통과.
  - word_match 28개 통과(교사 문항 두 판·함정 카드·확인 응답 없음 포함).
  - fraction_blitz 16개 통과.
- 앱 저장소
  - `tests/test_game_sdk_content.py` 20개 통과(서비스만으로 정답을 모른 채 한 판 끝까지 하는 왕복 시험 포함).
  - `test_game_content.py`, `test_game_sdk_schema_sync.py`, `test_game_shell_core.mjs` 통과.
  - 서버가 만든 문항 투영이 게임 저장소의 `content-data.schema.json`을 통과(직접 검사).
- `tests/test_game_sdk_bridge.py`의 실패 20개는 이번 변경 전 커밋(`3e2f1e60`)에서도 똑같이 난다. 원인은 시험용 가짜 Firestore가 `participants.<id>` 점 경로 갱신을 반영하지 않는 것으로 보인다(구현 에이전트 보고, 메인은 확인하지 않음).

남은 것
- 실제 앱(에뮬레이터)에서 교사 1·학생 2로 한 판 끝까지(5단계): 앱 셸 `game-play.js`의 중계는 문법 검사와 셸 코어 단위 시험까지만 했다.
- 병합 순서: 게임 저장소 브랜치(SDK 1.1.0)를 먼저 main에 넣고, 앱이 `scripts/sync_game_sdk.py`로 그 main을 다시 복사(`SOURCE.json`의 커밋이 main을 가리키게)한 뒤 앱 브랜치를 병합한다.
- word_match 1.1.0 패키지를 만들어 앱에 올리고 승인받아야 교사가 쓸 수 있다.
- 교사 화면의 세트 목록은 연결형 문항이 없는 세트도 보여 준다(고르면 서버가 거부하고 이유를 보여 줌).
