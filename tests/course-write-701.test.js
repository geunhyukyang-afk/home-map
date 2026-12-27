// 701: 코스 기록에서 이름 칸이 줄마다 되풀이되지 않는다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('가게 이름은 한 번에 켜고 끄고, 줄마다 이름 칸은 하나뿐이다',()=>{A.equal(html.split('<input data-cpn ').length-1,1);A.ok(!html.includes("기록에 보일 이름 · 비우면"));A.match(html,/data-cpnm role="switch" aria-checked=/)});
test('끄면 가게 이름만 비우고 사람이 넣은 장소 이름은 둔다',()=>{const f=(on,S,nameOf)=>{const D={S};D.S.forEach(s=>{const n=nameOf(s);if(n)s.n=on?s.n.trim()||n:''});return D.S.map(s=>s.n)};
 A.ok(html.includes("D.S.forEach(s=>{const n=nameOf(s);if(n)s.n=on?s.n.trim()||n:''})"));
 const nm=s=>s.p?'가게':'';A.deepEqual(f(true,[{p:'1',n:''},{p:'2',n:'우리집'},{p:'',n:'호수'}],nm),['가게','우리집','호수']);A.deepEqual(f(false,[{p:'1',n:'가게'},{p:'',n:'호수'}],nm),['','호수'])});
test('지도에서 고른 집은 값을 크게 보인다',()=>A.match(html,/tripPr"><strong>/));
