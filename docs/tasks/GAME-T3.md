# GAME-T3 — SDK 게임 2개(fraction_blitz, word_match)를 새 SDK 패키지로

관련 계획: 앱 저장소 `docs/game-modules/game-platform-plan-2026-11-15.md` 7장 T 3번, 5-8.
앞 작업: T1(drawer-sort), T2(정적 3개). 테스트·manifest·"게임 끝내기" 규칙은 T1/T2를 따른다. 단, 이 두 게임은 **빌드 없는 HTML 게임**이라 `sources/`를 쓰지 않는다.

원본(읽기만): 앱 저장소 `D:\ThinkGrow-Work\thinkgrow-school-apply\게임_서버\games\<이름>\`(`index.html`, `manifest.json`). 옛 SDK: 앱 `cloud/site/game-sdk-cloud.js`(`window.ClassroomGame`).
앱 저장소는 고치지 않는다(옛 `/games/**` 경로와 미니게임 점수 화면은 T4에서 정리).

## 지금 상태 (코드로 확인함)
- 두 게임 모두 `index.html` 한 파일(12KB, 8KB)이다. `<script src="../../game_sdk.js">`와 **인라인 `<script>`**가 있고, 버튼에 `onclick="startGame()"`이 있다.
- 옛 SDK `ClassroomGame` 사용
  - `init(onStart)`: 쿠키 세션으로 학생 이름을 받는다. 교사 원격 시작 메시지 `CLASSROOM_GAME_START`를 기다린다. 화면 아래 저장 상태 패널을 붙인다.
  - `submitScore(score, details)`: 진행 중 점수
  - `submitAnswer(id, answer)`: word_match만 쓴다. 서버가 짝을 확인한다.
  - `finishGame(score)`
  - `studentName`: 실명
- fraction_blitz
  - 30초 타이머, 6문제를 돈다.
  - 정답이면 `combo++`, `gain = 10 + combo*2`. 오답이면 combo 0.
  - 시간이 끝나면 `endGame()`.
- word_match
  - 짝 `PAIRS`. 짝 하나에 25점.
  - 모두 맞추면 `endGame()` → `finishGame(score)`.

## 범위 밖
- 앱 저장소 전부, SDK(`sdk/`), 패키저 규칙, 다른 게임.
- 문제 내용, 점수 규칙, 디자인(아래 맞추기에 필요한 최소 변경만).

## 구현 결정
1. **폴더와 manifest**
   - 폴더: `games/fraction_blitz/`, `games/word_match/`.
   - id: `tg-fraction-blitz`, `tg-word-match`. T1 폴더 규칙(`_` → `-`)으로 통과한다.
   - version `1.0.0`, sdk `"1"`, permissions `["result","progress"]`, author `생각쑥쑥`. name·description·category는 원본 manifest에서 가져온다.
2. **인라인 없애기**
   - 인라인 스크립트는 `game.js`(ES 모듈)로 빼고, `<script type="module" src="game.js"></script>`로 부른다.
   - `onclick=` 속성은 `addEventListener`로 바꾼다. 인라인 `<style>`은 그대로 둔다(`style-src 'unsafe-inline'` 허용).
   - `../../game_sdk.js` 참조와 `ClassroomGame` 사용은 모두 지운다.
3. **SDK 연결** (`game.js`)
   - `import * as sdk from './thinkgrow-game-sdk.js'`(패키저가 넣는 파일).
   - 셸이 없을 때(`window.parent === window`, 또는 `ready()` 실패나 시간 초과)는 SDK 없이 혼자 도는 연습 모드로 둔다.
   - 시작
     - 교사 원격 시작 신호는 없앤다. 학생이 시작 화면 버튼("도전 시작하기"/"게임 시작")을 눌러 시작한다.
     - 참가자 표시는 실명 대신 `ready()`의 `alias`. 셸이 없으면 "연습".
     - 옛 SDK의 저장 상태 패널은 없앤다.
   - 진행도
     - fraction_blitz: 1초마다 `reportProgress(경과/30)`. SDK가 초당 1회로 합친다.
     - word_match: 짝을 맞출 때마다 `reportProgress(맞춘 짝/전체 짝)`.
   - 결과는 실행당 한 번 보낸다. 끝 화면에 "결과를 보냈습니다" 또는 실패와 "다시 보내기"를 보인다.
     - fraction_blitz는 타이머가 끝날 때(`endGame`)
       - score = 점수, correct = 맞힌 수, total = 푼 수
       - maxScore는 30초 동안 낼 수 있는 상한을 게임 규칙에서 계산한 고정값이다. 계산 근거를 주석과 보고에 적고, score가 그 값을 넘지 않음을 테스트한다.
       - durationMs ≈ 30000
     - word_match는 모두 맞췄을 때
       - score = 점수, maxScore = 25 × 짝 수
       - correct = 맞춘 짝, total = 짝 수
   - "다시 도전하기/다시 하기"
     - 셸 안에서는 결과를 이미 보냈으면 연습으로만 다시 하게 한다(결과를 다시 보내지 않음). 안내 문구 한 줄을 넣는다.
     - 셸이 없으면 지금처럼 다시 한다.
   - 학생 실행 HUD에 "게임 끝내기" 버튼을 둔다(T1/T2와 같은 글자). 누르면 지금 점수로 결과를 한 번 보내고 `exit('completed')`. 아직 시작 전이면 score 0.
   - 교사가 끝내면(`onEnd`) "선생님이 게임을 끝냈습니다"를 띄우고 타이머를 멈춘다.
   - word_match의 서버 짝 확인(`submitAnswer`)은 새 SDK에 없다. 짝 판정은 게임 안에서만 한다(원래 로컬 판정 경로와 같다). 보고에 적는다.
4. **점수 순수 함수**
   - `games/<이름>/result.js`(패키지에 들어가도 된다)에 둔다.
   - maxScore 계산과 결과 객체 만들기를 `node --test`로 확인한다.

## 테스트
- `tests/fraction-blitz.test.js`, `tests/word-match.test.js`(T1/T2 테스트 모양):
  - manifest·패키지 통과
  - 인라인 스크립트·`on*=`·외부 주소 없음, `game_sdk.js`·`ClassroomGame` 문자열 없음
  - 점수 함수
  - 브라우저(가짜 실행 화면)
    - `ready`가 오고, 시작 버튼을 누를 수 있고, CSP 위반이나 오류가 없다.
    - "게임 끝내기"로 `result`와 `exit`가 온다.
    - word_match는 테스트에서 모든 짝을 맞춰 자동 결과가 오는지 본다. DOM의 `data-id`로 짝을 찾아 클릭한다.
- `npm test` 전체 통과.

## 완료 조건
- `dist/tg-fraction-blitz-1.0.0.zip`, `dist/tg-word-match-1.0.0.zip`을 만든다. `npm test`가 통과한다.
- 보고에 게임마다 다음을 적는다.
  - zip 크기
  - 결과 점수 정의, fraction_blitz maxScore 근거
  - 옛 동작과 달라진 점(교사 원격 시작, 실명 표시, 서버 짝 확인, 저장 패널)
  - 자동 테스트로 확인하지 못한 경로

## 작업 규칙
- 커밋은 게임마다 하나씩(두 개). 이 카드는 첫 커밋에 넣는다.
- 새 의존성 없음. 무거운 실행은 하나씩.
- 커밋 작성자·커미터: `oswprogram10-tech` / `252700324+oswprogram10-tech@users.noreply.github.com`
  - 환경변수 `GIT_AUTHOR_*`·`GIT_COMMITTER_*`로 준다.
  - 메시지 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 넣는다.
- 푸시·병합·브랜치 전환·`git stash` 금지.
