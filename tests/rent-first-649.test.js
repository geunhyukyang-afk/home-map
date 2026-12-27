// 전세와 월세 첫 화면: 조건을 넣기 전에는 매매처럼 최근 실제 계약을 먼저 보인다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const at=p=>fs.readFileSync(path.join(__dirname,'../app',p),'utf8'),html=at('index.html'),rent=at('rent-guide.js'),hot=JSON.parse(at('rent/hot.json'));
test('조건을 넣기 전에는 계약이 먼저, 물음이 그 아래이고, 넣은 뒤에는 할 일이 먼저다',()=>{
  A.ok(html.includes("cold=!!hot&&rentGuideJob(kind).i===0"));
  A.ok(html.includes("(cold?'':way)+leaseRow(1)+search+hot+(cold?way:'')+top"));
  A.ok(html.includes("hot=top?'':window.X_rentHot?."),'맞는 곳을 이미 찾았으면 이 목록은 나오지 않는다');
});
test('출처와 새 계약임을 밝히고, 매물이나 추천이라고 하지 않는다',()=>{
  const s=rent.slice(rent.indexOf('const HOT={'),rent.indexOf('// 아래 찜 탭.'));
  A.ok(s.includes('갱신 뺀 새 계약 · 국토교통부 '));A.ok(!/매물|추천|많이/.test(s.replace(/\/\/.*/g,'')));
});
test('자료를 못 받으면 빈 상자를 보이지 않는다',()=>{
  A.ok(rent.includes("(hotReady()?'':' hidden')")&&rent.includes('e.hidden=!hotReady()'));
});
test('올라간 목록: 시도마다 전세와 월세가 있고 한 단지는 한 번만, 갱신 표시 없는 줄만 있다',()=>{
  A.ok(hot.d['전국']&&Object.keys(hot.d).length>=17);
  for(const [sd,x] of Object.entries(hot.d))for(const [k,w] of [['jeon',3],['wol',4]]){
    const L=x[k]||[];A.ok(L.length<=12,sd);A.equal(new Set(L.map(r=>r[0]+r[1])).size,L.length,sd+k);
    for(const r of L){A.equal(r[4].length,w);A.match(r[4][0],/^\d\d\.\d\d\.\d\d$/);A.ok(r[3]>=30&&r[2][1])}
  }
});
