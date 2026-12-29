// 파이어베이스 웹 설정값 (공개돼도 되는 값입니다. 비밀번호·비밀키가 아닙니다.)
// 파이어베이스 콘솔 → 프로젝트 설정 → 내 앱(웹) → "SDK 설정 및 구성"의 값을 그대로 붙여 넣습니다.
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyADSqkwyOTo7ImHTwu4xG2utfc63Eg5ymQ",
  authDomain: "geunhyuk-4271a.firebaseapp.com",
  projectId: "geunhyuk-4271a",
  storageBucket: "geunhyuk-4271a.firebasestorage.app",
  messagingSenderId: "460093580833",
  appId: "1:460093580833:web:fa0670c91ca0e82d692560"
};

// 앱 체크(App Check): 자동 스크립트·도배를 막기 위해 접속이 사람에 의한 것인지 확인합니다.
// 파이어바스 콘솔 → 앱 체크 → 웹 앱을 등록하고 받은 reCAPTCHA 사이트 키(공개 값)를 siteKey에 붙여 넣으면 바로 켜집니다.
// 비어 있으면 아무것도 하지 않습니다(지금처럼 꺼 둔 상태).
// 앱 체크를 실제로 강제(enforcement)하기 전에 콘솔 → 앱 체크 → 요청 수(수락·거부)에서 이 앱의 요청이 통과하는지 먼저 확인하세요.
window.APP_CHECK_CONFIG = {
  siteKey: "",          // 예: "6Lc..." (reCAPTCHA Enterprise 사이트 키)
  enterprise: true,     // false이면 reCAPTCHA v3 키를 씁니다
  debug: false          // true이면 localhost·127.0.0.1에서만 디버그 토큰을 씁니다
};

// 카카오·네이버 로그인 설정 (셋 다 공개돼도 되는 값입니다. 비밀값은 로그인 서버 설정에만 넣습니다.)
// 값이 비어 있으면 해당 로그인 단추는 보이지 않습니다.
window.LOGIN_CONFIG = {
  server: "",        // 로그인 서버 주소 (클라우드플레어 워커)
  kakaoRestKey: "",  // 카카오 REST API 키
  naverClientId: ""  // 네이버 Client ID
};

// 카카오 지도·주소 검색용 자바스크립트 키 (공개돼도 되는 값, 등록한 주소에서만 동작)
window.KAKAO_JS_KEY = 'f76fb4e8294a95081072a0d2f6f9ad67';

// 카카오 길찾기(자동차)용 REST 키. worker/wrangler.jsonc에 있는 것과 같은 공개 값이고, 유료 사용은 켜져 있지 않습니다.
window.KAKAO_NAVI_KEY = '32755456bee439fe9f6bc7dd88489946';
