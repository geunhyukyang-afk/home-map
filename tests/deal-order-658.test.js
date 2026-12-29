// 105.658 단지 창: 실거래 묶음이 먼저, 위치와 단지 묶음이 다음. 바깥 지도는 한 자리에, 국토교통부 확인은 자료 안내 안에.
const {test}=require('node:test'),A=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=require('./_full.js')(),b=html.slice(html.indexOf('function dealHTML(id,ar){'),html.indexOf('window.X_dealAt=()=>'));
const at=k=>{const i=b.indexOf(k);A.ok(i>0,k);return i};
test('묶음 순서',()=>{const L=['<table class="trt">',"SF('series'","SF('kb'",'class="dealPay"','class="shPart"','class="dealMap"','class="listLinks"','commuteButton(a)',"SF('fact'","SF('story'","SF('course'","SF('broker'","SF('src'"].map(at);A.deepEqual(L,[...L].sort((x,y)=>x-y))});
test('있던 것은 한 번씩 그대로 있다',()=>{for(const k of ["SF('story'","SF('recwhy'","SF('series'","SF('floor'","SF('kb'","SF('near'","SF('rent'","SF('fact'","SF('course'","SF('broker'","SF('src'",'window.X_area(a)','window.commuteButton(a)','X_prefCheck','recordNote(a,u,null)',"hcPlacement('deal')",'data-start-home','data-direct-loan','kbland.kr/map','map.naver.com','map.kakao.com'])A.equal(b.split(k).length,2,k)});
test('국토교통부 확인은 자료 안내 안에 있다',()=>A.ok(at('class="x-fd-lk"')>at("SF('src'")&&at('class="x-fd-lk"')<at("hcPlacement('deal')")));
test('접힌 줄은 두 묶음 안에 있고, 안의 것을 바로 보여야 할 때는 묶음부터 펼친다',()=>{
 const a=at("SM('dealmore'"),z=at('class="dealPay"'),c=at("SM('placemore'"),y=at("SF('src'");
 for(const k of ["SF('recwhy'","SF('floor'","SF('series'","SF('kb'","SF('near'","SF('rent'"])A.ok(at(k)>a&&at(k)<z,k);
 for(const k of ["SF('story'","SF('course'","SF('broker'",'window.X_area(a)'])A.ok(at(k)>c&&at(k)<y,k);
 A.ok(html.includes("closest?.('details:is(.shFold,.shMore)')"));A.ok(at('위치 자료 · 소상공인')>y,'위치 자료의 출처는 자료 안내에 있다');A.ok(b.includes('대략 위치예요.'),'대략 위치라는 말은 바로 보인다')});
