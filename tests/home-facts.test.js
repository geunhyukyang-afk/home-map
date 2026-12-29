const assert=require('assert');
global.window=global;global.document={addEventListener(){},querySelectorAll:()=>[]};
Object.assign(window,{X_kindOf:a=>a.ty==='빌라'?'villa':a.ty==='오피스텔'?'offi':'apt',X_kr:n=>n+'만',X_stnReady:()=>true,X_stnText:()=>'가역 걸어서 약 8분',X_stnNone:()=>'확인 안 됨',X_walkOf:()=>null});
require('../app/home-facts.js');const T=window.X_houseTest;
// 칸은 둘레 1.5km가 걸치는 곳을 모두 고른다
assert.deepStrictEqual(T.tilesOf([37.575,127.025]),[[751,2540]]);assert.strictEqual(T.tilesOf([37.551,127.001]).length,4);
assert.strictEqual(T.onFoot(6),'걸어서 약 6분');
// 한 지번에 단지가 여럿이면 이름까지 같을 때만 잇는다
const rows=[{b:'1',l:'5',n:'가아파트'},{b:'1',l:'5',n:'나'}];
assert.strictEqual(T.managedOf({jb:'5',n:'가'},['1'],rows).n,'가아파트');assert.strictEqual(T.managedOf({jb:'5',n:'다'},['1'],rows),null);
assert.deepStrictEqual(T.townCodes({rg:'경기 가시 나동'},{1:['나동'],2:['다동']}),['1']);
// 한 시군구에 이름이 같은 리가 둘이면 지역 이름으로 가리고, 못 가리면 그 지번의 단지가 한 곳에만 있을 때 그곳으로 본다
{const two={1:['화원읍 본리리',[['113-1','가']]],2:['옥포읍 본리리',[['2590','나']]],3:['가동',[]]};
 assert.deepStrictEqual(T.townCodes({rg:'대구 달성군 본리리',jb:'113-1'},two),['1']);assert.deepStrictEqual(T.townCodes({rg:'대구 달성군 본리리',jb:'9'},two),[]);
 assert.deepStrictEqual(T.townCodes({rg:'대구 달성군 화원읍 본리리',jb:'9'},two),['1'])}
// 지번이 다른 관리사무소 자료는 같은 법정동에 이름이 꼭 같은 것이 하나뿐이고 세대수가 같을 때만 잇는다. 세대수를 모르는 새 단지는 지은 해가 같아야 한다
{const N=T.namedOffice,L=[{b:'1',l:'1335',n:'서초그랑자이',hh:1446,u:'202106'},{b:'1',l:'9',n:'현대아파트',hh:300,u:'199001'},{b:'1',l:'10',n:'현대',hh:500,u:'199501'},{b:'2',l:'7',n:'한빛',hh:100,u:'200001'}];
 assert.strictEqual(N({n:'서초그랑자이',jb:'1757',yr:2021},['1'],L,1446).l,'1335');assert.strictEqual(N({n:'서초그랑자이',jb:'1757',yr:2021},['1'],L,900),null);
 assert.strictEqual(N({n:'서초그랑자이',jb:'1757',yr:2021},['1'],L,null).l,'1335');assert.strictEqual(N({n:'서초그랑자이',jb:'1757',yr:2018},['1'],L,null),null);
 assert.strictEqual(N({n:'현대',jb:'3',yr:1990},['1'],L,300),null);assert.strictEqual(N({n:'한빛',jb:'3',yr:2000},['1'],L,100),null);
 assert.strictEqual(N({n:'(1)',jb:'3'},['1'],[{b:'1',l:'5',n:'1',hh:10}],10),null);
 // 세대수가 달라도 사용승인 달이 같고 관리사무소가 더 많이 맡으면 잇는다. 관리사무소 지번에 다른 단지가 있으면 합친 수가 맞아야 한다
 const W=[{b:'1',l:'1560-62',n:'아이원',hh:374,u:'200611'},{b:'1',l:'957',n:'늘푸른',hh:735,u:'199106'},{b:'1',l:'',n:'더베스트',hh:414,u:'202012'},{b:'1',l:'56-1',n:'리버',hh:606,u:'201802'},{b:'1',l:'443-2',n:'그랑블',hh:8,u:'202009'}];
 const H={1:['가동',[['1560-61','아이원',1,4,238,'200611'],['1560-62','아이원',1,3,136,'200611'],['957','늘푸른',1,4,673,'199106'],['958','시영',1,6,615,'199106'],['','더베스트',1,3,360,'202012'],['','다른새단지',1,2,500,'202301'],['56-1','리버상가',2,1,9,'201802']]]};
 const at=(n,jb,hh,built)=>N({n,jb,yr:Number(built.slice(0,4))},['1'],W,hh,{hh,built},H);
 assert.strictEqual(at('아이원','1560-61',238,'200611').hh,374);assert.strictEqual(at('늘푸른','958',615,'199106'),null);
 assert.strictEqual(at('더베스트','가-',360,'202012').hh,414);assert.strictEqual(at('리버','1553',502,'201802').hh,606);
 assert.strictEqual(at('리버','1553',502,'201803'),null);assert.strictEqual(at('그랑블','949',280,'202009'),null);
 assert.strictEqual(N({n:'리버',jb:'1553',yr:2018},['1'],W,502),null)}
// 없는 값은 지어내지 않고 확인 필요에 모은다
const none={base:null,m:null,l:null,fee:null,floor:null,soon:true},villa={ty:'빌라',n:'가',ar:50};
assert(/확인 필요.*난방.*받는 중/s.test(T.buildingHTML(villa,none)));assert(/확인 필요/.test(T.storyHTML(villa,none,null)));
// 공시가격이 없으면 공식 사이트를 알려 준다. 공시가격만 없을 때는 "집을 볼 때 물어보세요"를 적지 않는다. 오피스텔은 공시가격 줄이 없다.
// 좁은 화면에서 낱말 가운데가 끊기지 않게 사이트 이름과 "열기"를 따로 묶는다.
{const web='href="https://www.realtyprice.kr/" target="_blank" rel="noopener noreferrer"><span class="nb">부동산공시가격알리미</span> <span class="nb">열기 ↗</span></a>',full={used:'202106',hh:100,dong:2,top:20,park:150,heat:'지역난방',lift:4,frame:'철근콘크리트',by:'가건설',tel:'02-555-0101',n:'가',k:'A',u:'202106'};
 const many=T.buildingHTML(villa,none);assert(many.includes('물어보세요.<br><a class="hfWeb" '+web));
 const one=T.buildingHTML({n:'가',ar:59,yr:2021},{...none,soon:false,m:full,fee:[202610,1e7,0,0,0,0,0,0,0]});
 assert(/확인 필요<\/dt><dd><em>공시가격<\/em><small><a class="hfWeb"/.test(one)&&one.includes(web)&&!/물어보세요/.test(one),one.slice(-400));
 assert(!/공시가격/.test(T.buildingHTML({ty:'오피스텔',n:'가',ar:30},none)));
 // 공시된 호수가 세대수보다 적으면 몇 호의 값인지 밝힌다. 거의 같으면(5% 안) 적지 않는다.
 const pr=(hh,n)=>T.buildingHTML({n:'가',ar:59.5,yr:2021},{...none,soon:false,base:{no:'1',name:'가',hh,prices:[[59.5,n,90000,120000],[84,10,150000,160000]]}});
 assert(pr(1446,1297).includes('시세가 아니에요. 전체 1,446세대 가운데 1,307호의 공시가격 기준이에요.'),pr(1446,1297));assert(!/기준이에요/.test(pr(1446,1380))&&/공시가격/.test(pr(1446,1380)));
 // 부대시설에 같은 말이 두 번 적혀 있어도 한 번만 보인다
 const twice=T.buildingHTML({n:'가'},{...none,soon:false,m:{...full,fac:['관리사무소','기타','헬스장','기타']}});assert(twice.includes('관리사무소, 기타, 헬스장</dd>'),twice)}
const l={...none,l:{top:4,lift:0,park:6,hh:8,frame:'철근콘크리트'},soon:false};
assert(/승강기 없음/.test(T.storyHTML(villa,l,null))&&/한 집에 0\.75대/.test(T.buildingHTML(villa,l)));
// 관리비는 세 항목의 합이고 기준 달을 함께 적는다
const fee={...none,m:{k:'A',heat:'개별난방',hh:100},fee:['202610',100000,90000,10000,[180000,'202605'],[250000,'202601'],10]};
assert(/한 집에 20만원.*2026년 10월.*18만원\(5월\).*25만원\(1월\)/s.test(T.buildingHTML({n:'가'},fee)));
// 자료를 못 받은 것과 정말 없는 것을 구별한다
const at={n:'가',ll:[37.5,127]};assert(/1\.5km 안에 없음/.test(T.aroundHTML(at,{got:{},ok:true,schools:true,big:true},none)));
assert(!/안에 없음/.test(T.aroundHTML(at,{got:{},ok:false,schools:false,big:false},none)));assert(/정확한 위치를 아직/.test(T.aroundHTML(at,null,none)));
assert(!/한 집에/.test(T.buildingHTML({...villa,ty:'오피스텔'},l)));
// 걷는 시간을 모르면 직선거리로 대신하고 직선이라고 밝힌다
window.X_road={link:(n,p,m,q,w,t)=>'<a href="'+w+'">'+t+'</a>'};
const got={es:[{name:'나초등학교',m:310,ll:[37.501,127]}],p:[{name:'다약국',m:240,ll:[37.502,127]}]},some={got,ok:true,schools:true,big:true};
for(const n of [some,{...some,walk:{es:[{n:'나초등학교',min:6,ll:[37.501,127]}],ms:[],hs:[]}}]){const h=T.aroundHTML(at,n,none);assert(/다약국.*직선 약 250m/s.test(h)&&/실제 길이 아닌 직선거리/.test(h));assert.strictEqual(/나초등학교.*걸어서 약 6분/.test(h),!!n.walk);assert.strictEqual(/직선 약 300m/.test(h),!n.walk)}
assert.strictEqual(T.far(640,true),'직선 약 600m');
// 재건축 단계는 이어진 구역이 있을 때만 적고, 없으면 아무 말도 하지 않는다. 기준일을 함께 적는다
const zone={...none,soon:false,renew:['조합설립 인가','재건축','은마아파트',5893,'2026-05-18','']},zh=T.buildingHTML({n:'가'},zone);
assert(/재건축 단계<\/dt><dd>조합설립 인가.*5,893세대 계획.*2026\.05 기준/s.test(zh)&&!/정비사업|재건축|재개발/.test(T.buildingHTML({n:'가'},{...none,soon:false})));
// 관리사무소 전화는 누르면 걸리고, 없으면 줄을 만들지 않는다
const th=T.buildingHTML({n:'가'},{...none,m:{k:'A',tel:'02-722-4433'}});assert(/href="tel:027224433">02-722-4433</.test(th)&&!/관리사무소/.test(zh));
// 학원은 반경 1km 안의 수를 적는다
assert(/교과 학원<\/dt><dd[^>]*>(<span>)?가수학.*반경 1km 안 1곳/s.test(T.aroundHTML(at,{...some,got:{...got,a:[{name:'가수학',m:200,ll:[37.501,127]},{name:'나영어',m:1300,ll:[37.51,127]}]}},none)));
// 유치원은 가까운 곳과 반경 1km 안의 수, 그중 국공립 수를 적는다. 자료를 못 받았으면 없다고 하지 않는다
const kg={...some,kinder:true,got:{...got,y:[{name:'가유치원',m:300,ll:[37.502,127],more:1},{name:'나유치원',m:800,ll:[37.507,127]},{name:'다유치원',m:1400,ll:[37.512,127],more:1}]}},kh=T.aroundHTML(at,kg,none);
assert(/유치원<\/dt><dd[^>]*>(<span>)?가유치원.*직선 약 300m.*반경 1km 안 2곳 \(국공립 1곳\)/s.test(kh),kh);
// 자주 보는 여섯 가지만 먼저 보이고 나머지는 접힌다. 직선거리는 그곳까지의 길찾기 링크이고 "길찾기로 확인" 줄은 되풀이하지 않는다.
assert(/공원<\/dt>.*<details data-hf-fold="rest"><summary>주변 시설 12가지 더 보기<\/summary><dl><div><dt>유치원/s.test(kh)&&/<a href="walk">직선 약 300m<\/a>/.test(kh)&&!/<br>길찾기|>길찾기로 확인 ↗/.test(kh),kh);
assert(/유치원<\/dt><dd><em>1\.5km 안에 없음/.test(T.aroundHTML(at,{...some,kinder:true},none))&&/확인 필요<\/dt><dd><em>[^<]*유치원/.test(T.aroundHTML(at,some,none)));
// 유치원은 접힌 줄의 맨 앞에 온다(초등학교는 먼저 보이는 여섯 가지에 든다).
assert(kh.indexOf('초등학교</dt>')<kh.indexOf('data-hf-fold="rest"')&&kh.indexOf('data-hf-fold="rest"')<kh.indexOf('유치원</dt>'));
// 칸 자료에 아직 없는 종류는 없다고 하지 않고 확인 필요로 남긴다
const part=T.aroundHTML(at,{got:{},ok:true,schools:true,big:true,kinder:true},none,{near:{count:{p:5}}});
assert(/약국<\/dt><dd><em>1\.5km 안에 없음/.test(part)&&!/교과 학원<\/dt><dd><em>1\.5km 안에 없음/.test(part)&&/확인 필요<\/dt><dd><em>[^<]*교과 학원/.test(part));
// 관리사무소가 적은 홈페이지는 여럿이 쓰는 서비스 주소만 누를 수 있고, 그 밖의 주소는 글로만 보인다. 주소가 아닌 것은 줄을 만들지 않는다
assert(/href="http:\/\/seohan1\.aptner\.com" target="_blank" rel="noopener noreferrer">새 창으로 열기 ↗<\/a><small>seohan1\.aptner\.com<br>/.test(T.webRow('http://seohan1.aptner.com')));
assert(!/<a /.test(T.webRow('http://www.palaceapt.co.kr'))&&/www\.palaceapt\.co\.kr<small>.*연결하지 않았어요/.test(T.webRow('http://www.palaceapt.co.kr')));
assert(!/<a /.test(T.webRow('http://xapti.co.kr'))&&/<a /.test(T.webRow('http://가.apti.co.kr')));
assert.strictEqual(T.webRow('javascript:alert(1)')+T.webRow('http://a.co.kr/"x')+T.webRow(''),'');
const desk={...none,soon:false,m:{k:'A',tel:'02-722-4433'},desk:['2612','http://seohan1.aptner.com',1,2,'신림선','서원역']},dh=T.buildingHTML({n:'가'},desk);
assert(dh.indexOf('관리사무소</dt>')<dh.indexOf('홈페이지</dt>')&&!/홈페이지/.test(th));
// 버스는 관리사무소가 적은 걷는 시간을 덧붙이고, 지하철은 잰 값이 없을 때만 덧붙인다
// 소독 횟수는 관리사무소가 적었을 때만 보이고, 0이면 줄이 없다
assert(/소독<\/dt><dd>한 해 8번<small>분무식, 독이식\. 관리사무소가 적은 값이에요\./.test(T.buildingHTML({n:'가'},{...desk,desk:['2612','',0,0,'','',8,'분무식, 독이식']}))&&!/소독/.test(T.buildingHTML({n:'가'},{...desk,desk:['2612','',0,0,'','',0]}))&&!/소독/.test(dh));
const bh=T.aroundHTML(at,{...some,got:{...got,b:[{name:'가정류장',m:120,ll:[37.501,127]}]}},desk);
assert(/버스정류장.*관리사무소가 적은 값: 걸어서 5분 안/s.test(bh)&&!/신림선/.test(bh));
window.X_stnText=()=>'';const rh=T.aroundHTML(at,some,desk);window.X_stnText=()=>'가역 걸어서 약 8분';
assert(/지하철역.*관리사무소가 적은 값: 신림선, 서원역, 걸어서 5~10분/s.test(rh)&&/관리사무소가 적은 값이에요/.test(T.aroundHTML(at,null,desk))&&!/관리사무소가 적은/.test(T.aroundHTML(at,some,none)));
// 반경 안의 수는 화면에 적는 거리와 같은 눈금으로 센다
assert(/약국<\/dt>.*직선 약 1km.*반경 1km 안 1곳/s.test(T.aroundHTML(at,{...some,got:{p:[{name:'먼약국',m:1020,ll:[37.509,127]}]}},none))&&/반경 1km 안 없음/.test(T.aroundHTML(at,{...some,got:{p:[{name:'먼약국',m:1030,ll:[37.509,127]}]}},none)));
// 한 집당 주차는 주차 대수와 같은 자료의 세대수로 나눈다. 관리사무소가 맡은 세대수가 단지 목록과 다르면 그 수를 밝힌다
{const money=['202610',100000,90000,10000,[180000,'202605'],[250000,'202601'],10];
 const wide={...none,soon:false,base:{hh:320,no:1},m:{k:'A',hh:960,park:1056},fee:money},h=T.buildingHTML({n:'가'},wide);
 assert(/1,056대/.test(h)&&/한 집에 1\.1대 \(관리사무소가 맡은 960세대 기준\)/.test(h)&&!/3\.3대/.test(h));
 assert(/한 집에 20만원/.test(h)&&/관리사무소가 맡은 960세대의 전체 금액을 나눈 값이라 면적에 따라 달라요/.test(h));
 assert(/한 집에 1\.1대/.test(T.storyHTML({n:'가'},wide,null)));
 // 어느 관리사무소의 값인지 이름을 밝힌다(임대동만 맡은 곳, 옆 지번까지 맡은 곳)
 {const named=T.buildingHTML({n:'가'},{...wide,m:{...wide.m,n:'라이프,청구<신동아>'}});
  assert(/한 집에 1\.1대 \(라이프,청구&lt;신동아&gt; 관리사무소가 맡은 960세대 기준\)/.test(named)&&/라이프,청구&lt;신동아&gt; 관리사무소가 맡은 960세대의 전체 금액을 나눈 값이라/.test(named),named)}
 const same=T.buildingHTML({n:'가'},{...none,soon:false,base:{hh:320,no:1},m:{k:'A',hh:322,park:400},fee:money});
 assert(/한 집에 1\.24대/.test(same)&&!/관리사무소가 맡은/.test(same)&&/전체 금액을 세대수로 나눈 값이라 면적에 따라 달라요/.test(same));
 // 단지의 일부만 맡은 관리사무소(임대동)의 값도 그대로 보이고, 맡은 세대수를 밝힌다
 const part=T.buildingHTML({n:'가'},{...none,soon:false,base:{hh:1369,no:1},m:{k:'A',hh:333,park:293,tel:'02-123-4567'},fee:money});
 assert(/02-123-4567/.test(part)&&/한 집에 0\.87대 \(관리사무소가 맡은 333세대 기준\)/.test(part)&&/한 집에 20만원/.test(part));
 // 이름으로 이은 관리사무소가 옆 지번까지 맡았으면(far) 이 지번의 주차 대수와 승강기 수는 건축물대장 값을 쓰고, 대장에 없을 때만 관리사무소 값을 밝혀 적는다
 {const far={...none,soon:false,far:true,base:{hh:58,no:1},m:{k:'A',n:'센트레빌',hh:147,park:159,lift:7,tel:'02-123-4567'},l:{hh:58,park:66,lift:3},fee:money},h=T.buildingHTML({n:'가'},far);
  assert(/66대<small>한 집에 1\.13대<\/small>/.test(h)&&/승강기<\/dt><dd>3대/.test(h)&&/센트레빌 관리사무소가 맡은 147세대의 전체 금액을 나눈 값이라/.test(h)&&/02-123-4567/.test(h),h);
  const bare=T.buildingHTML({n:'가'},{...far,l:{hh:58,lift:0}});
  assert(/159대<small>한 집에 1\.08대 \(센트레빌 관리사무소가 맡은 147세대 기준\)<\/small>/.test(bare)&&/승강기<\/dt><dd>7대/.test(bare),bare);
  // 같은 지번의 관리사무소(far가 아님)는 전과 같이 관리사무소 값을 먼저 쓴다
  assert(/159대/.test(T.buildingHTML({n:'가'},{...far,far:false}))&&/승강기<\/dt><dd>7대/.test(T.buildingHTML({n:'가'},{...far,far:false})))}
 // 관리사무소가 세대수를 잘못 적은 단지: 자료를 만들 때 바로잡은 세대수(관리비의 여덟째 값)가 있으면 그 수로 나눈 관리비를 보이고, 주차도 그 수로 나눈다
 const fixed=T.buildingHTML({n:'가'},{...none,soon:false,base:{hh:554,no:1},m:{k:'A',hh:9,park:514,tel:'02-123-4567'},fee:[...money,554]});
 assert(/한 집에 20만원/.test(fixed)&&/전체 금액을 세대수로 나눈 값이라/.test(fixed)&&/514대<small>한 집에 0\.92대<\/small>/.test(fixed)&&!/관리사무소가 맡은/.test(fixed),fixed);
 // 바로잡을 길이 없어 표시만 된 단지(0)와, 층마다 50세대가 넘어야 나오는 세대수는 그 수로 나눈 관리비를 보이지 않는다. 주차는 단지 목록의 세대수로 나누고 전화는 그대로다
 for(const b of [{...none,soon:false,base:{hh:554,no:1},m:{k:'A',hh:9,park:514,tel:'02-123-4567'},fee:null,doubt:true},{...none,soon:false,base:{hh:261,no:1,dong:3},floor:[9,9,3],m:{k:'A',hh:2610,d:3,park:138,tel:'02-123-4567'},fee:money}]){
  const h=T.buildingHTML({n:'가'},b);assert(/한 집에 0\.(92|52)대/.test(h)&&!/만원/.test(h)&&/관리비<\/dt><dd>확인 필요<small>관리사무소 자료의 세대수가 맞지 않아 한 집당 값을 셈하지 못했어요/.test(h)&&/02-123-4567/.test(h),h);assert(/주차 한 집에 0\.(92|52)대/.test(T.storyHTML({n:'가'},b,null))&&!/관리비/.test(T.storyHTML({n:'가'},b,null)))}
 // 한 집에 6대가 넘게 나오면 한 집당 대수 대신 까닭을 적는다. 주차 대수는 그대로 보인다
 const crowd=T.buildingHTML({n:'가'},{...none,soon:false,base:{hh:20,no:1},m:{k:'A',hh:20,park:181},fee:null});
 assert(/181대<small>세대수에 비해 많아요\. 상가나 오피스텔과 함께 쓰는지, 잘못 적힌 값인지 확인하세요\.<\/small>/.test(crowd)&&!/한 집에/.test(crowd));
 // TV 수신료를 낸 집이 세대수보다 조금 많은 단지는 관리비를 그대로 보이고 높게 보일 수 있다고 알린다
 const mixed=T.buildingHTML({n:'가'},{...none,soon:false,base:{hh:299,no:1},m:{k:'A',hh:299},fee:[...money,0,1]});
 assert(/한 집에 20만원/.test(mixed)&&/면적에 따라 달라요\. 세대수에 없는 집이나 상가 몫이 함께 들었을 수 있어요\./.test(mixed)&&!/함께 들었을/.test(fixed));
 // 사람이 적다가 틀린 층수(지하 21층, 200층)는 적지 않는다
 const typo=T.buildingHTML({n:'가'},{...none,soon:false,m:{k:'A',hh:100,top:200,low:21}});assert(!/200층|지하 21층/.test(typo)&&/확인 필요.*층수/s.test(typo));
 assert(/지하 3층까지/.test(T.buildingHTML({n:'가'},{...none,soon:false,m:{k:'A',hh:100,top:20,low:3}})))}
// 관리사무소 자료와 건축물대장이 둘 다 있으면 관리사무소가 적지 않은 칸을 대장 값으로 채우고, 구조는 대장을 따른다
{const both=T.buildingHTML({n:'가'},{...none,soon:false,m:{k:'A',hh:100,top:10,frame:'철골철근콘크리트구조',hall:'계단식',park:120},l:{lift:4,frame:'철근콘크리트구조',quake:1,hh:100,park:90}});
 assert(/승강기<\/dt><dd>4대/.test(both)&&/구조<\/dt><dd>철근콘크리트<small>계단식 · 내진설계 적용/.test(both)&&/주차<\/dt><dd>120대/.test(both),both)}
// 같은 지번의 다른 단지 관리사무소는 잇지 않는다: 세대수가 3분의 2가 안 되고, 지은 달이 다르고, 이름도 다른 단지일 때만
{const O=T.otherHome,reg=(hh,built,name)=>({hh,built,name});
 assert(O({n:'장미3차',hh:120,u:'197908'},reg(1302,'198408','장미2'),{n:'장미2'}));
 assert(O({n:'양지마을 금호 6단지 아파트',hh:158,u:'199204'},reg(918,'199303','양지마을(1단지)(금호)'),{n:'양지마을(금호1)'}));
 assert(O({n:'밀양대우아파트',hh:450,u:'199406'},reg(950,'199905','유성청구타운'),{n:'유성청구타운'}));
 assert(O({n:'월성삼정그린코아카운티',hh:202,u:'202206'},reg(1392,'202204','월성삼정그린코아에듀파크'),{n:'월성삼정그린코아에듀파크'}));
 // 이름과 세대수가 다른 지번의 단지와 꼭 같은 관리사무소는 그 단지의 것이다. 두 단지를 함께 맡아 세대수가 다르면 그대로 잇는다
 {const homes={1:['평내동',[['661','평내호평역대명루첸포레스티움',1,8,1008,'202006','','A'],['667','e편한세상평내메트로원',1,10,1108,'202206','','B'],['973','일산동문(3)',1,3,222,'199710','','C']]]};
  assert(O({n:'e편한세상 평내 메트로원',hh:1108,u:'202206'},reg(1008,'202006','평내호평역대명루첸포레스티움'),{n:'평내호평역대명루첸포레스티움',jb:'661'},['1'],homes));
  assert(!O({n:'일산동문(3)',hh:889,u:'199710'},reg(667,'199710','일산동문(2)'),{n:'일산동문(2)',jb:'960-6'},['1'],homes))}
 // 단지의 일부(2단지, 임대동, B동)나 세대수만 잘못 적은 같은 단지는 잇는다
 assert(!O({n:'평화주공2단지아파트',hh:1350,u:'199110'},reg(2118,'199204','평화주공1,2'),{n:'평화주공1,2'}));
 assert(!O({n:'왕십리텐즈힐1단지(임대)',hh:333,u:'201504'},reg(1369,'201504','텐즈힐(1단지)'),{n:'텐즈힐(1단지)'}));
 assert(!O({n:'한라궁전 B동 아파트',hh:119,u:'198912'},reg(208,'199204','한라궁전맨션'),{n:'한라궁전맨션'}));
 assert(!O({n:'원효산호',hh:9,u:'197704'},reg(554,'197704','산호'),{n:'산호'}));
 assert(!O({n:'라이프,청구,신동아',hh:960,u:'199303'},reg(320,'199210','라이프'),{n:'라이프'}));
 assert(!O({n:'오치삼익2차',hh:165,u:'199110'},reg(519,'199206','삼익'),{n:'삼익'}))}
// 버스가 서지 않는 점, 시험용 이름, 아직 없는 곳은 세지 않는다. 옛 이름이 붙은 곳과 임시 정류장은 센다
for(const n of ['운중교차로(미정차)','기점출발(미정차)','석수IC(경유)','남동IC(미경유)','합정역(가상)','(가상)양산JC','부두(가상1)','서귀포버스터미널(가상정류소)','가상정류장3','임시노선','test0721','TEST2019','테스트 정류장20230104','당수지구상업부지(예정)','명칭예정지','(가칭)신동아아파트'])assert.strictEqual(T.counted('b',n),false,n);
for(const n of ['운중동행정복지센터','(구)읍사무소','(임시)브레인시티','외북동B10(임시)','가상리창고','시청 신청사예정지','오룡리 마을회관(만수리 263번 경유)','공영차고지','후평동종점'])assert.strictEqual(T.counted('b',n),true,n);
for(const n of ['신양소공원(가칭)','임시소공원1','예정'])assert.strictEqual(T.counted('k',n),false,n);assert(T.counted('k','JC 소공원')&&T.counted('p','테스트약국'));
// 소아청소년과 전문의가 있는 의원은 그 뜻대로 적는다(의원 이름이 소아과로 읽히지 않게)
{const h=T.aroundHTML(at,{got:{d:[{name:'가내과의원',m:200,ll:[37.501,127]},{name:'나이비인후과의원',m:900,more:1,ll:[37.505,127]}]},ok:true,schools:true,big:true},none);assert(/소아청소년과 전문의 있음: 나이비인후과의원 직선 약 900m/.test(h)&&!/소아과 전문의 나/.test(h))}
// 가장 가까운 의원이 바로 그 의원이면 이름과 거리를 되풀이하지 않는다
{const h=T.aroundHTML(at,{got:{d:[{name:'나이비인후과의원',m:300,more:1,ll:[37.502,127]},{name:'가내과의원',m:600,ll:[37.504,127]}]},ok:true,schools:true,big:true},none);assert(/소아청소년과 전문의가 있는 곳이에요/.test(h)&&!/전문의 있음: 나이비인후과의원/.test(h))}
console.log('집 정보 시험 통과');
// 건물 정보는 바로 닿는 것만 먼저 보이고, 나머지는 접힌 곳에 한 번씩 그대로 있다
{const h=T.buildingHTML({n:'가',ar:59,yr:2021},{...none,soon:false,m:{hh:100,d:2,top:20,park:150,heat:'지역난방',lift:4,tel:'02-555-0101',run:'위탁관리',by:'가건설',n:'가',k:'A',u:'202106'}}),i=h.indexOf('data-hf-fold="bmore"');
 assert(i>0);for(const k of ['건설사','관리사무소','관리 방식'])assert(h.indexOf('<dt>'+k)>i&&h.split('<dt>'+k).length===2,k);assert(/<dt>(세대수|주차|난방)/.test(h.slice(0,i)))}
