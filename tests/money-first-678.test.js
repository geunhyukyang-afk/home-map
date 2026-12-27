// 678: 가장 먼저 볼 금액을 맨 위에 크게, 아는 예산은 넣어 둔다
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8'),tax=fs.readFileSync(__dirname+'/../app/tax-ui.js','utf8');
test('매달 남는 돈이 항목보다 먼저 나온다',()=>{
  const f=html.slice(html.indexOf('function afterHTML(){'),html.indexOf('function renderPlan(){'));
  assert.ok(f.indexOf('afTop')>0&&f.indexOf('afTop')<f.indexOf("row(soloOn()?'실수령 월급'"));
  assert.match(f,/data-k="plan-repay"/);assert.match(f,/OPEN\.has\('plan-repay'\)/);
});
test('언제 얼마까지 제목은 한 번만',()=>{
  const f=html.slice(html.indexOf('function renderPlan(){'),html.indexOf('let moneySaving=false;'));
  assert.equal(f.split('언제 얼마까지 살 수 있을까요?').length-1,1);assert.ok(!f.includes('집을 사기까지'));
});
test('세금 계산은 아는 예산을 넣어 두고, 바꾸면 되돌리는 단추를 보인다',()=>{
  assert.match(tax,/if\(V\.mine\)\{V\.price=V\.mine/);assert.match(tax,/mb\.hidden=V\.price===V\.mine/);assert.match(html,/window\.X_taxFirst=/);
});
test('전체 기능에 찜한 가게가 있다',()=>assert.match(html,/\['heart','찜한 가게','loves'\]/));
