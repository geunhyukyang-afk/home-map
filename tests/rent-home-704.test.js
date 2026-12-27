// 704: 전세와 월세 구하기는 적어 둔 사는 곳부터 바로 보인다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const js=fs.readFileSync(__dirname+'/../app/rent-guide.js','utf8'),html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const src=js.slice(js.indexOf("if(!S.sg.length&&Array.isArray(seed.sg))"),js.indexOf('function save(){')).replace(/\}\s*$/,'');
const run=(S,seed)=>{new Function('S','seed','sidoOf',src)(S,seed,c=>c==='11320'||c==='11350'?'서울':'');return S.sg};
test('고른 지역이 없으면 사는 곳, 있으면 고른 지역',()=>{A.deepEqual(run({sg:[]},{sg:[],home:['11320','99999','11350']}),['11320','11350']);A.deepEqual(run({sg:[]},{sg:['41000'],home:['11320']}),['41000']);A.deepEqual(run({sg:['1']},{home:['11320']}),['1'])});
test('사람이 지운 지역은 다시 넣지 않는다',()=>{A.deepEqual(run({sg:[],sgOff:1},{home:['11320']}),[]);A.ok(js.includes("if(!S.sg.length)S.sgOff=1;save()"))});
test('목록의 값이 크고, 모두 예산 내일 때는 되풀이하지 않는다',()=>{A.match(js,/<p class="pr"><strong>/);A.ok(!js.includes("건 모두 예산 내'"));A.ok(html.includes('homeTowns().map(([,L])=>L[0].cd)'))});
