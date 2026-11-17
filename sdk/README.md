# thinkgrow-game-sdk

게임이 ThinkGrow 앱(실행 셸)과 대화하는 유일한 통로입니다. 의존성 없는 ES 모듈 파일 하나(`thinkgrow-game-sdk.js`)입니다.

- 게임은 이 파일을 **자기 패키지 안에** 넣습니다. `tools/package.js`가 패키지 맨 위에 자동으로 넣으므로 게임 폴더에 복사하지 마세요. CDN에서 불러오지 않습니다.
- `schema/v1/`: 메시지 종류별 JSON 스키마와 `index.json`(방향·응답 여부·필요 권한·상한). 앱 셸이 이 폴더와 `schema/validate.js`를 복사해 가서 같은지 테스트로 확인합니다.
- 버전: `package.json`의 `version`, SDK의 `SDK_VERSION`, `schema/v1/index.json`의 `sdkVersion`이 같아야 합니다(테스트가 확인). 릴리스 태그는 `sdk@<version>`.

사용법·메시지 형식은 저장소 맨 위 README의 "SDK" 절을 보세요.
