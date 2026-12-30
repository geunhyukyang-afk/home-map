require('./_page');
// 단추 모양 세 가지와 접은 글: 지운 것이 없고, 누르면 다시 보이는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),css=R('big.css'),h=R('index.html');
test('설명과 더 보기는 누를 때마다 펴지고 접힌다',()=>{
  const i=s.indexOf("const b=e.target.closest?.('[data-say],[data-ftmore]')"),a=s.lastIndexOf('document.addEventListener',i),z=s.indexOf('});',i)+3;let f;const mk=()=>{let on=false;return {toggle:()=>on=!on}},body=mk(),ft=mk(),at={};
  vm.runInNewContext(s.slice(a,z),{document:{body:{classList:body},addEventListener:(_,g)=>f=g}});
  const b={dataset:{say:''},setAttribute:(k,v)=>at[k]=v},m={dataset:{ftmore:''},setAttribute:(k,v)=>at[k]=v,closest:()=>({classList:ft}),textContent:'더 보기'};
  f({target:{closest:()=>b}});A.equal(at['aria-expanded'],true);f({target:{closest:()=>b}});A.equal(at['aria-expanded'],false);
  f({target:{closest:()=>m}});A.equal(m.textContent,'접기');f({target:{closest:()=>m}});A.equal(m.textContent,'더 보기');f({target:{closest:()=>null}});
});
test('바닥 안내 여섯 가지는 그대로 있고, 개인정보와 약관은 늘 보인다',()=>{
  const f=h.slice(h.indexOf('<footer class="ftr">'),h.indexOf('</footer>'));for(const t of ['이용 안내','점수와 후기 보는 기준','개인정보 처리 안내','이용약관','광고·제휴','게시글 삭제·임시조치 요청'])A.ok(f.includes('<summary>'+t),t);
  A.equal((f.match(/class="ftKeep"/g)||[]).length,2);A.ok(f.includes('data-ftmore')&&f.includes('class="ftOp"'));
});
test('빠진 비용을 알리는 글과 계산 가정은 접지 않는다',()=>{const L=css.split('\n').filter(l=>l.includes('display:none')&&l.includes('body:not(.say)')).join('');A.ok(L);for(const k of ['.mixNote','.calcIntro','.realLinks'])A.ok(!L.includes(k),k)});
