// 105.652 청약: 매매와 전월세에서 고른 지역이 이어지고, 줄마다 분양가가 보인다.
const {test}=require('node:test'),A=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const src=cut('const apSd=()=>','window.X_apFollow=');
const make=o=>new Function('o','const {APW,NAT,AF,NATSEL,estPick}=o,estArea=()=>o.at,pickedSd=()=>o.sd||"",areaName=()=>o.name||"";'+src+';return {sd:apSd(),all:apAll(),place:apPlace()}')({APW:{all:false},NAT:{d:{경기:{sg:{}},서울:{sg:{}}}},AF:{rg:[]},NATSEL:[],estPick:'',...o});
test('매매 목록에서 고른 시도를 청약이 이어 쓴다',()=>A.deepEqual(make({at:'경기',estPick:'경기'}),{sd:'경기',all:false,place:'경기'}));
test('홈에서 고른 지역만 있으면 그 지역 그대로',()=>A.equal(make({at:'서울',sd:'서울',AF:{rg:['서울']},name:'서울'}).place,'서울'));
test('시군구를 여러 곳 골랐으면 지난번 시도로 덮지 않는다',()=>A.equal(make({at:'경기',NATSEL:['11110','41110'],name:'종로구 외 1'}).place,'종로구 외 1'));
test('청약에서 전국을 고르거나 목록을 전국으로 두면 전국',()=>{A.equal(make({APW:{all:true},at:'경기',estPick:'경기'}).place,'');A.equal(make({at:'전국',estPick:'전국',name:'서울'}).place,'')});
const low=new Function(cut('const eok=s=>','\n')+cut('const area=k=>','\n')+cut('const apLow=x=>','\n')+';return apLow')();
test('가장 싼 주택형의 값과 넓이를 짝으로 보인다',()=>{const p=low({cat:'분양',price:[['84A','8.2억',[84.9,110,3]],['59A','5.0785억',[59.9,80,2]]]});A.equal(p.P,50785);A.equal(p.ar,59.9);A.equal(p.more,true)});
test('임대와 분양가 미정에는 금액을 만들지 않는다',()=>{A.equal(low({cat:'임대',price:[['59A','5억']]}),null);A.equal(low({cat:'분양'}),null);A.equal(low({cat:'분양',price:[['59A','사업주체 문의']]}),null)});
test('금액 기준과 출처를 목록 위에 적는다',()=>A.ok(html.includes('주택형별 최고 분양가 · 청약홈')));
