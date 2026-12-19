// 파이어베이스 웹 설정값 (공개돼도 되는 값입니다. 비밀번호·비밀키가 아닙니다.)
// 파이어베이스 콘솔 → 프로젝트 설정 → 내 앱(웹) → "SDK 설정 및 구성"의 값을 그대로 붙여 넣습니다.
window.FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

// 카카오·네이버 로그인 설정 (셋 다 공개돼도 되는 값입니다. 비밀값은 로그인 서버 설정에만 넣습니다.)
// 값이 비어 있으면 해당 로그인 단추는 보이지 않습니다.
window.LOGIN_CONFIG = {
  server: "",        // 로그인 서버 주소 (클라우드플레어 워커)
  kakaoRestKey: "",  // 카카오 REST API 키
  naverClientId: ""  // 네이버 Client ID
};
