// v105.695: 집, 기록, 찜 목록에서 넘어간 지도에서 휴대전화의 뒤로를 누르면 보던 창이 다시 열린다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
test('주변 지도는 기록 한 칸이고, 뒤로 가면 보던 자리와 창을 되살린다',()=>{
 const f=S.slice(S.indexOf(' function near(on,go,off){'),S.indexOf(' function nearBack(){'));
 A.match(f,/push\(\{near:true,stop:true/);A.match(f,/if\(!this\.node\.open\)return;off\?\.\(\);show\(at,y\);if\(go\)again\(go\)/)});
test('집, 기록, 찜 세 곳이 모두 그 칸을 쓴다',()=>A.equal(S.split('browseTrail.near(').length-1,3));
test('앱 안의 돌아가기 단추도 같은 길로 간다',()=>A.ok(S.includes("if(browseTrail.nearBack())return;const h=RHNEAR.home;")));
test('뒤로 가며 다시 연 창은 한 번에 닫힌다',()=>A.ok(S.includes('if(l?.modal&&!l.node?.open)hold(d,true)')));
