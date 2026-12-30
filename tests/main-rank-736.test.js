// 메인: 앱을 켜면 그 동네 맛집 순위가 바로 보인다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),html=require('./_full.js')();
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const src=cut('const RKS=new Map()',"document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rkc]')");
const make=(P,ids,known,over={})=>{const w={ShopRate:{rank:()=>new Promise(()=>{})},DateMedia:{match:()=>null}};const f=new Function('window','ShopRate','dHere','DTAT','DTOWNS','DTV','DPK','DateMedia','dsNear','plOfTour','openV','onDate','dSet','$','esc','RH','plLoveRail','dStory','dKind','srSlot','nearMine','dSpot','NAT','setTimeout','DCF','dTopNow','document','const plNope=()=>false,pkTop=()=>"",msRow=()=>"",dView=()=>"";'+src+';return {RKS,rkSet,html:dRankHTML,cat:c=>RKC=c}');
 return f(w,w.ShopRate,()=>({src:'start'}),()=>0,[['서울숲','서울','성동구',[37.5,127]]],{0:P},{by:{}},{photo:p=>'<img '+p.id+'>'},L=>L,p=>({id:p.id,name:p.name,tour:p,dist:p.dist}),()=>null,()=>true,()=>{},()=>null,String,{fmtDist:d=>d+'m'},()=>'',()=>'',()=>'',()=>'',()=>'',()=>null,null,()=>{},false,()=>false,{addEventListener(){},querySelector:()=>null})};
const P={food:[{id:'a',name:'가',dist:10},{id:'b',name:'나',dist:20},{id:'c',name:'다',dist:30,whole:true}],cafe:[],date:[{id:'d',name:'공원',dist:5}]};
test('순위가 나오기 전에는 자리만, 나온 뒤에는 점수 높은 곳부터 번호가 붙는다',()=>{
 const m=make(P);A.match(m.html(),/rkW/);const k=m.rkSet().key,ids=['b','a','c'];ids.known=2;m.RKS.set(k,{ids});const h=m.html();
 A.match(h,/서울숲 맛집 순위/);A.ok(h.indexOf('나</strong>')<h.indexOf('가</strong>'));A.equal((h.match(/srNo/g)||[]).length,2,'점수를 모르는 곳에는 번호가 없다')});
test('순위를 못 내면 가까운 순이라고 말한다',()=>{const m=make(P);m.RKS.set(m.rkSet().key,{no:1});const h=m.html();A.match(h,/가까운 순서/);A.ok(!h.includes('srNo'))});
test('가 볼 곳은 순위를 매기지 않는다',()=>{const m=make(P);m.cat('date');const h=m.html();A.ok(h.includes('서울숲 가 볼 곳</h2>')&&!h.includes('srNo'))});
test('고치면 안 되는 사진은 자르지 않는다',()=>{const m=make(P);m.RKS.set(m.rkSet().key,{no:1});A.match(m.html(),/rkP w/);A.match(html,/\.rkP\.w img\{height:auto;object-fit:contain\}/);A.match(html,/\.rwP>\.w img\{object-fit:contain/)});
