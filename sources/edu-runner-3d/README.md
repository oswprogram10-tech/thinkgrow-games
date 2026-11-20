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
- 맵의 정보 칸(제목·설명·학년군·교과·태그·라이선스·복제 허용)은 편집 화면에 보입니다. "공개" 스위치와 저작권 서약 확인(`PublishModal`)은 화면에서 숨겼지만 컴포넌트와 데이터 칸(`isPublic`, `pledge`)은 남겨 두었습니다(나중에 교사끼리 맵을 나누는 단계에서 다시 씁니다). 다른 교사의 공개 맵 목록(`Hub`)도 화면에서만 뺐습니다.
