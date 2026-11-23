# edu-runner-3d 교사 화면 소스

서버 게임 `server-games/tg-edu-runner-3d/`의 **교사 화면**(React + TypeScript + Tailwind)의 소스입니다. 빌드 결과는 `server-games/tg-edu-runner-3d/public/teacher/`에 나오고 **커밋합니다**(게임을 패키지할 때 빌드를 돌리지 않습니다).

학생 화면(`play.html`, `js/game.js`, `js/game-rules.js`)은 빌드 없이 도는 파일이라 `server-games/tg-edu-runner-3d/public/` 안에서 직접 고칩니다. 이 폴더에는 없습니다. 브라우저형 게임용 `tools/build-source.js`는 쓰지 않습니다.

## 빌드하는 법

```bash
cd sources/edu-runner-3d
npm ci --ignore-scripts      # 설치 스크립트는 돌리지 않습니다
npm run build                # tsc(형 검사) 후 vite build -> ../../server-games/tg-edu-runner-3d/public/teacher/
npm run build:three          # 학생 화면용 three.js 일부 -> ../../server-games/tg-edu-runner-3d/public/vendor/three/three.lite.js
npm run build:models         # 3D 모델(models/, Kenney CC0) -> ../../server-games/tg-edu-runner-3d/public/js/models.js
```

- 소스를 고쳤으면 빌드한 뒤 `public/teacher/`의 변경까지 함께 커밋합니다(`assets/` 파일 이름은 내용 해시라 바뀝니다).
- 새 의존 모듈을 더하지 않습니다. 더하면 `package-lock.json`의 `resolved`가 모두 `https://registry.npmjs.org/`인지 확인합니다.
- `three`는 이 화면(교사 화면)이 쓰지 않습니다. 학생 화면이 읽는 three.js는 `npm run build:three`로 만듭니다: `three-lite/entry.js`에 적은 것만 묶어(트리 셰이킹) `server-games/tg-edu-runner-3d/public/vendor/three/three.lite.js`로 냅니다(커밋함, 약 540KB, 전체 라이브러리 2.1MB 대신). 학생 화면(`public/js/game.js`)이 three의 새 클래스를 쓰면 `entry.js`에 이름을 더하고 다시 빌드합니다.
- 3D 모델은 `models/`의 Kenney CC0 GLB입니다(출처·커밋은 `models/CREDITS.md`). `npm run build:models`(`tools/build-models.mjs`)가 팔레트 색을 정점 색으로 굽고, 게임 크기로 맞추고, 외곽선용 매끈한 법선을 더해 `public/js/models.js`(약 90KB, 커밋함)로 냅니다. 게임은 실행 중에 모델이나 이미지를 받지 않습니다(샌드박스 프레임). 모델을 더하려면 GLB와 그 키트의 `colormap.png`를 `models/<키트>/`에 넣고 `tools/build-models.mjs`의 `MODELS`에 크기와 함께 적습니다.

## 화면이 지키는 것

- 신원은 게이트웨이가 정합니다. 로그인·가입·방 코드·QR·접속 주소 안내가 없습니다.
- 주소는 `window.TgClient`(`tg-client.js`, 서버가 `/tg-client.js`로 내어 줌)를 거칩니다. Socket.IO도 `TgClient.url('socket.io')` 경로로 붙고 `transports: ['websocket', 'polling']`, `tryAllTransports: true`입니다.
- 쿠키·`localStorage`·`confirm`·`window.open`·클립보드를 쓰지 않습니다(샌드박스에서 막힙니다). 확인은 화면 안 확인 창, 맵 연습은 같은 화면에서 `play.html?map=...`으로 갑니다.
- 맵의 정보 칸(제목·설명·학년군·교과·태그·라이선스·복제 허용)은 편집 화면에 보입니다. 저장은 항상 비공개(`isPublic: false`)이고, 공개 스위치·공유 코드·서버의 공개 맵 목록은 없습니다.
- **나눔**(앱의 게임 자료 나눔, GAME-S3): `window.ThinkgrowGame.library`가 있고 `kinds`에 `question_set`이 있을 때만 "나눔"·"내 나눔" 탭과 "나눔에 올리기" 버튼이 보입니다(없으면 나눔 없는 화면). `teacher/Share.tsx`: 나눔 탭(검색·학년군·교과·더 보기, 자세히 보기에서 문항 미리보기·가져오기·신고), 올리기 창(두 확인 칸), 내 나눔(철회). 올릴 때는 `GET api/maps/:id/export`, 가져올 때는 `POST api/maps/import`를 부릅니다. 다른 교사가 쓴 글은 React 텍스트로만 넣고 `dangerouslySetInnerHTML`을 쓰지 않습니다. 학년군·교과는 앱 목록(`lib.ts`의 `SHARE_GRADES`·`SHARE_SUBJECTS`)에 없는 값(`전학년`·`기타`)이면 빈 값으로 보냅니다.

## 규칙과 결과 (2026-11-21 분석 반영)

- 점수·하트·콤보·실드·탈락·정답은 `public/js/game-rules.js` 한 곳이 정합니다. 수업에서는 서버가, 연습에서는 학생 화면이 같은 함수를 돌립니다(`localAnswer`). 학생 화면은 그리고 소리 낼 뿐 숫자를 따로 계산하지 않습니다.
- 정답은 게이트를 지나기 전에는 학생 화면에 가지 않습니다. 게이트 응답에 그 문항의 정답(`reveal`), 힌트가 켜졌을 때 틀린 쪽(`progress.hintWrong`), 달리기가 끝나면 모든 정답(`progress.review`)이 옵니다.
- 가운데 길로 게이트를 지나면 무응답(`choice: null`, 오답으로 셈)입니다. 대기실의 「✋ 준비됐어요」를 눌러야 키보드가 게임 화면으로 옵니다(교사 대기실에 준비 표시).
- 끝낸 수업은 학급마다 최근 20개가 학생별 응답과 함께 남습니다(`GET /api/history`, `GET·DELETE /api/history/:id`, 교사 화면 「지난 수업 결과」).
- 같은 학급의 교사는 학급의 맵을 모두 봅니다(고치기·지우기는 만든 사람만). 다른 학급으로는 파일 내보내기/가져오기(`GET /api/maps/:id/export`, `POST /api/maps/import`).
- 문항 글이 길면 자르지 않고 거부합니다(지문·해설 200자, 제목 60자, 설명 300자). 문항당 시간 5~30초, 「뒤쫓는 골렘」 켜기/끄기(`rules.chaser`).
- 모드(맵 규칙): `rules.waitAtGate` 「멈춰서 고르기」 — 게이트 14m 앞에서 멈추고 O/X를 골라야 다시 달림(학생 화면만 다름, 서버 검사는 같음). `rules.keepGoing` 「끝까지 풀기」 — 하트가 0이 되어도 탈락하지 않고(`progress.out`) 답은 계속 기록, 점수·하트만 멈춤. 둘 다 없으면 꺼짐(예전 맵은 예전대로).
