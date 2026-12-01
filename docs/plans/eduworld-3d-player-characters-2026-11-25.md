# eduworld-3d 플레이어 캐릭터 (2026-11-25)

> 2026-11-30: 캐릭터는 이제 1.65배가 아니라 실제 크기(1배, 키 약 1.4)로 그린다. `eduworld-3d-real-scale-2026-11-30.md`.

학생이 조작하는 캐릭터를 초록 타원·공 머리 모양에서, 뼈대와 동작이 있는 학생 캐릭터 4종으로 바꾼다.

## 1. 결정

- **만드는 도구:** Meshy API.
  - 순서: 글→이미지(컨셉) → 이미지→이미지(아니메풍으로 다시 그리기) → 이미지→3D → 자동 리깅 → 동작.
- **몸은 한 덩어리로 만든다.** 팔·다리를 나눠 붙이지 않는다.
  - Meshy 자동 리깅은 머리·몸통·팔·다리가 다 보이는 몸 전체에서 관절을 찾는다.
  - 파트를 나눈 사례(Unity 모듈형 캐릭터 등)도 같은 뼈대 하나에 묶고, 접합부를 처음부터 같은 규격으로 만들어야 한다.
  - 소품(가방 등)이 필요하면 따로 만들어 뼈에 붙인다. 이번에는 넣지 않았다.
- **화풍:** 사실풍 컨셉은 파스텔 저폴리 마을과 어울리지 않아, 부드러운 아니메풍으로 다시 그렸다 (사용자 결정).
- **학생마다 다르게 보이기:** 학생 id로 4종 중 하나를 고정 배정한다. 다른 학생 머리 위에는 이름표를 붙인다 (사용자 결정).
- **가벼운 화면에서도 캐릭터를 그린다.**
  - 가벼운 화면은 느린 교실 컴퓨터에서 자동으로 켜지므로, 캐릭터를 빼면 대부분의 학생이 새 캐릭터를 보지 못한다.
  - 텍스처는 256px로 줄인다 (glb-loader의 기존 동작).
- **배포:** 게임 패키지에는 GLB를 넣지 않는다 (프로젝트 규칙). 캐릭터는 에셋 팩 `eduworld-library`의 `characters/players/` 경로로 싣는다.
  - 팩에 아직 없거나 불러오기에 실패하면, 이전의 단순한 모양으로 그린다.

## 2. 파일

- 모델: `assets/eduworld-3d/players/ew3d-player-kid1..4-v1.glb`
  - 삼각형 약 1만 2천 개, 뼈 24개, 512px JPEG 텍스처, 약 0.83~0.9MB
  - 동작: `Idle_3`, `Casual_Walk`, `Wave_One_Hand`
- 컨셉 이미지: `assets/eduworld-3d/players/ew3d-player-kid1..4-v1-concept.png`
- 다시 만들기 스크립트:
  - `assets/eduworld-3d/players/tools/meshy_build.py`: 이미지→3D→리깅→동작. 작업 id를 `state.json`에 남겨, 다시 실행하면 이어서 한다.
  - `assets/eduworld-3d/players/tools/shrink_texture.py`: 텍스처를 JPEG로 줄인다.
- 게임 코드:
  - `public/src/avatars.js`: 불러오기, 배정, 동작 전환, 이름표.
  - `glb-loader.js`: 스킨·애니메이션, `cloneScene`/`cloneClip`.
  - `view.js`(바깥), `interior-view.js`(건물 안).

## 3. 에셋 팩에 올리기 (사람이 할 일)

`data/asset-pack.json`에 아래 4개 항목을 먼저 넣어 두었다. 실제 팩(버킷)에도 같은 경로와 바이트로 올려야 게임에서 보인다. 올리기 전까지는 이전 모양으로 보인다.

| 팩 경로 | sha256 | 바이트 |
| --- | --- | --- |
| `characters/players/ew3d-player-kid1-v1.glb` | `ba44638b3ebaa3130a858c0afee9d42b24a6fb292c069f4f314af24f5cf732bb` | 874,372 |
| `characters/players/ew3d-player-kid2-v1.glb` | `d9f0607f212febab8283c6b0f999b2d0cc91768dcc07e08e46a78c977bed72ea` | 833,960 |
| `characters/players/ew3d-player-kid3-v1.glb` | `995e20e05add32e50a1208402f75d641ae5b45260efe8dbb2c7576d70d6e1573` | 904,852 |
| `characters/players/ew3d-player-kid4-v1.glb` | `6c414877a5581a0279ebd4d2e6068c3e05a42e4b623efc405ff50ec2f47cbf56` | 886,460 |

1. 앱 저장소의 라이브러리에 위 GLB를 같은 이름으로 넣는다 (`characters/players/`).
2. `scripts/eduworld_asset_pack.py`로 팩을 다시 만들고, 런북(`docs/game-modules/runbooks/eduworld-asset-pack.md`)대로 버킷에 올린다.
3. 새 빌드의 `asset-pack.json`을 이 게임의 `data/asset-pack.json`으로 복사한다. 위 해시와 같아야 한다.

### 확인한 것 (2026-11-25)

- **아직 올릴 곳이 없다:** 운영 프로젝트 `schoolclassscorecheck`에는 에셋 팩 버킷이 없다.
  - 버킷 6개(app-converter, builds, media, retention-backups, server-game-build, _cloudbuild)를 읽기만 해서 봤다.
  - `media`와 `server-game-build`에도 `packs/`·`blobs/`가 없다.
  - 즉 런북 2·3단계(버킷 만들기, 팩 올리기)가 아직 안 됐다. 지금 운영에서는 캐릭터뿐 아니라 팩의 모든 모델이 불려오지 않는다.
- **팩은 이 클라우드 환경에서 만들 수 있다.**
  - 앱 저장소 사본의 원본 자료 6,070개(실제 GLB, LFS 포인터 아님)로 `scripts/eduworld_asset_pack.py build`를 돌렸다. 30초 걸렸다.
  - 결과가 런북의 측정값과 같다: 고유 조각 6,059개, 압축 후 289,438,138 B, 목록 조각 13개.
  - 함께 나온 `asset-catalog.json`·`asset-pack.json`은 이 게임 저장소의 파일과 바이트까지 같다.
- **캐릭터를 넣은 팩도 만들 수 있다.**
  - 원본을 하드 링크로 복사하고 `characters/players/`에 4개를 더해 build했다: 6,074개(목록 6,031 + files 43), 압축 후 291,800,709 B.
  - 이때 나온 `asset-pack.json`을 그대로 `data/asset-pack.json`으로 넣었다. 항목 순서까지 도구 출력과 같다.
- **`pack.json`은 다시 올리지 않아도 된다.** 실제 런처(`cloud/server_game_assets.js`)는 `pack.json` 목록을 보지 않고, 해시로 `blobs/`에서 받는다.
  - 다만 다음에 팩을 다시 만들 때도 4개가 빠지지 않게, 앱 저장소의 원본 자료(`characters/players/`)에 넣어 두어야 한다.

### 버킷 만들기와 올리기 (2026-11-25, 사용자 승인)

- **버킷:** `gs://schoolclassscorecheck-eduworld-assets`
  - 프로젝트 `schoolclassscorecheck`, `ASIA-NORTHEAST3`, 균일 접근 제어
  - CORS: GET만, `https://schoolclassscorecheck.web.app`과 `https://think-grow-api-hsadavgjkq-uc.a.run.app`
  - `allUsers`에는 `roles/storage.legacyObjectReader`만 준다 (파일 읽기만, 목록은 못 봄). 조직 정책이 막지 않았다.
- **올린 것:** 캐릭터를 넣은 빌드 6,077개를 3분 9초에 올렸다.
  - `blobs/` 6,076개: gzip, `public, max-age=31536000, immutable`, `ifGenerationMatch=0`(덮어쓰지 않음)
  - `packs/eduworld-library/1/pack.json`: 맨 마지막에, 1시간 캐시
  - 사용자의 1시간 토큰을 이 환경의 network secret으로 받아 JSON API로 올렸다.
- **확인:**
  - 팩 도구 `verify`(`pack.json`과 무작위 50개, 해시·헤더·CORS): 실패 0건
  - 토큰 없이(`<버킷>.storage.googleapis.com`) 확인한 결과:
    - 캐릭터 4개 모두 200, 풀었을 때 해시가 같다, 헤더·CORS가 맞다
    - 목록 보기 403, 쓰기 403
- **남은 일 (사람이 할 일):**
  1. 앱 저장소의 `cloud/asset_packs.json`에 아래 내용을 넣고 API를 다시 배포한다. 지금은 `{}`라 게임이 팩을 받지 못한다.
     ```json
     {"eduworld-library": {"base": "https://storage.googleapis.com/schoolclassscorecheck-eduworld-assets", "versions": ["1"]}}
     ```
  2. 프로젝트 예산 알림을 만든다 (런북 5절).
  3. 앱 저장소의 원본 자료에 `characters/players/` 4개를 넣는다. 그래야 다음 팩 빌드에서도 빠지지 않는다.

## 4. Meshy 설정과 비용 (2026-11-25, 남은 크레딧 850)

| 단계 | 설정 | 크레딧 |
| --- | --- | --- |
| 컨셉 (글→이미지) | `nano-banana-pro`, `pose_mode: a-pose` | 9 × 4 |
| 아니메풍 (이미지→이미지) | `nano-banana-pro`, 컨셉 작업을 입력으로 | 9 × 4 |
| 이미지→3D | `model_type: smart-topology`, `meshy-t2.5`, `target_polycount: 12000`, `texture_model: meshy-n1`, `pose_mode: a-pose`, `origin_at: bottom` | 15 × 4 |
| 리깅 | `height_meters`: 1.40 / 1.36 / 1.42 / 1.38 | 5 × 4 |
| 동작 | `action_ids: [243, 30, 290]` (Idle_3, Casual Walk, Wave One Hand) | 9 × 4 |
| 시험 1종 + 서기 동작 후보 6종 | (학생 001 이미지로 시험) | 47 |

기본 `Idle`(0)은 몸을 기울이고 다리를 꼬아서 버렸다. `Idle_3`(243)을 골랐다. 걷기 동작은 제자리 걸음이라(엉덩이 이동 수 cm), 게임이 위치를 옮긴다.

프롬프트:

```
COMMON='a 10-year-old Korean elementary school student, semi-realistic game character, natural child body proportions '
 '(about 6 heads tall, not chibi, not big-headed), friendly natural face with realistic eyes nose and mouth, detailed fabric folds and stitching, '
 'full body visible from head to shoes, front view, centered with space around, standing in A-pose with empty open hands, '
 'soft even studio lighting with no hard shadows, plain white background, single character, no backpack, no props, no text, no logos'
KIDS={
 'kid1':'a boy with short neat black hair, light blue zip-up hoodie over a white t-shirt, blue denim jeans, white sneakers with grey soles',
 'kid2':'a girl with a brown bob haircut and small hair clip, mustard yellow knit cardigan over a white t-shirt, navy blue straight trousers, white sneakers',
 'kid3':'a boy with slightly wavy brown hair, forest green sweatshirt, beige chino trousers, brown and white sneakers',
 'kid4':'a girl with long black hair tied in a single ponytail, light pink windbreaker jacket, grey jogger trousers, light grey sneakers',
}
ANIME='Redraw this exact same child character in a soft anime-inspired stylized game art style: like a cel-shaded anime 3D game character, '
 'clean simplified shapes, smooth soft shading with gentle gradients, slightly larger friendly anime eyes, simplified hair in a few clean locks, '
 'soft warm pastel-leaning colors, natural child proportions (not chibi). Keep the same outfit, the same colors, the same hairstyle and the same A-pose '
 'with empty open hands. Full body from head to shoes, front view, centered, plain white background, even lighting, no shadows on the background, '
 'single character, no props, no backpack, no text, no logos.'
```

## 5. 게임 안 동작

- **크기:** 모델(미터)을 1.65배로 그린다. 이전 모양과 같은 약 2.3 단위 높이다.
- **동작 전환:** 속도 0.3 단위/초를 넘으면 걷기, 아니면 서기로 0.25초 동안 섞어 바꾼다. 걷기 재생 속도는 이동 속도에 맞춘다 (0.6~1.8배).
- **방향:** 이동 방향 `heading`을 따라 부드럽게 돈다 (바깥). 건물 안에서는 `heading` 그대로 돈다.
- **손 흔들기:** 인물과 대화를 시작하면 학생이 그 인물 쪽으로 돌아서 한 번 손을 흔든다.
  - 서버(`server/spaces.cjs`의 `talk`, 노드 없이 시작할 때)가 `heading`을 인물 쪽으로 바꾸고, 학생의 `waves` 횟수를 1 올린다.
  - 그 학생을 보는 모든 화면은 `waves`가 올라가는 것을 보고 손 흔들기를 한 번 재생한다 (`interior-view.js`). 처음 본 값으로는 흔들지 않는다.
  - 대화 중 답을 고르는 것으로는 흔들지 않는다. 다시 처음부터 대화하면 다시 흔든다.
- **검사:**
  - `metrics().characters`: 그린 수, 이름표 수, 걷는 수, 배정.
  - `metrics().interior.characters`: 건물 안 캐릭터 수.
  - 브라우저 테스트가 이 값으로 확인한다.

## 6. 알려진 한계

- 학생들이 붙어 서면 이름표가 겹친다.
- 머리카락(4번의 묶은 머리)에는 뼈가 없어 머리와 함께 움직인다.
- 학생 30명이면 삼각형 약 37만 개와 스킨 계산이 든다. 실제 교실 기기에서는 아직 재지 않았다.
- 손가락 뼈가 없다. 얼굴 표정이 없다.
