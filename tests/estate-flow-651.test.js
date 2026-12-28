// 부동산에서 보던 지역과 집 종류가 매매, 전세, 월세, 검색 사이에서 끊기지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const at=p=>fs.readFileSync(path.join(__dirname,'../app',p),'utf8'),html=require('./_full.js')(),rent=at('rent-guide.js');
const src=html.slice(html.indexOf("let estPick='',estBase='';"),html.indexOf('function homeSales(){'));
const make=(o={})=>{const kept={...o.kept},w={};const f=new Function('pickedSd','store','dSpot','window','let sd='+JSON.stringify(o.sd||'')+';'+src.replaceAll('pickedSd()','pickedSd(sd)')+';return {area:estArea,set:window.X_estSet,home:v=>{sd=v}}');return {...f(v=>v,{get:(k,d)=>kept[k]??d,set:(k,v)=>{kept[k]=v}},()=>o.spot?{sd:o.spot}:null,w),kept}};
test('목록에서 고른 지역이 이어지고 다시 열어도 남는다',()=>{const a=make({spot:'부산'});A.equal(a.area(),'부산');a.set('경기');A.equal(a.area(),'경기');A.equal(make({kept:a.kept,spot:'부산'}).area(),'경기')});
test('홈에서 지역을 새로 고르면 그 지역이 먼저다',()=>{const a=make();a.set('경기');a.home('서울');A.equal(a.area(),'서울');a.set('전국');A.equal(a.area(),'전국')});
test('매매 목록, 순위, 전세와 월세 목록이 같은 지역을 읽는다',()=>{
  A.equal(html.split('const home=estArea();if(home!==rankFor)').length,3);A.ok(html.includes('window.X_rentHot?.(kind,estArea())')&&rent.includes('window.X_estSet?.(s.value)'));
  A.ok(/DEVKEEP=\[[^\]]*'hc-est-at'/.test(html),'로그인 전 자료를 옮길 때도 남긴다');
});
test('전세나 월세를 보다 검색을 열면 적기 전에는 매매 대신 그 계약과 그 집 종류를 보인다',()=>{
  A.ok(html.includes("term.trim()||window.X_picking?.()?'buy'"),'적거나 보낼 집을 고를 때는 전과 같다');
  A.ok(html.includes('ftPicked?ftype:rentFt()||{villa'));A.ok(html.includes('.x-fd.rentIdle :is(#x-fd-count,#x-fd-list'));
});
test('빌라와 오피스텔 목록도 올라가 있다',()=>{for(const f of ['hotv','hoto']){const d=JSON.parse(at('rent/'+f+'.json'));A.ok(Object.keys(d.d).length>=17&&d.d['전국'].jeon.length&&d.d['전국'].wol.length,f)}});
test('청약 일정에 오늘과 내일을 적는다',()=>A.ok(html.includes('<span class="todayMark">내일</span>')));
