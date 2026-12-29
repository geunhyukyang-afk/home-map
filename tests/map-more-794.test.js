// 지도 보기 단추 하나에 모은 것, 데이트 지도의 갈래, 어디서든 여는 가는 길
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=require('./_full.js')(),RH=require('../app/record-hub.js'),M=require('../app/map-more.js'),T=require('../app/trip.js');
const src=fs.readFileSync(path.join(__dirname,'../app/map-more.js'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
test('처음에는 모두 꺼져 있고, 켜기 전에는 등산로 자료를 받지 않는다',()=>{
  const {base,...rest}=M.START;A.equal(base,'road');A.ok(Object.values(rest).every(v=>v===false));
  A.equal((src.match(/fetch\(/g)||[]).length,1);A.ok(src.includes("if(S.trail)trails(w)"));
});
test('등산로 조각을 되돌리고, 화면 가운데에서 가까운 길부터 점 수를 넘지 않게 고른다',()=>{
  A.deepEqual(M.line(376,1269,[6120,8500,60,2000]),[[37.6612,126.985],[37.6618,127.005]]);
  A.deepEqual(M.cells([37.59,126.99,37.61,127.01]),[[375,1269],[375,1270],[376,1269],[376,1270]]);
  const row=(y,n)=>({g:0,n:'',p:Array.from({length:n},(_,i)=>[y,127+i/1e5])}),b=[37,126.9,38,127.1];
  const r=M.pick([row(37.9,5),row(37.5,5),row(39,5)],b,8);A.equal(r.rows.length,1);A.equal(r.rows[0].p[0][0],37.5);A.equal(r.cut,true);A.equal(M.pick([row(37.5,5)],b).cut,false);
});
test('거리는 점을 곧게 이은 길이와 1분 67m 걷기로 적는다',()=>{
  const m=M.length([[37.5,127],[37.51,127]]);A.ok(Math.abs(m-1112)<3);A.equal(M.say(m),'1.11km · 걸어서 약 17분');A.equal(M.say(500),'500m · 걸어서 약 7분');A.equal(M.say(12000),'12.0km · 걸어서 약 2시간 59분');
});
test('갈래는 여러 개를 함께 켜고, 다시 누르면 꺼지고, 다 끄면 전체다',()=>{
  A.equal(RH.catToggle('all','food'),'food');A.equal(RH.catToggle('food','lot'),'food+lot');A.equal(RH.catToggle('food+lot','food'),'lot');A.equal(RH.catToggle('lot','lot'),'all');A.equal(RH.catToggle('food+lot','all'),'all');
  A.deepEqual(RH.nearSearchCodes('food+lot+hair'),['FD6','PK6']);A.deepEqual(RH.nearSearchWords('food+hair').map(x=>x.id),['hair']);
  A.equal(RH.catName('food+lot'),'맛집·주차장');A.equal(RH.catName('food+lot+hair'),'맛집 외 2가지');A.equal(RH.catName('nope'),'장소');A.equal(RH.groupName('phar'),'약국');
});
test('데이트 지도에는 집도 중개사도 없고, 중개사는 부동산 지도의 주변 시설에 있다',()=>{
  const all=[...RH.NEAR_CATS,...RH.NEAR_MORE];A.ok(!all.some(x=>x.code==='AG2'||/아파트|빌라$|오피스텔|중개/.test(x.name)&&x.id!=='pool'));
  A.ok(cut('const POI={','const POIART').includes("agt:['중개사'"));
});
test('쓸 수 있는 자료가 없는 갈래는 넣지 않고, 응급실은 공식 안내로 보낸다',()=>{
  A.ok(!RH.NEAR_MORE.some(x=>/팝업|블루리본|응급/.test(x.name)));const d=cut('const rhCatMoreIn=','function rhCatMore(');A.ok(d.includes('https://www.e-gen.or.kr/')&&d.includes('tel:119'));
});
test('이름으로 찾은 것은 분류를 한 번 더 본다',()=>{
  const is=id=>RH.NEAR_MORE.find(x=>x.id===id).is;A.ok(is('hair').test('가정,생활 > 미용 > 미용실 가 헤어'));A.ok(!is('pension').test('음식점 > 한식 바다식당'));A.ok(!is('photo').test('음식점 > 카페 봄'));
});
test('가는 길: 떠나는 때는 차에만 쓰이고, 고른 날과 시각 그대로 묻는다',()=>{
  A.equal(T.depart('202612300800'),'202612300800');A.match(T.depart('08:00'),/^\d{8}0800$/);
  const c=vm.createContext({RH,Date,Array,Math});vm.runInContext(cut('const goWhens=','const goWhenHTML=')+';this.w=goWhens(Date.parse("2026-12-29T13:20:00Z"))',c);
  const w=JSON.parse(JSON.stringify(c.w));A.deepEqual(w.slice(0,3),[['202612292300','오늘 오후 11시'],['202612300000','내일 밤 12시'],['202612300100','내일 오전 1시']]);A.equal(w.length,24);
});
