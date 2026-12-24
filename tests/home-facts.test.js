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
// 없는 값은 지어내지 않고 확인 필요에 모은다
const none={base:null,m:null,l:null,fee:null,floor:null,soon:true},villa={ty:'빌라',n:'가',ar:50};
assert(/확인 필요.*난방.*받는 중/s.test(T.buildingHTML(villa,none)));assert(/확인 필요/.test(T.storyHTML(villa,none,null)));
const l={...none,l:{top:4,lift:0,park:6,hh:8,frame:'철근콘크리트'},soon:false};
assert(/승강기 없음/.test(T.storyHTML(villa,l,null))&&/한 집에 0\.75대/.test(T.buildingHTML(villa,l)));
// 관리비는 세 항목의 합이고 기준 달을 함께 적는다
const fee={...none,m:{k:'A',heat:'개별난방'},fee:['202610',100000,90000,10000,[180000,'202605'],[250000,'202601'],10]};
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
console.log('집 정보 시험 통과');
