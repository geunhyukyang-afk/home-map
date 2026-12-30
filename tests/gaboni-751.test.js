require('./_page');
// v105.753 가보니 정식 등록 사전점검: 서버 규칙 보강 · 44조의2 안내 연결 · App Check 코드 준비 · 매니페스트
// 실행: node --test tests/gaboni-751.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '../app', f), 'utf8');
const root = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = require('./_full.js')();
const sw = R('sw.js'), core = R('core.js'), pc = R('priv/core.js'), hidx = R('index.html'),
  rules = R('firestore.rules'), feed = R('open-feed.js'), pv = R('privacy.html'), cfg = R('firebase-config.js');

test('판 번호 v105.965 (index.html · sw.js · core.js · priv/core.js 일치)', () => {
  const v = (sw.match(/const V='([^']+)'/) || [])[1];
  A.ok(/^v105\.965\.[0-9a-f]{12}$/.test(v), v);
  A.ok(hidx.includes('<meta name="hc-release" content="' + v + '">'));
  A.ok(core.includes("const installed='" + v + "'"));
  A.ok(pc.includes("const BUILD='v105.965'"));
});

test('서버 규칙: 문의는 본인 계정·접수 상태로만, 신고는 있는 글에만 남긴다', () => {
  const rep = rules.slice(rules.indexOf('match /reports/{r}'), rules.indexOf('match /blocked/{uid}'));
  A.ok(rep.includes("request.resource.data.get('uid', request.auth.uid) == request.auth.uid"), '문의 uid 사칭 차단');
  A.ok(rep.includes("request.resource.data.get('st', 'wait') == 'wait'"), '처리된 척하기 차단');
  A.ok(rep.includes("request.resource.data.get('ev', '') == 'quit'"), '탈퇴 기록은 그대로');
  const fl = rules.slice(rules.indexOf('match /flags/{id}'), rules.indexOf('match /follows/{id}'));
  A.ok(fl.includes('exists(/databases/$(database)/documents/posts/$(request.resource.data.post))'), '없는 글에 신고 문서를 만들지 못한다');
  // 44조의2 임시조치: 신고(now)와 글 가림은 한 묶음에서만, 되돌리기는 관리자·신고 권한만
  const posts = rules.slice(rules.indexOf('match /posts/{id}'), rules.indexOf('match /postpics/{id}'));
  A.ok(posts.includes("getAfter(/databases/$(database)/documents/flags/$(id + '_' + request.auth.uid)).data.k == 'now'"));
  A.ok(posts.includes("(adm() || has('reports')) && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['on', 'uo', 'pk'])"));
  A.ok(rules.includes('match /private/{uid}/{sub=**}') && rules.includes('allow read, write: if me() && request.auth.uid == uid;'), '나만 보는 자료');
  // 문법: 버전·서비스 선언, 중괄호 짝
  A.match(rules, /rules_version = '2';/);
  A.match(rules, /service cloud\.firestore \{/);
  const code = rules.replace(/\/\/.*$/gm, '');
  A.equal((code.match(/\{/g) || []).length, (code.match(/\}/g) || []).length, '중괄호 짝');
});

test('44조의2: 푸터·약관·신고 창·개인정보 안내에 삭제·임시조치 요청 절차가 이어진다', () => {
  const ftr = hidx.slice(hidx.indexOf('<footer class="ftr">'), hidx.indexOf('</footer>'));
  for (const t of ['이용 안내', '개인정보 처리 안내', '이용약관', '광고·제휴', '게시글 삭제·임시조치 요청']) A.ok(ftr.includes('<summary>' + t + '</summary>'), t);
  A.ok(ftr.includes('정보통신망법 제44조의2'));
  A.ok(ftr.includes('··· → 신고'), '앱 안 신고 길');
  A.ok(ftr.includes('mailto:geunhyukyang@gmail.com?subject='), '로그인하지 않아도 되는 메일 길');
  A.ok(ftr.includes('30일 이내'));
  A.ok(ftr.includes('다시 보이게 해 달라고'));
  A.ok(ftr.includes('href="privacy.html"') && ftr.includes('href="delete.html"'), '개인정보 안내·계정 삭제 페이지로 가는 길');
  // 약관에 절차 조항
  A.ok(core.includes('<b>제13조 게시글 삭제·임시조치 요청</b>'));
  // 약관은 한 벌이고(core.js), 새 약관의 제7조에도 절차가 있다. 푸터의 이용약관은 같은 글을 보인다.
  A.ok(core.includes('<b>제7조 삭제와 임시조치</b> 권리를 침해당한 사람은 신고, 문의 또는 메일로 삭제를 요청할 수 있습니다.'));
  A.ok(ftr.includes('<div id="terms-text"></div>'));
  A.ok(core.includes('개인정보 보호책임자 메일로 침해 사실을 소명해'));
  // 신고 창: 바로 가려짐·30일·올린 사람의 이의 안내
  A.ok(feed.includes('개인정보나 몸이 드러난 사진·글은 바로 가려져요'));
  A.ok(feed.includes('가린 글은 30일까지 가려 둔 뒤 확인해서 지우거나 다시 보이게 해요'));
  A.ok(feed.includes('올린 사람은 문의로 다시 보이게 해 달라고 할 수 있어요'));
  A.ok(feed.includes("['now','내 사진이나 얼굴을 허락 없이 사용']"), '권리침해 신고 사유');
  // 개인정보 안내 페이지에도 같은 절차
  A.ok(pv.includes('<h2>게시글 권리침해 요청</h2>') && pv.includes('제44조의2'));
  A.ok(pv.includes('<a href="delete.html">'));
});

test('App Check: 키를 넣었을 때만 켜지고, 없으면 아무것도 하지 않는다', () => {
  A.ok(hidx.includes('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check-compat.js'));
  A.ok(hidx.includes("['app','auth','firestore','app-check'].map(k=>'https://www.gstatic.com/firebasejs/10.12.2/firebase-'+k+'-compat.js').concat('firebase-config.js')"), '설정·본 코드보다 먼저');
  A.ok(core.includes("if(ac.siteKey&&typeof firebase.appCheck==='function')"), '키가 있을 때만');
  A.ok(core.includes('firebase.appCheck().activate(new AC(ac.siteKey),true)'));
  A.ok(core.indexOf('firebase.appCheck().activate') < core.indexOf('auth=firebase.auth();fdb=firebase.firestore()'), '인증·저장소를 만들기 전에');
  A.ok(core.includes('catch(e){appCheckOn=false}'), '키가 틀려도 로그인·저장은 그대로');
  A.ok(/window\.APP_CHECK_CONFIG = \{\s*siteKey: ""/.test(cfg), '지금은 꺼 둔 상태(빈 키)');
  A.ok(!/siteKey:\s*"[^"]+"/.test(cfg), '가짜 키를 넣지 않는다');
  A.ok(core.includes('앱 체크를 켜면') && pv.includes('앱 체크를 켜면') && html.includes('앱 체크를 켜면'), '개인정보 안내 두 곳에 같은 문장');
});

test('스토어 필수: 매니페스트 · 규칙 배포 설정 · 개인정보 안내 같은 내용', () => {
  const mj = JSON.parse(R('manifest.json')), mw = JSON.parse(R('manifest.webmanifest'));
  A.deepEqual(mj, mw);
  A.equal(mj.id, './'); A.equal(mj.start_url, './'); A.equal(mj.scope, './'); A.equal(mj.display, 'standalone');
  A.ok(mj.icons.some(i => i.sizes === '192x192') && mj.icons.some(i => i.sizes === '512x512' && i.purpose === 'maskable'));
  const fb = JSON.parse(root('firebase.json'));
  A.equal(fb.firestore.rules, 'app/firestore.rules');
  A.equal(JSON.parse(root('.firebaserc')).projects.default, 'geunhyuk-4271a');
  const body = pv.match(/<section><p>(<b>수집 항목<\/b>[\s\S]*?)<\/p><\/section>/)[1];
  A.ok(html.includes(body), '개인정보 수집 항목 안내는 두 곳이 같다');
  A.ok(pv.includes('이때 좌표도 이름 없이 카카오에 전달') && pv.includes('가보니 서버에는 저장하지 않습니다'), '위치 수집 안내');
  A.ok(pv.includes('<a href="delete.html">'), '탈퇴·데이터 삭제 안내 연결');
});
