# edu-runner-3d 교사 화면 소스

서버 게임 `server-games/tg-edu-runner-3d/`의 **교사 화면**(React + TypeScript + Tailwind)의 소스입니다. 빌드 결과는 `server-games/tg-edu-runner-3d/public/teacher/`에 나오고 **커밋합니다**(게임을 패키지할 때 빌드를 돌리지 않습니다).

학생 화면(`play.html`, `js/game.js`, `js/game-rules.js`)은 빌드 없이 도는 파일이라 `server-games/tg-edu-runner-3d/public/` 안에서 직접 고칩니다. 이 폴더에는 없습니다. 브라우저형 게임용 `tools/build-source.js`는 쓰지 않습니다.

## 빌드하는 법

```bash
cd sources/edu-runner-3d
npm ci --ignore-scripts      # 설치 스크립트는 돌리지 않습니다
npm run build                # tsc(형 검사) 후 vite build -> ../../server-games/tg-edu-runner-3d/public/teacher/
```

- 소스를 고쳤으면 빌드한 뒤 `public/teacher/`의 변경까지 함께 커밋합니다(`assets/` 파일 이름은 내용 해시라 바뀝니다).
- 새 의존 모듈을 더하지 않습니다. 더하면 `package-lock.json`의 `resolved`가 모두 `https://registry.npmjs.org/`인지 확인합니다.
- `three`는 이 화면이 쓰지 않습니다. 학생 화면이 읽는 `three.module.js`·`three.core.js`·`LICENSE`를 `node_modules/three/build/`에서 `server-games/tg-edu-runner-3d/public/vendor/three/`로 복사해 가는 원본(버전 고정)으로만 둡니다.

## 화면이 지키는 것

- 신원은 게이트웨이가 정합니다. 로그인·가입·방 코드·QR·접속 주소 안내가 없습니다.
- 주소는 `window.TgClient`(`tg-client.js`, 서버가 `/tg-client.js`로 내어 줌)를 거칩니다. Socket.IO도 `TgClient.url('socket.io')` 경로로 붙고 `transports: ['websocket', 'polling']`, `tryAllTransports: true`입니다.
- 쿠키·`localStorage`·`confirm`·`window.open`·클립보드를 쓰지 않습니다(샌드박스에서 막힙니다). 확인은 화면 안 확인 창, 맵 연습은 같은 화면에서 `play.html?map=...`으로 갑니다.
- 맵의 정보 칸(제목·설명·학년군·교과·태그·라이선스·복제 허용)은 편집 화면에 보입니다. 저장은 항상 비공개(`isPublic: false`)이고, 공개 스위치·공유 코드·서버의 공개 맵 목록은 없습니다.
- **나눔**(앱의 게임 자료 나눔, GAME-S3): `window.ThinkgrowGame.library`가 있고 `kinds`에 `question_set`이 있을 때만 "나눔"·"내 나눔" 탭과 "나눔에 올리기" 버튼이 보입니다(없으면 나눔 없는 화면). `teacher/Share.tsx`: 나눔 탭(검색·학년군·교과·더 보기, 자세히 보기에서 문항 미리보기·가져오기·신고), 올리기 창(두 확인 칸), 내 나눔(철회). 올릴 때는 `GET api/maps/:id/export`, 가져올 때는 `POST api/maps/import`를 부릅니다. 다른 교사가 쓴 글은 React 텍스트로만 넣고 `dangerouslySetInnerHTML`을 쓰지 않습니다. 학년군·교과는 앱 목록(`lib.ts`의 `SHARE_GRADES`·`SHARE_SUBJECTS`)에 없는 값(`전학년`·`기타`)이면 빈 값으로 보냅니다.
