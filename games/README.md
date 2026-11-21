# games/

게임 하나가 폴더 하나입니다: `games/<폴더>/`. 폴더 이름은 `manifest.json`의 `id`와 같거나, id가 `tg-<폴더 이름의 _를 -로 바꾼 것>`이어야 합니다(앱에서 옮겨 온 게임용, 예: `fraction_blitz` → `tg-fraction-blitz`).

- 예제 `_example/`(덧셈 다섯 문제): `_`로 시작하는 폴더는 예제·시험용이라 `--all` 패키징과 릴리스에서 빠지고, 폴더 이름 규칙도 받지 않습니다.
- 앱에서 옮겨 온 브라우저 게임 6개(단계 T). 모두 새 SDK로 결과·진행도를 보내고, 학생 실행 화면에 "게임 끝내기" 버튼이 있습니다.

| 폴더 | id | 소스 | 결과 점수 |
|---|---|---|---|
| `drawer-sort/` | `tg-drawer-sort` | `sources/drawer-sort/` (React+Vite) | 별 합, 최대 2 × 단계 수 |
| `shape-clippers/` | `tg-shape-clippers` | `sources/shape-clippers/` (React+Vite) | 깬 단계 수 / 14 |
| `edu-road/` | `tg-edu-road` | `sources/edu-road/` (React+Vite) | 깬 미션 단계 수 / 4 (교사가 `config.stages`로 고르면 그 수) |
| `colorful-lab/` | `tg-colorful-lab` | `sources/colorful-lab/` (React+Vite) | 깬 단계 수 / 12 |
| `fraction_blitz/` | `tg-fraction-blitz` | 이 폴더 그대로(빌드 없음) | 30초 점수 / 3630 |
| `word_match/` | `tg-word-match` | 이 폴더 그대로(빌드 없음) | 25 × 맞춘 짝 / 100 |

`sources/`가 있는 게임은 `npm run build:source -- <폴더>`로 다시 빌드해 이 폴더를 갱신합니다(빌드본도 커밋합니다).

새 게임을 만들 때는 `_example/`을 복사해 시작하세요. 규칙은 저장소 맨 위 README에 있습니다.
