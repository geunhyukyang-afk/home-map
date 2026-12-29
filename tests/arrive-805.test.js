// 정류장·역 도착, 응급실·약국 창: 글로 옮기는 셈과, 열리지 않은 자료는 보이지 않는 약속.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),R=require('../app/arrive.js');
const s=fs.readFileSync(path.join(__dirname,'../app/arrive.js'),'utf8'),at=(h,m=0)=>new Date(Date.UTC(2026,11,29,h,m)),text=h=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
test('버스는 두 대까지, 곧 오는 차와 끝난 노선을 구분한다',()=>{
  A.equal(text(R.busRow({r:'64',to:'',w:[{m:0,s:1},{m:12}]})),'64 곧 도착 1정류장 전 다음 12분');A.equal(text(R.busRow({r:'N1',to:'강남',w:[],end:1})),'N1 강남 방면 운행 끝');
  A.ok(!R.busRow({r:'<b>',to:'<i>',w:[]}).includes('<i>'));
});
test('지하철은 노선과 방향으로 묶고 두 대까지만 보인다',()=>{
  const t=(l,way,m)=>({l,way,m,say:'',to:'가행'}),G=R.subGroups([t('2호선','내선',1),t('2호선','내선',4),t('2호선','내선',9),t('2호선','외선',2)]);
  A.deepEqual(G.map(g=>[g.way,g.L.length]),[['내선',2],['외선',1]]);A.match(text(R.subRow({l:'2호선',way:'내선',L:[{m:null,say:'[4]번째 전역 (잠실)',to:'신도림행',last:1}]})),/4번째 전역 신도림행 · 막차/);
});
test('문 연 약국: 밤을 넘기는 곳도 세고, 시간이 없으면 모른다고 본다',()=>{
  const o=(s,e,h,m)=>R.isOpen({s,e},at(h,m));A.equal(o('0900','2200',21,59),true);A.equal(o('0900','2200',22,0),false);A.equal(o('0900','2600',1,30),true);A.equal(o('2200','0600',5,0),true);A.equal(o('2200','0600',12,0),false);A.equal(o('','',12,0),null);
});
test('열린 자료만 창에 더하고, 부동산 지도 창에는 넣지 않는다',()=>{
  A.match(s,/if\(can\.bus\|\|can\.sub\)M\.add\(\{k:'stop'/);A.match(s,/if\(can\.er\|\|can\.ph\)M\.add\(\{k:'med'/);A.equal((s.match(/home:false/g)||[]).length,2);A.doesNotMatch(s,/serviceKey|_KEY/);
});
test('화면과 오프라인 목록에 이 파일이 이어져 있다',()=>{
  const r=f=>fs.readFileSync(path.join(__dirname,'../app/'+f),'utf8');A.match(r('index.html'),/map-more\.js"><\/script><script defer src="arrive\.js">/);A.match(r('sw.js'),/'arrive\.js'/);A.match(r('priv/core.js'),/window\.Arrive\?\.tap\(x,o\)/);
});
