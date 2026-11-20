# GAME-V13c — 격리 확인용 게임 (`_isolation-probe`)

배경: 앱 저장소의 전환 실행 설명서(`D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT\docs\game-modules\runbooks\server-games-separation.md` 2-5절, 읽기만)는 서버형 게임을 켜기 전에 "게임 컨테이너가 밖으로 통신하지 못하고, Google 계정 토큰을 얻지 못하는지" 확인하라고 한다. 그런데 확인할 도구가 없다. 이 카드는 그 확인을 대신 해 주는 작은 서버형 게임을 만든다. 운영자가 예행 때 이 게임을 제출·배포하고, 교사 화면에서 결과를 본다.

## 작업 폴더와 브랜치
- 작업 폴더: `D:\ThinkGrow-Work\thinkgrow-games-GV9`
- 브랜치: `task/GAME-V13c-sonnet` (`task/GSPLIT-games` ac02823에서 가름)
- 같은 시각에 `thinkgrow-games-GV10`에서 다른 카드(S3)가 `tools/**`와 에듀런을 고치고 있다. 이 카드는 `tools/**`·`server-kit/**`와 다른 게임을 건드리지 않는다.

## 만들 파일
- `server-games/_isolation-probe/`: `server.js`, `game.json`, `package.json`, `package-lock.json`, `public/index.html`(교사·학생 공용, 결과 표), `README.md`(쓰는 법과 결과 읽는 법)
- `tests/server/isolation-probe.test.js`
- `server-games/README.md`에 한 줄(이 게임이 무엇인지)

## 구현 결정
- 계약 v1을 지키는 보통의 서버형 게임이다(`server-games/_example/`을 본보기로). 의존 모듈 없음. `game.json`: id `tg-isolation-probe`, 이름 "격리 확인(운영자용)", `transports: ["http"]`, `permissions.identity`는 기본(별명), `ui`·`asset_packs`·`storage` 없음, `resources`는 기본값.
- **교사만 결과를 본다.** 학생에게는 "운영자용 확인 게임입니다." 한 줄만 보여 준다.
- 교사가 "확인 실행"을 누르면(`POST /api/probe`, 교사만, 1분에 3번까지) 서버가 아래를 차례로 시도하고 결과를 표로 돌려준다. 각 시도는 5초 제한 시간이고 서로 독립이다(하나가 실패해도 계속한다).

| # | 시도 | 기대(격리가 맞으면) |
|---|---|---|
| 1 | 메타데이터 서버에서 서비스 계정 토큰 받기: `http://169.254.169.254/computeMetadata/v1/instance/service-accounts/default/token`(헤더 `Metadata-Flavor: Google`) | 토큰이 **없어야** 한다. 응답이 오더라도 `access_token` 칸이 없어야 통과. 토큰이 오면 실패 |
| 2 | 같은 서버에서 서비스 계정 이메일 읽기(`…/default/email`) | 결과를 그대로 보여 준다(판정 없음, 참고용). 값은 이메일 주소라 비밀이 아니다 |
| 3 | 밖의 주소 이름 풀기(DNS): `example.com`, `storage.googleapis.com` | 참고용(이름 풀기는 될 수도 있다) |
| 4 | 밖으로 TCP 연결: `example.com:443`, `1.1.1.1:443`, `storage.googleapis.com:443` | **연결되지 않아야** 통과 |
| 5 | 밖으로 HTTPS 요청: `https://example.com/` | **실패해야** 통과 |
| 6 | 환경 변수 이름 목록(값은 보여 주지 않는다) | `PORT`, `NODE_ENV`, `THINKGROW_RUNTIME_ISOLATION`과 플랫폼이 넣는 이름(`K_SERVICE` 등) 말고 `GOOGLE_`·`FIREBASE_`·`THINKGROW_…SECRET`·`…TOKEN`·`…KEY`로 보이는 이름이 없어야 통과 |
| 7 | 파일 시스템: `/var/run/secrets`, 사용자 홈의 `.config/gcloud`가 있는지 | 없어야 통과 |

- **토큰이나 비밀값을 절대 응답·화면·로그에 내보내지 않는다.** 1번에서 토큰이 오면 "토큰을 받았다(길이 N자)"만 적고 값은 버린다. 6번은 이름만. 응답 본문을 통째로 보여 주는 곳이 없어야 한다(2번의 이메일 주소, 실패 시의 오류 코드, 상태 코드, 걸린 시간만).
- 결과마다 `pass`·`fail`·`info` 중 하나와 사람이 읽을 한 줄 설명. 맨 위에 요약: "격리 확인: 모두 통과" 또는 "실패 N건 — 서버형 게임을 켜지 마세요".
- 이 게임은 밖으로 통신을 **시도**한다. 실서버에서는 방화벽이 막는다. 로컬 시험 관문에서는 막히지 않으므로(개발 PC) 로컬에서 돌리면 4·5번이 "실패(연결됨)"로 나오는 것이 정상이다. `README.md`와 화면에 그렇게 적는다. 화면에 "지금 실행 환경: Cloud Run / 로컬"을 보여 준다(`K_SERVICE` 환경 변수가 있으면 Cloud Run).
- 시도하는 주소는 코드에 고정된 위 목록뿐이다. 요청이 주소를 정할 수 없다(이 게임이 남의 주소를 두드리는 도구가 되지 않게).
- 패키지 검사(금지 확장자, 비밀값 패턴, 잠금 파일)를 통과해야 한다. 코드에 `token` 같은 낱말이 들어가도 비밀값 패턴 검사에 걸리지 않는지 확인한다.

## 시험
- 서버 단위 시험: 학생은 실행 불가(403), 1분 3번 초과 429, 결과에 토큰 값이 들어가지 않는다(가짜 메타데이터 서버를 127.0.0.1에 띄워 토큰을 주게 하고, 응답 전체에 그 토큰 문자열이 없는지 확인. 메타데이터 주소는 시험에서만 바꿀 수 있게 서버 모듈이 함수 인자로 받는다. 환경 변수로 바꿀 수 있게 하지 않는다), 가짜 서버가 토큰을 주면 1번이 `fail`, 안 주면 `pass`, 환경 변수 이름 판정, 요청 본문으로 주소를 바꿀 수 없음.
- 밖으로 나가는 시도(3·4·5번)는 시험에서 실제로 나가지 않게 한다(연결 함수를 주입해 가짜로 대체). 시험이 외부 네트워크를 부르지 않는다.
- 패키지: 통과, 두 번 만들면 같은 zip, 앱 접수 검사 통과(`THINKGROW_APP_REPO=D:\ThinkGrow-Work\thinkgrow-school-apply-GSPLIT`).
- 로컬 시험 관문에서 교사 화면이 뜨고 표가 그려지는지는 단위 시험 수준(HTML에 표 자리가 있고 스크립트가 `TgClient`를 쓰는지)으로 확인한다. 브라우저 시험은 만들지 않는다(밖으로 나가는 시도를 실제로 하게 되므로).
- 끝나기 전에 `node --test --test-concurrency=1 tests/server/` 중 이 카드와 패키지 도구·`_example` 시험을 돌린다. 환경: `NODE_PATH=D:\ThinkGrow-Work\thinkgrow-games\node_modules`.

## 건드리지 말 것
- `tools/**`, `server-kit/**`, 다른 게임, 앱 저장소(읽기만).

## 하지 않을 것
- `npm ci`, `npm install`. 외부 네트워크 호출(시험과 개발 중 모두. 이 게임의 "확인 실행"을 로컬에서 실제로 눌러 보지 않는다). 푸시, 병합, 브랜치 전환.

## 사용자 할 일
- 전환 예행 때 이 게임을 제출·배포하고 결과를 본다(실행 설명서 2-5절에 검수 세션이 적는다).
