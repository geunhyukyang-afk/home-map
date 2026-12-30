// 맛집: 음식 종류가 먼저 보이고, 종류 안의 목록에는 후기, 영업, 특징 낱말이 보인다. 모르는 것은 지어내지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv','core.js'),'utf8'),R=require('../app/shop-rate.js'),P=require('../app/shop-photos.js');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const at=t=>Date.parse(t+'+09:00');
test('카카오 갈래로 종류를 가린다',()=>{const K=new Function(cut('const FKN=','let FKP=')+';return FKN')(),of=c=>K.filter(k=>k[3].test(c)).map(k=>k[0]);
  A.deepEqual(of('음식점 > 중식 > 중국요리'),['cn']);A.deepEqual(of('음식점 > 한식 > 육류,고기'),['kor','meat']);A.deepEqual(of('음식점 > 한식 > 국밥'),['kor','soup']);A.deepEqual(of('음식점 > 일식 > 초밥,롤'),['jp']);A.deepEqual(of('음식점 > 술집 > 와인바'),['pub']);A.deepEqual(of('음식점 > 카페'),[])});
const info=(r,ev,x={})=>new Function('window','esc','dKind','DateMedia','RH','fkShot',cut('function fkInfo(','let fkEye=')+';return fkInfo')({ShopRate:R},String,()=>'중국요리',{photo:p=>'<img '+p.id+'>'},{fmtDist:d=>d+'m',nearKakaoUrl:x=>'https://place.map.kakao.com/'+x.id},p=>'<a href="'+p.url+'"><small>'+p.by+'</small></a>')({id:'1',name:'가게',dist:300,...x},r,ev);
test('영업 시간을 모르면 영업 중이라고 하지 않고, 후기가 없으면 비운다',()=>{const h=info({f:{info:{},menu:[]},v:null,us:null,pt:0},null);A.match(h.html,/영업 시간 보기/);A.ok(!/영업 중|fkQ|fkX/.test(h.html));A.equal(h.n,'')});
test('후기, 영업, 낱말이 모두 있으면 모두 보이고 사진과 후기에는 블로그 이름과 원래 글 링크가 붙는다',()=>{
  const h=info({f:{info:{o:[0,1440,[]],p:'가능'},menu:[]},v:{n:30,say:{taste:9,kind:4,sorry:2}},us:null,pt:80},{pics:[{img:'i',url:'https://b.example/1',by:'하루'}],says:[{title:'가게 점심 후기',url:'https://b.example/1',by:'하루'}]}).html;
  for(const t of ['중국요리','맛있어요 9','친절해요 4','아쉬워요 2','주차 가능','영업 중','가게 점심 후기','https://b.example/1','하루'])A.ok(h.includes(t),t)});
test('요일과 준비시간이 적힌 글에서 오늘 영업을 읽고, 하나로 읽히지 않으면 비운다',()=>{
  const w='[평일]- 11:00~22:00- 준비시간 15:00~17:00[토요일]- 12:00~21:00';
  A.equal(R.openText(w,'',at('2026-12-30T12:00')),'영업 중');A.equal(R.openText(w,'',at('2026-12-30T16:00')),'17:00까지 준비시간');A.equal(R.openText(w,'',at('2027-01-02T11:00')),'12:00 영업 시작');A.equal(R.openText(w,'',at('2027-01-03T12:00')),'','일요일은 적혀 있지 않다');
  A.equal(R.openText('목요일~화요일 10:00~22:00 / - 수요일 10:00~20:00','',at('2026-12-30T21:00')),'영업 종료');A.equal(R.openText('16:00~익일 01:00','매주 월요일',at('2026-12-28T17:00')),'오늘 휴무');A.equal(R.openText('16:00~익일 01:00','',at('2026-12-30T00:30')),'영업 중');
  A.equal(R.openText('11:00~20:00','첫째 월요일',at('2026-12-30T12:00')),'');A.equal(R.openText('재료 소진 시까지','',at('2026-12-30T12:00')),'')});
test('후기 자리에는 협찬 글과 이름뿐인 제목을 쓰지 않는다',()=>{const D=(title,text,i)=>({title,text,url:'https://b.example/'+i,by:'하루'}),L=P.titles([D('성수 온량','성수',1),D('온량 점심에 다녀온 이야기','성수. 체험단으로 다녀왔어요',2),D('온량 주말 저녁 웨이팅 기록','성수동',3)],{name:'온량',addr:'서울 성동구 성수동1가'},2);A.deepEqual(L.map(x=>x.url),['https://b.example/3'])});
test('있던 맛집 순위, 추천 맛집, 찜, 영업 중은 전체 순위 안에 그대로 있다',()=>{A.ok(cut('function fkMainHTML(','function fkTopHTML(').includes('data-fk="all"'));const f=cut('function fkTopHTML(','const fkBody=');for(const t of ['data-rkop','pkTop(o.ll)','plLoveRail()','data-deat='])A.ok(f.includes(t),t);A.match(cut('const fkBody=','// 한 가게의'),/dRankHTML\(\)/,'찾지 못하면 전부터 있던 순위')});
test('뒤로 가면 앱을 나가지 않고 음식 종류로 돌아온다',()=>{A.ok(cut('function fkGo(',"document.addEventListener").includes('browseTrail.inner('));A.ok(s.includes('return {inner,hop,innerBack,'))});
test('묻는 횟수가 막히면 비운 채 끝내지 않고 풀린 뒤에 다시 채운다',()=>{const f=cut('function fkPut(','// 맨 위 줄, 작은 지도');A.match(f,/ShopRate\.rest\(\)/);A.match(f,/FKV\.delete\(id\);if\(!rest\)again\(P\.rest\(\)\)/);A.equal(R.rest(),0);A.equal(P.rest(),0)});
test('많은 동네에서는 마흔다섯째 가게까지의 거리가 짧은 음식이 먼저다',()=>{const f=new Function(cut('const FKMAX=','function fkLoad(')+';return fkMany')(),L=[{id:'a',n:45,far:900},{id:'b',n:12},{id:'c',n:45,far:300},{id:'d',n:44},{id:'e',n:45,far:0}].sort(f).map(x=>x.id);A.deepEqual(L,['c','a','e','d','b'])});
