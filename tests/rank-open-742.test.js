// 순위 목록: 다섯 곳이 모두 같은 크기이고, 누르면 그 자리에서 펼쳐지며, 한 줄 리뷰가 보인다. 위쪽은 동네 이름 하나와 필터 한 줄이다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),s=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),R=require('../app/shop-rate.js'),P=require('../app/shop-photos.js');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('첫 가게만 크게 두지 않는다',()=>{const f=cut('function rkRow(','function rkPanel(');A.ok(!/big/.test(f));A.match(f,/data-rko=/);A.ok(!/data-pltour|data-dmap/.test(f),'누르면 다른 화면으로 가지 않는다')});
test('펼친 칸에는 리뷰, 사진, 할 일, 가게 정보가 있고 한 번에 한 곳만 펼친다',()=>{const f=cut('function rkPanel(','const rkFind=');for(const t of ['rkQ','길찾기','기록하기',"srSlot(x,'info')",'지도에서 보기'])A.ok(f.includes(t),t);A.match(cut("closest?.('[data-rko]')","closest?.('[data-rkrec]')"),/was\.querySelector\('\.rkX'\)\?\.remove\(\)/)});
test('한 줄 리뷰는 많이 나온 말 둘과 아쉽다는 말까지 적는다',()=>{const h=R.said({say:{taste:18,kind:9,much:3,sorry:2}});A.equal(h.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(),'맛있어요 18 친절해요 9 아쉬워요 2');A.equal(R.said({n:3}),'');A.equal(R.said(null),'')});
test('사람이 남긴 한 줄이 있으면 그것을 먼저 보인다',()=>{const v={n:30,rate:4.5,say:{taste:9}},h=R.line({n:2,avg:4.5,say:'또 갈 집'},v,{});A.ok(h.includes('또 갈 집')&&!h.includes('srY'));A.ok(R.line(null,v,{}).includes('srY'))});
const D=(title,text,i,by='블로그')=>({title,text,url:'https://b.example.com/'+i,by});
test('블로그 한 문장은 고치지 않고, 협찬 글은 빼고, 아쉽다는 글을 하나 넣는다',()=>{
 const p={name:'온도',jb:'서울 성동구 성수동1가 1'},L=P.lines([D('성수 온도','성수에서 점심. 고기가 부드럽고 맛있었어요. 끝',1),D('성수 온도','성수. 사장님이 정말 친절해요. 끝',2),D('성수 온도','성수. 분위기 좋은 집이에요. 끝',3),D('성수 온도','성수. 줄이 길어서 아쉬웠어요. 끝',4),D('성수 온도','성수. 협찬을 받아 맛있게 먹었어요.',5),D('다른 집','성수. 정말 맛있었어요.',6)],p,3);
 A.equal(L.length,3);A.equal(L[0].t,'고기가 부드럽고 맛있었어요.');A.equal(L.filter(x=>x.bad).length,1);A.ok(L.every(x=>/^https:/.test(x.url)&&!/협찬/.test(x.t)))});
test('동네를 옆으로 늘어놓지 않는다',()=>{const h=cut("'<div class=\"uhHead\">","'<div id=\"dRank\">'");A.ok(h.includes('data-darea')&&h.includes('data-dloc'));A.ok(!/data-dtab|DTOWNS/.test(h));A.match(cut('function dAreaDialog(){','const LOCI='),/data-mw[ ]/)});
test('영업 중만 보기는 확인된 가게만 남기고 순위 번호를 바꾸지 않는다',()=>{const f=cut('function dRankHTML(){','function rkRow(');A.match(f,/op\.ids\.has\(x\.id\)/);A.match(f,/i=at\.get\(x\.id\)/)});
