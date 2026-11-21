# games/

게임 하나가 폴더 하나입니다: `games/<폴더>/`. 폴더 이름은 `manifest.json`의 `id`와 같거나, id가 `tg-<폴더 이름의 _를 -로 바꾼 것>`이어야 합니다(앱에서 옮겨 온 게임용, 예: `fraction_blitz` → `tg-fraction-blitz`).

- 예제 `_example/`(덧셈 다섯 문제): `_`로 시작하는 폴더는 예제·시험용이라 `--all` 패키징과 릴리스에서 빠지고, 폴더 이름 규칙도 받지 않습니다.
- 앱에서 옮겨 온 브라우저 게임 6개(단계 T). 모두 새 SDK로 결과·진행도를 보내고, 학생 실행 화면에 "게임 끝내기" 버튼이 있습니다.

| 폴더 | id | 소스 | 결과 점수 |
|---|---|---|---|
| `drawer-sort/` | `tg-drawer-sort` | `sources/drawer-sort/` (React+Vite) | 별 합, 최대 2 × 단계 수 |
| `shape-clippers/` | `tg-shape-clippers` | `sources/shape-clippers/` (React+Vite) | 깬 단계 수 / 14 |
| `edu-road/` | `tg-edu-road` | `sources/edu-road/` (React+Vite) | 깬 미션 단계 수 / 4 |
| `colorful-lab/` | `tg-colorful-lab` | `sources/colorful-lab/` (React+Vite) | 깬 단계 수 / 12 |
| `fraction_blitz/` | `tg-fraction-blitz` | 이 폴더 그대로(빌드 없음) | 30초 점수 / 3630 |
| `word_match/` | `tg-word-match` | 이 폴더 그대로(빌드 없음) | 25 × 맞춘 짝 − 10 × 틀린 횟수(0 이상) / 25 × 짝 수(기본 6쌍 = 150) |

`sources/`가 있는 게임은 `npm run build:source -- <폴더>`로 다시 빌드해 이 폴더를 갱신합니다(빌드본도 커밋합니다).

새 게임을 만들 때는 `_example/`을 복사해 시작하세요. 규칙은 저장소 맨 위 README에 있습니다.

### word_match 교사 설정

시작 정보의 `config`로 낱말 묶음과 짝 수를 고릅니다. 잘못된 값은 무시하고 기본값을 씁니다(`games/word_match/words.js`의 `readConfig`).

| 키 | 값 | 기본 |
|---|---|---|
| `set` | `g12`(1~2학년), `g34`(3~4학년), `g56`(5~6학년) | `g34` |
| `grade` | 1~6. `set`이 없을 때 그 학년군 묶음 | - |
| `pairs` | 한 판의 짝 수 3~8 | 6 |

묶음마다 10쌍이 있고 판마다 그중에서 무작위로 뽑습니다. 뜻 문장에는 그 낱말이 들어가지 않습니다(시험이 확인). 낱말은 초안이라 선생님 검토가 필요합니다.


### word_match 교사 문항 모드 (권한 `content`, SDK 1.1.0)

교사가 방을 열 때 앱에서 문항 세트를 고르면, 게임은 `sdk.loadContent()`로 그 세트를 받습니다(정답 없음). 세트의 연결형 문항 하나가 한 판이고, 판을 차례로 진행합니다. 두 카드가 짝인지는 `sdk.checkAnswer()`로 앱 서버가 판정합니다. 점수 공식은 기본 모드와 같고(짝당 25점, 틀리면 10점 감점), 전체 짝 수는 문항마다 받은 `pairCount`의 합입니다. 세트가 없거나 앱 밖이면 위의 기본 낱말 묶음으로 돕니다. 짝 판정에 응답이 없으면 감점 없이 다시 고르게 합니다.

가짜 실행 화면에서는 `npm run dev -- games/word_match --content set.json`으로 시험합니다(형식은 `tools/dev-shell/shell-core.js`의 `options.content`).
