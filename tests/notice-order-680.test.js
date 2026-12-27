// 680: 청약 공고는 분양가, 접수, 비교 차례로
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const f=html.slice(html.indexOf('function noticePrice(x){'),html.indexOf('function renderSheet(){'));
const run=(x,R)=>{const c={unitRows:()=>R,kr:v=>v+'만'};vm.createContext(c);return vm.runInContext(f+';noticePrice('+JSON.stringify(x)+')',c)};
test('차례',()=>{const r=html.slice(html.indexOf('function renderSheet(){'));A.ok(r.indexOf('${noticePrice(x)}')<r.indexOf('${applyActions(x)}')&&r.indexOf('${applyActions(x)}')<r.indexOf('${pickBox(x)}'))});
test('분양가 범위와 면적',()=>{
  const h=run({cat:'분양'},[{k:'59.9㎡ 59A',hi:5e8},{k:'84.8㎡',hi:7e8,a:84.8}]);A.ok(h.includes('50000만')&&h.includes('70000만')&&h.includes('전용 59~84㎡')&&h.includes('주택형별 최고 분양가'));
  const o=run({cat:'분양'},[{k:'59A',hi:5e8}]);A.ok(!o.includes('~')&&o.includes('최고 분양가'));
});
test('임대와 값이 없는 공고에는 넣지 않는다',()=>{A.equal(run({cat:'임대'},[{hi:1e8}]),'');A.equal(run({cat:'분양'},[{k:'59A'}]),'')});
