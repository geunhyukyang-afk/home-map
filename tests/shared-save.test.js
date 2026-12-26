// 공동 프로필 저장이 막혔을 때 입력을 잃지 않는지 보는 시험
// 실행: node --test tests/shared-save.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');

// 앱 안의 칸 나누기 계산(cellsOf·cellDiff·cellPut·splitCells)을 그대로 꺼내 쓴다.
const start = html.indexOf('  const plainObj=');
const endMark = '    return {own,ask}\n  };';
const end = html.indexOf(endMark, start) + endMark.length;
if (start < 0 || end < endMark.length) throw new Error('칸 나누기 코드를 찾지 못했어요');
const stableSrc = html.match(/function stable\(v\)\{[^\n]+\}/)[0];
const cellApi = new Function(stableSrc + '\n' + html.slice(start, end) + '\nreturn {cellsOf,cellDiff,cellPut,splitCells};')();

// 먼저 쓰던 사람(근혁)이 혼자 적어 둔 값이 이미 들어 있는 상태
const laptop = { who: ['근혁', '짝꿍'], inc: { 근혁: 5200 }, money: { assets: { 근혁: { 합계: 18000 } }, joint: 0, extra: 0, save: 18000, monthly: 100, pay: 0, plan: '미정', first: true, firstSt: 'y', way: 'easy', loanTop: 42000, goal: 'both', when: '' } };

test('신규 파트너가 이미 값이 있는 공동 값(대출 방법·대출 금액·생애최초)만 바꾸면 모두 상대 확인(ask)으로 가 본인 몫이 없다 — 1차 원인', () => {
  const next = JSON.parse(JSON.stringify(laptop));
  next.money.way = 'amt'; next.money.loanTop = 30000; next.money.first = false; next.money.firstSt = 'n';
  const { own, ask } = cellApi.splitCells(laptop, next, '짝꿍');
  A.equal(own.size, 0, '본인 몫이 하나도 없어야 이 경우 저장이 통째로 막힌다');
  A.ok(ask.size > 0);
  A.ok([...ask.keys()].includes('["money","way"]'));
  A.ok([...ask.keys()].includes('["money","loanTop"]'));
});

test('파트너 본인 칸(연봉·모은 돈)은 바로 저장(own), 바뀌는 공동 합계는 상대 확인(ask)', () => {
  const next = JSON.parse(JSON.stringify(laptop));
  next.inc['짝꿍'] = 3500;
  next.money.assets['짝꿍'] = { 합계: 3000 };
  next.money.save = 21000;
  const { own, ask } = cellApi.splitCells(laptop, next, '짝꿍');
  A.ok([...own.keys()].includes('["inc","짝꿍"]'));
  A.ok([...own.keys()].includes('["money","assets","짝꿍"]'));
  A.equal(own.size, 2, '본인 칸 둘은 그대로 저장 몫이다');
});

test('내가 보낸 요청이 남아 있을 때 추가한 상대 확인 칸은 내 요청에 합친다(예전에는 existing 오류로 거절)', () => {
  // 예전: if(ask.size&&!own.size&&d)throw Error(other?'pending':'existing');
  // 지금: 남의 요청일 때만 막고(other), 내 요청이면 아래 'live' 합치기 길로 간다.
  A.ok(html.includes("if(ask.size&&!own.size&&d&&other)throw Error('pending');"));
  A.ok(!html.includes("throw Error(other?'pending':'existing')"));
});

test('막힘·달라짐은 팝업으로 입력을 날리지 않고 blocked로 돌려준다', () => {
  A.ok(html.includes("if(e?.message==='pending'||e?.message==='changed')return {blocked:e.message};"));
  A.ok(html.includes('if(proposed?.blocked)return {blocked:proposed.blocked,proposed:false,saved:false,held:false};'));
  A.ok(!html.includes("window.X_tell('먼저 온 요청이 있어요."), '막다른 팝업(확인 하나)은 없어야 한다');
});

test('개인정보 저장 화면: 막히면 적은 내용을 그대로 두고 상대 요청으로 바로 이어 간다', () => {
  A.ok(html.includes("go.id='pfPendingGo'"));
  A.ok(html.includes("go.textContent='상대가 보낸 요청 확인하기'"));
  A.ok(html.includes('reviewChanges()}'));
  A.ok(html.includes('입력한 내용은 그대로 두었어요'));
  // 구간별 저장: 비마지막 단계의 저장 단추를 '여기까지 저장'으로 두고, 단계를 옮길 때도 임시 저장한다.
  A.ok(html.includes('>여기까지 저장</button>'));
  A.ok(html.includes("try{if(f.isConnected)keepDraft(f)}catch{}if(PFS===2)loanAutoDraw();"));
  // 닫아도 적던 내용을 지우지 않는다.
  A.ok(html.includes("const pf=$('pf');if(pf&&pf.isConnected)keepDraft(pf);"));
  A.ok(html.includes('적던 내용은 이 휴대전화에 남아 있어요. 다시 열면 이어서 적을 수 있어요.'));
  // 저장이 상대 확인으로 넘어갈 때도 화면의 입력값을 되돌려 지우지 않는다.
  A.ok(!/if\(result\?\.proposed\|\|result\?\.held\)\{restore\(\);/.test(html));
  A.ok(html.includes("if(result?.blocked)toast("));
});

test('내 정보 관리 단추: 직접 처리(onclick)가 없어도 위임 처리로 이어 가고, 첫 화면 열기에도 대비한다', () => {
  A.ok(html.includes("const wire=(id,fn)=>{const el=$i(id);if(!el)return;el.onclick=fn;el._act=fn};"));
  A.ok(html.includes("const b=e.target.closest?.('#myAccount button.mineRow');if(!b||b.disabled||typeof b.onclick==='function'||typeof b._act!=='function')return;"));
  A.ok(html.includes("if(!editPro){PFS=Number.isInteger(n)&&n>=0&&n<=3?n:0;editPro=true;"));
});
