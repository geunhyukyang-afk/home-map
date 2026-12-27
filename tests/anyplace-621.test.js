// 어디든 찾고 찍기: 숙소, 집, 찍은 자리는 둘만 보는 칸에 두고 공개 글에는 이름과 위치를 싣지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),RH=require('../app/record-hub.js'),OF=require('../app/open-feed.js');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const C={id:'c1',item:'us',uid:'a',fd:'food',text:'',pics:['aaaaaa1'],stops:[{k:'food',p:'101',n:'국숫집',g:[]},{k:'own',t:'푹 쉬었다',g:['aaaaaa1']},{k:'own',g:[]}],priv:[{i:1,k:'stay',p:'901',n:'바닷가 숙소'},{i:2,k:'pin',n:'우리 집',la:37.5,ln:127}]};
test('둘은 이름과 자리를 보고, 공개 글에는 실리지 않는다',()=>{
  const S=RH.stopsOf(C);A.equal(S[1].n,'바닷가 숙소');A.equal(S[1].p,'901');A.deepEqual(S[2].ll,[37.5,127]);A.equal(S[1].t,'푹 쉬었다');
  const o=JSON.stringify(OF.postOf(C,'a',1));for(const x of ['바닷가 숙소','901','우리 집','37.5','127','priv','stay'])A.ok(!o.includes(x),x);
  A.deepEqual(RH.recordCoords(C),[37.5,127]);A.equal(RH.visitedPlace([C],{id:'901'}).id,'c1');
});
test('한 곳짜리 기록도 찍은 자리와 숙소는 공개 글에 이름과 번호가 없다',()=>{
  for(const c of [{item:'us',fd:'food',ps:'ll',lat:37.5,lng:127,alias:'우리 집'},{item:'us',fd:'food',ps:'kakao',place:'901',alias:'바닷가 숙소',hid:true}]){const p=OF.postOf(c,'a',1);A.equal(p.place,'');A.equal(p.pid,'')}
  A.equal(OF.postOf({item:'us',fd:'food',ps:'kakao',place:'101',alias:'국숫집'},'a',1).pid,'101');
  A.deepEqual(RH.placeToStore({ps:'kakao',id:'901',hid:true},'숙소'),{place:'901',ps:'kakao',alias:'숙소',hid:true});
});
test('저장할 때 숨길 곳의 이름과 번호는 둘만 보는 칸으로 간다',()=>{
  const S=[{k:'stay',p:'901',n:'숙소 이름',t:'',g:[],h:true},{k:'date',p:'',n:'언덕 공원',t:'',g:[],ll:[37.5,127]}],idOf=x=>x;
  const f=new Function('S','idOf','const '+cut('stops=S.map(s=>',';\n   const day=')+';return {stops,priv}')(S,idOf);
  A.deepEqual(f.stops,[{k:'own',g:[]},{k:'date',n:'언덕 공원',g:[]}]);A.deepEqual(f.priv,[{i:0,k:'stay',p:'901',n:'숙소 이름'},{i:1,la:37.5,ln:127}]);
});
test('전체는 종류마다 가까운 곳을 먼저 담고, 모르는 종류를 맛집으로 치지 않는다',()=>{
  const L=(g,n)=>Array.from({length:n},(_,i)=>({id:g+i,name:g+i,group:g,dist:g==='food'?i:1000+i}));
  const M=RH.nearMix([L('food',30),L('date',10),L('stay',3)],20);A.equal(M.length,20);A.equal(M.filter(x=>x.group==='date').length,5);A.equal(M.filter(x=>x.group==='stay').length,3);
  const x=RH.nearFromKakao({id:'904',place_name:'책방',category_name:'서비스,산업 > 서점',x:'127',y:'37.5'});A.equal(x.group,'etc');
  A.equal(RH.nearFromKakao({id:'905',place_name:'모텔',category_name:'여행 > 숙박 > 모텔',x:'127',y:'37.5'}).group,'stay');
});
test('내 위치를 찍은 자리로 넣지 않는다: 지도를 움직이거나 누른 뒤에만 정할 수 있다',()=>{
  const f=cut('function plOpen(','const plStay=');A.ok(!f.includes('geolocation'));A.ok(f.includes('moved=!!ll')&&f.includes('ft.hidden=!moved'));
});
