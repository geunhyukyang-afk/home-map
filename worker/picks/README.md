# 추천 맛집 켜는 차례

지금은 모두 꺼져 있다. 아래는 근혁 님이 허락한 뒤에만, 이 차례로 한다.

1. 개인정보 안내와 약관의 고친 글을 공개한다.
2. `node tools/rules-sim/with-picks.js`로 만든 글을 `app/firestore.rules`에 넣고 게시한다(앞서 그 글로 `PICKS=1 node tools/rules-sim/run.js`가 모두 통과해야 한다).
3. 이 서버를 올린다. 로그인 서버와 같은 비밀값(`SA_EMAIL`, `SA_KEY`)을 쓴다. 무료 한도 안에서 하루 한 번 돈다.
4. `app/priv/core.js`의 `PICKON`을 `true`로 바꿔 올린다.

끌 때는 `PICKON`을 `false`로 바꾼다. 이미 올린 추천까지 가리려면 규칙의 `picks` 읽기를 막는다.
