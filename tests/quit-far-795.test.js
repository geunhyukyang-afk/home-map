// 로그아웃 옆에 회원 탈퇴가 붙어 있지 않게 한다. 되돌릴 수 없는 단추는 맨 아래에 따로 둔다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const core=fs.readFileSync(path.join(__dirname,'../app/core.js'),'utf8'),priv=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8');
const set=core.slice(core.indexOf('function settings(back'),core.indexOf('async function quit(reason)'));
test('탈퇴와 모두 삭제는 앱 정보 아래 따로 있고 로그아웃과 이어지지 않는다',()=>{
  A.ok(!/로그아웃'\)\+r\('accountDelete/.test(set));
  for(const id of ['accountDelete','guestWipe']){const i=set.indexOf('id="'+id+'"');A.ok(i>0,id);const before=set.slice(0,i);A.ok(before.lastIndexOf('class="farEnd"')>before.lastIndexOf('앱 정보'),id)}
  A.ok(set.indexOf("'로그아웃')")<set.indexOf('id="accountDelete"'));
});
test('탈퇴는 지워지는 것을 먼저 보여 주고 한 번 더 묻는다',()=>{
  const q=set.slice(set.indexOf("wire('accountDelete'"));
  for(const t of ['지워지는 것','내 기록과 사진, 댓글','상대와의 연결','되돌릴 수 없어요','남을 수 있는 것','계정 유지하기'])A.ok(q.includes(t),t);
  A.match(core,/async function quit\(reason\)\{\s*if\(busy\|\|!await window\.X_ask\(/);A.match(core,/진행할까요\?','탈퇴하기'\)/);
});
test('로그아웃은 로그인한 사람의 마이에 바로 있고, 물어본 뒤에만 나간다',()=>{
  A.match(priv,/db&&me&&!window\.hcGuest\?\.\(\)\?'<button type="button" class="myOut" data-signout>로그아웃/);
  const f=core.slice(core.indexOf('async function signOutAsk'),core.indexOf('function settings(back'));
  A.ok(f.indexOf('X_ask(')<f.indexOf('auth.signOut()'));A.ok(f.includes("closest?.('[data-signout]')"));
});
