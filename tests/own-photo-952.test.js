const test=require('node:test'),A=require('node:assert'),S=require('../app/shop-photos.js');
const p={name:'삼청동수제비',jb:'서울 종로구 삼청동 102',addr:'서울 종로구 삼청로 101-1'},doc=(title,i)=>({title,text:'삼청동',url:'https://blog.example/'+i,img:'https://search1.kakaocdn.net/thumb/'+i+'.jpg',by:'글쓴이'});
test('옆집을 찾아가는 길잡이나 여러 곳을 묶은 글의 사진은 그 가게 사진으로 쓰지 않는다',()=>{
 const bad=['이런 대형 카페가? 다른카페 방문기(삼청동 수제비 바로 뒤!)','&#34;삼청동 수제비 옆&#34; 서울 다른카페 주차','익선동에서 삼청동까지(북촌한옥마을&삼청동수제비&다른카페)','삼청동 맛집 투어 :: 삼청동 수제비 먹고 빙수','삼청동 수제비, 다른집, 삼청공원 다녀온 날','아이와 삼청동 산책 : 삼청동수제비','북촌 맛집 5곳 삼청동수제비'],ok=['[삼청/삼청동수제비] 삼청동 맛집 항아리 수제비와 감자전 후기','삼청동수제비, 웨이팅 후기','북촌 삼청동 수제비 솔직 후기'];
 A.deepEqual(S.pick([...bad,...ok].map(doc),p,20).map(x=>x.title),ok);
 A.deepEqual(S.titles([...bad,...ok].map(doc),p,20).map(x=>x.title).filter(t=>bad.includes(t)),[])});
test('이름 안에 묶음 말이 들어 있어도 그 가게 글은 남는다',()=>{A.ok(S.own('잠실 하루카페 후기','하루카페'));A.ok(S.own('성수 투어리스트 커피','투어리스트'))});
