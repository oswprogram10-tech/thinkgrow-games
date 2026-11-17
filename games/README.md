# games/

게임 하나가 폴더 하나입니다: `games/<id>/`. 폴더 이름은 `manifest.json`의 `id`와 같아야 합니다.

- 지금은 예제 `_example/`(덧셈 다섯 문제)만 있습니다. `_`로 시작하는 폴더는 예제·시험용이라 `--all` 패키징과 릴리스에서 빠지고, 폴더 이름 = id 규칙도 받지 않습니다.
- 브라우저 게임 6개(drawer-sort, shape-clippers, edu-road, colorful-lab, fraction_blitz, word_match)는 단계 T에서 이 폴더로 옮겨 옵니다.

새 게임을 만들 때는 `_example/`을 복사해 시작하세요. 규칙은 저장소 맨 위 README에 있습니다.
