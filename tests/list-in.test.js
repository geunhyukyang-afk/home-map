// 네이버 목록 가져오기: 붙여 넣은 글에서 가게를 읽는 부품. 가게 이름은 모두 지어낸 것이다.
const test=require('node:test'),A=require('node:assert/strict'),L=require('../app/list-in.js');
const names=t=>L.read(t).items.map(x=>x.n);
test('가게 하나씩 공유한 글을 여러 개 이어 붙여도 읽는다',()=>{
  const r=L.read('[네이버 지도]\n은빛국수\n서울 마포구 연남로 12-3 1층\nhttps://naver.me/AAAA1111\n\n[네이버지도]\n달빛커피 연남점\n서울 마포구 동교로 200\nhttps://naver.me/BBBB2222');
  A.deepEqual(r.items.map(x=>[x.n,x.a]),[['은빛국수','서울 마포구 연남로 12-3 1층'],['달빛커피 연남점','서울 마포구 동교로 200']]);A.equal(r.link,false);
});
test('목록 화면에서 긁은 글은 단추, 상태, 업종, 메모를 가게로 읽지 않는다',()=>{
  const r=L.read('데이트장소\n전체 3\n최근 저장순\n은빛국수\n칼국수,만두\n영업 중 21:00에 영업 종료\n서울 마포구 연남로 12-3\n비 오는 날 가기\n저장\n공유\n달빛커피\n카페,디저트\n리뷰 1,234\n경기 구리시 검배로 6번길 32\n거리뷰\n바람공원\n도시공원\n세종 한누리대로 10\n');
  A.deepEqual(r.items.map(x=>[x.n,x.c]),[['은빛국수','칼국수,만두'],['달빛커피','카페,디저트'],['바람공원','도시공원']]);
  A.deepEqual(r.items[1].alt,['비 오는 날 가기'],'앞줄 메모는 후보로만 남는다');
});
test('한 줄에 이름과 주소가 함께 있어도 나눈다',()=>{
  A.deepEqual(L.read('1. 은빛국수 - 서울특별시 마포구 연남로 12\n2. 달빛커피, 제주특별자치도 제주시 애월읍 애월로 1').items.map(x=>[x.n,x.a]),[['은빛국수','서울특별시 마포구 연남로 12'],['달빛커피','제주특별자치도 제주시 애월읍 애월로 1']]);
});
test('이름에 지역 이름이 들어 있어도 주소로 보지 않는다',()=>{A.deepEqual(names('서울 해장국\n부산 밀면집\n제주 고기국수\n제주 바람거리'),['서울 해장국','부산 밀면집','제주 고기국수','제주 바람거리'])});
test('표로 옮긴 글은 제목 칸을 보고 읽는다',()=>{
  const r=L.read('\ufeff번호,이름,주소,분류,비고\r\n1,은빛국수,"서울 마포구 연남로 12, 1층",국수,\r\n2,"달빛 ""커피""",서울 마포구 동교로 200,카페,단골\r\n');
  A.deepEqual(r.items,[{n:'은빛국수',a:'서울 마포구 연남로 12, 1층',c:'국수'},{n:'달빛 "커피"',a:'서울 마포구 동교로 200',c:'카페'}]);
  A.deepEqual(names('장소명\t도로명주소\n은빛국수\t서울 마포구 연남로 12'),['은빛국수']);
});
test('목록 링크만 붙여 넣으면 목록 이름을 가게로 읽지 않는다',()=>{
  const r=L.read('[네이버지도]\n데이트장소\nhttps://naver.me/CCCC3333');A.equal(r.link,true);A.equal(r.items.length,0);A.equal(L.read('https://naver.me/x').link,true);A.equal(L.read('').link,false);
});
test('같은 곳은 한 번만, 천 곳까지만 읽고 넘친 수를 알린다',()=>{
  A.equal(L.read('은빛국수\n은빛 국수\n달빛커피').items.length,2);const r=L.read(Array.from({length:1005},(_,i)=>'가게'+i+'호점').join('\n'));A.equal(r.items.length,1000);A.equal(r.more,5);
});
test('지도에 물을 주소는 번지까지만',()=>{
  A.equal(L.spot('서울 마포구 연남로 12-3 은빛빌딩 2층 201호'),'서울 마포구 연남로 12-3');A.equal(L.spot('서울 마포구 연남동 123-4 1층'),'서울 마포구 연남동 123-4');A.equal(L.spot('경기 구리시 검배로6번길 32 1층'),'경기 구리시 검배로6번길 32');A.equal(L.spot('서울 마포구 연남동'),'서울 마포구 연남동');
  A.equal(L.exact('서울 마포구 연남로 12'),true);A.equal(L.exact('서울 마포구 연남동'),false);
});
test('같은 가게만 고른다: 가까이서는 지점 이름까지, 주소를 모르면 똑같은 이름이 하나일 때만',()=>{
  const P=[{id:'1',name:'달빛커피 연남점'},{id:'2',name:'은빛국수'}];
  A.equal(L.match({n:'달빛커피'},P,2).id,'1');A.equal(L.match({n:'달빛커피'},P,1),null,'동네만 알면 다른 지점일 수 있다');A.equal(L.match({n:'달빛커피'},P,0),null);A.equal(L.match({n:'달빛커피'},[{id:'8',name:'달빛커피 역앞점',dist:90},{id:'9',name:'달빛커피 연남점',dist:5}],2).id,'9');A.equal(L.match({n:'은빛 국수'},P,0).id,'2');
  A.equal(L.match({n:'은빛국수'},[...P,{id:'3',name:'은빛국수'}],0),null);A.equal(L.match({n:'없는집'},P,2),null);A.equal(L.stem('명동교자 본점'),'명동교자');A.equal(L.stem('백화점'),'백화점');A.equal(L.match({n:'메모',alt:['은빛국수']},P,2).id,'2');
});
test('번호는 같은 곳이면 늘 같다',()=>{const k=L.key({n:'은빛국수',a:'서울 마포구 연남로 12 1층'});A.equal(k,L.key({n:'은빛 국수',a:'서울 마포구 연남로 12'}));A.notEqual(k,L.key({n:'은빛국수',a:'서울 마포구 연남로 13'}));A.match(k,/^nv[a-z0-9]+$/)});
test('업종 글을 다섯 갈래로 나눈다',()=>{A.deepEqual(['칼국수,만두','카페,디저트','도시공원','글램핑장','만화방','방탈출카페',''].map(c=>L.group(c)),['food','cafe','date','stay','date','date','etc'])});
test('링크를 열거나 밖에 묻는 코드가 없다',()=>{const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/list-in.js'),'utf8');A.ok(!/fetch\(|XMLHttp|window\.open|\.src\s*=/.test(s))});
