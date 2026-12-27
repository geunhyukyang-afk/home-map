// 찜 비교: 표가 맨 앞이고, 두 곳이면 같은 차이를 두 번 적지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
test('표가 먼저, 나은 점과 물어보기는 그 아래',()=>{
  A.ok(html.includes("const board=pending||A.length<2?'':")&&html.includes('return `${board}${selected.length'));
  A.ok(html.includes('vsTell(A)+ask+`<details class="more vsSize"'));
});
test('두 곳이면 나은 쪽에만 적는다',()=>{
  const put=/const put=\(a,x\)=>\{(.*?)\};/.exec(html)[1],run=(n,x)=>{const out=[];new Function('A','a','x','say',put)({length:n},1,x,(...v)=>out.push(v));return out.length};
  A.equal(run(2,[0,'좁아요']),0);A.equal(run(2,[1,'넓어요']),1);A.equal(run(3,[0,'좁아요']),1);
});
test('흐린 회색 글씨를 쓰지 않는다',()=>A.ok(!/(?<![-\w])color:#(98A2B3|94A3B8)/.test(html)));
