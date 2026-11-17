# GAME-T2 — 나머지 정적 게임 3개(shape-clippers, edu-road, colorful-lab)를 게임 저장소 패키지로

관련 계획: 앱 저장소 `docs/game-modules/game-platform-plan-2026-11-15.md` 7장 T 2번.
앞 작업: GAME-T1(drawer-sort를 `tg-drawer-sort`로 옮김). **T1이 만든 구조와 코드를 그대로 따른다.**
- `sources/<이름>/` 소스, `games/<이름>/` 빌드본, `tools/build-source.js`, `sources/drawer-sort/src/thinkgrow.ts`(SDK 연결), `src/result.js`(점수 순수 함수), `EndNotice`(화면 안 안내), `tests/drawer-sort.test.js`.

원본 소스(읽기만): 앱 저장소 `D:\ThinkGrow-Work\thinkgrow-school-apply\게임_서버\source_games\<이름>\`.
앱 저장소는 이 카드에서 고치지 않는다. 앱 쪽 확인은 T1이 만든 `tests/test_game_package_e2e.py`와 `tests/run_game_package_browser.js`로 Opus가 한다.

## 게임별로 확인한 것 (코드로 확인함)
| 게임 | 스택 | 외부 주소 | sandbox에서 깨지는 것 | 진행 단위 |
|---|---|---|---|---|
| shape-clippers | React 19, Vite 6, `base: './'` | Google Fonts 3줄 | `App.tsx`가 `localStorage`로 깬 스테이지를 저장. `SandboxSimulator.tsx` 123행 `alert` | `STAGES`, `completedStages`(Set) |
| edu-road | React 19, Vite 8, `base: './'` | 없음(확인 필요) | 확인 필요 | `stages.ts`의 단계, `clear_condition.target_score`, `LearningReportModal` |
| colorful-lab | React 19, Vite 8, `base: './'` | Google Fonts 3줄 | 확인 필요 | `chapters.ts`의 단계, `CanvasRenderer.tsx` 228행 근처 클리어 판정 |

`localStorage`·`sessionStorage`·`indexedDB`·`alert`·`confirm`·`prompt`·`window.open`·`fetch`·외부 주소를 세 게임 모두 다시 grep해서 처리한다.

## 범위 밖
- 앱 저장소 전부(원본 소스·`/play/**`·`BUILTIN_GAMES` 포함), drawer-sort, fraction_blitz, word_match.
- SDK(`sdk/`), 패키저 규칙(T1에서 바꾼 폴더 이름 규칙 외 추가 변경 금지; 꼭 필요하면 보고).
- 게임 내용·난이도·디자인 변경(아래 SDK 맞추기에 필요한 최소 변경만).

## 구현 결정 (게임마다 같은 방식)
1. **옮기기**: `sources/<이름>/`에 원본 복사(`node_modules`, `dist`, `.bat`, 개인 메모성 파일 제외; `package-lock.json` 포함). `games/<이름>/manifest.json`:
   - id `tg-<이름>`, version `1.0.0`, entry `index.html`, sdk `"1"`, permissions `["result","progress"]`, author `ThinkGrow`
   - name·description·category는 앱 `서버/installed_modules/<이름>/manifest.json`에서 가져온다
2. **CSP 맞추기**
   - Google Fonts 링크를 지운다. Tailwind나 CSS 글꼴 목록 끝에 `"Malgun Gothic"`, `"Apple SD Gothic Neo"`, `sans-serif`가 없으면 더한다.
   - `alert`/`confirm`은 화면 안 안내로 바꾼다. 게임에 이미 있는 토스트나 모달을 쓰거나, 작은 컴포넌트를 둔다.
   - `localStorage` 같은 저장소는 try/catch로 감싸 sandbox에서 예외 없이 메모리로만 동작하게 한다. 이어 하기 저장(SDK save)은 이번에 하지 않는다.
3. **SDK 연결**
   - T1의 `thinkgrow.ts`를 각 게임 `src/`에 복사한다. 게임별 차이가 없으면 그대로 둔다.
   - `result.js`는 게임에 맞게 쓴다.
     - 단계에 별이 없으면 score = 깬 단계 수, maxScore = 전체 단계 수.
     - correct = 깬 단계 수, total = 전체 단계 수.
     - 게임에 단계별 점수나 별이 있으면 그것을 합해도 된다. 그때는 보고에 적는다.
   - 학생 실행(`mode==='play'`)일 때
     - 첫 화면을 바로 플레이할 수 있는 화면(첫 단계)으로 둔다.
     - 교사용·편집용 화면이 있으면 숨긴다.
     - HUD에 같은 글자 "게임 끝내기" 버튼을 둔다. 앱 브라우저 확인이 이 글자로 누른다.
   - 단계를 처음 깰 때 `progress`를 보낸다. 모든 단계를 깨면 마지막 클리어 화면이나 모달을 닫은 뒤 결과를 자동으로 한 번 보낸다. 실패하면 "다시 보내기".
   - SDK가 없으면(셸 없음) 지금 동작 그대로 둔다.
4. **빌드**
   - `npm run build:source -- <이름>`으로 `games/<이름>/`을 만든다.
   - `npm run package -- games/<이름>`가 통과해야 한다. 경고는 T1처럼 번들 안 문자열 때문인 `connect-src` 경고만 허용한다.
   - 빌드가 Node 22.2에서 안 되면(예: Vite 8의 요구 버전) 보고하고, 그 게임 package.json의 Vite 메이저를 바꾸지 말고 Opus에게 묻는다.

## 테스트
- 게임마다 T1처럼 둔다.
  - `tests/<이름>.test.js`: manifest·패키지·인라인·외부 주소·SDK 파일 포함.
  - 점수 함수 단위 테스트(`sources/<이름>/tests/result.test.mjs`).
  - 브라우저 테스트(가짜 실행 화면):
    - `ready`가 오고, 학생 실행 첫 화면에 교사용 문구가 없다.
    - CSP 위반이나 페이지 오류가 없다.
    - "게임 끝내기"를 누르면 `result`(score 0)와 `exit`가 온다.
- `npm test` 전체가 통과해야 한다.

## 완료 조건
- 세 게임 모두 `dist/tg-<이름>-1.0.0.zip`을 만든다. `npm test`가 통과한다.
- 보고에 게임마다 다음을 적는다.
  - 빌드본·zip 크기
  - 결과 점수 정의
  - 바꾼 sandbox 대응(저장소, `alert` 등)
  - 지금 앱 화면과 달라진 점
  - 자동 테스트로 확인하지 못한 경로

## 작업 규칙
- 커밋은 게임마다 하나씩, 세 개로 나눈다(옮기기, CSP, SDK, 테스트, 빌드본 포함). 이 카드 파일은 첫 커밋에 넣는다.
- `npm ci`/`npm run build`에 필요한 npm 설치는 해도 된다. 새 의존성은 더하지 않는다. 무거운 실행(빌드, 브라우저 테스트)은 하나씩 돌린다.
- 커밋 작성자·커미터: `oswprogram10-tech` / `252700324+oswprogram10-tech@users.noreply.github.com`
  - 환경변수 `GIT_AUTHOR_*`·`GIT_COMMITTER_*`로 준다.
  - 메시지 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 넣는다.
- 푸시·병합·브랜치 전환·`git stash` 금지.
