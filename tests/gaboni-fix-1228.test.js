// 가보니 105.743: 목록 사진·실제 한 문장, 점수 없는 이유, 거리 필터, 중복 지도 제거, 지도 뒤로가기
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),S=require('../app/shop-rate.js'),P=require('../app/shop-photos.js'),sw=fs.readFileSync(path.join(__dirname,'../app/sw.js'),'utf8');
test('점수가 없으면 이유를 나눠 적는다(글이 모자람 vs 반응이 모자람)',()=>{
  A.match(S.line(null,{n:2,rate:null,good:1,bad:0}),/점수 전 · 글 10개부터/);
  A.match(S.line(null,{n:12,rate:null,good:4,bad:0}),/점수 전 · 좋다·아쉽다 담긴 글 4\/5/);
  A.doesNotMatch(S.line(null,{n:12,rate:4.3,good:6,bad:1}),/점수 전/);
});
test('한 줄 리뷰는 실제 문장과 출처를 그대로 싣고 없으면 비운다',()=>{
  const h=S.line(null,null,null,{t:'국물이 깔끔해요',by:'블로그',url:'https://b.example/1'});
  A.match(h,/srQt/); A.match(h,/국물이 깔끔해요/); A.match(h,/블로그/);
  A.equal(S.line(null,null,null,null),'');
});
test('목록 카드 근거: 한 번의 블로그 검색에서 사진과 한 문장을 함께 꺼낸다',()=>{
  A.equal(typeof P.evidence,'function');
  const src=fs.readFileSync(path.join(__dirname,'../app/shop-photos.js'),'utf8');
  A.match(src,/async function evidence\(p, max\)[\s\S]*pick\(docs, p, max \|\| 3\)[\s\S]*lines\(docs, p, 1\)/);
});
test('목록 카드에 사진 줄·거리 배지·실제 문장 자리를 붙이고, 관광공사 사진이 없어도 블로그 사진을 보여 준다',()=>{
  for(const t of ['rkEvHTML','evFill','evDraw','rkEPh','rkEDst','rkEQt'])A.ok(html.includes(t),t);
  A.match(html,/rkEvHTML\(x,!!x\.pic\)/); A.match(html,/rkEvHTML\(x,!!ph\)/);
});
test('거리 필터를 넘는 관광공사 사진 카드는 거르고, 오늘의 코스 중복 지도는 없앤다',()=>{
  A.ok(html.includes('inR=p=>!(p.dist>N.radius)'));
  A.ok(html.includes("plRail('사진 있는 곳',DateMedia.mix({food:(N.tour.food||[]).filter(inR)"));
  A.ok(!html.includes('<span id="dMapSlot"></span>'));
  A.ok(html.includes('코스를 지도에서 보기'));
});
test('지도 종류를 바꿔 집 지도로 가도 뒤로 가면 주변 지도로 돌아온다',()=>{
  A.match(html,/a\.AVW==='map'\?\(!a\.near===!b\.near&&!a\.uh===!b\.uh\)/);
});
test('길찾기는 카카오맵으로 넘기지 않고 앱 안 지도·경로로 보여 준다',()=>{
  A.ok(html.includes('data-droute="') && html.includes('data-rhroute="'));
  A.match(html,/function rhTripLook\(x\)/);
  A.ok(!html.includes("go?'<a href=\"'+esc(go)+'\" target=\"_blank\" rel=\"noopener noreferrer\">'+PLI('way')+'길찾기</a>'"));
});
test('판 번호: index와 sw가 같다',()=>{
  const v=sw.match(/^const V='([^']+)'/m)[1];
  A.ok(html.includes("const installed='"+v+"';"));
  A.ok(/^v105\.(74[3-9]|[89]\d+)\./.test(v));
});
