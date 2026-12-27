// v105.689: 가게 창에서 그 가게의 우리 기록을 바로 연다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
const src=S.slice(S.indexOf('function rhPlaceVisitHead(pv){'),S.indexOf('\n}\n',S.indexOf('function rhPlaceVisitHead(pv){'))+3);
const f=(pv,sky)=>new Function('RHWASK','RH','pairOn','esc','escT','nm','rhMonthDay','rhWeatherAll','visFeel',src+'return rhPlaceVisitHead')(false,{firstVisitLine:()=>'12월 1일 첫 방문'+(sky||''),normRating:v=>v||0,ratingLabel:String,kstDate:String},()=>true,String,String,u=>u,String,null,v=>v?'호감 '+v*20+'점':'')(pv);
test('최근 기록이 먼저이고 누르면 그 기록이 열린다',()=>{
 const h=f([{id:'a',uid:'나',at:1,rt:4},{id:'b',uid:'하늘',at:2,text:'좋다'}],' · 맑음 18°');
 A.ok(h.indexOf('data-rhopen="b"')<h.indexOf('data-rhopen="a"'));A.match(h,/2번 방문/);A.match(h,/호감 80점/);A.match(h,/맑음 18°/);A.match(h,/좋다/)});
test('기록이 없으면 비우고, 날씨가 없으면 같은 말을 되풀이하지 않는다',()=>{A.equal(f([]),'');A.ok(!f([{id:'a',uid:'나',at:1}]).includes('첫 방문'))});
test('다녀온 곳 기록하기는 맛집 기록으로 연다',()=>A.match(S,/data-uhrec="food"><span>다녀온 곳 기록하기/));
