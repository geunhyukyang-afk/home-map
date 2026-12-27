// 데이트: 사진과 영상은 자료가 있을 때만, 맞는 가게에만
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const M=require('../app/date-media.js');
const rails=DPK=>new Function('dHere','DPK','window','dCourse','dNearPhoto','DCATS','esc','dKind','pairOn','usCache','RHLOCK',"const plOfTour=p=>p,planToday=()=>'2026-12-27',DCK={},document={addEventListener(){}},RH={fmtDist:d=>d+'m',picsOf:()=>[]},rhOf=()=>[],DFN={},DateMedia=window.DateMedia;"+cut('const plRail=','const plTourOf=')+'const dSky=()=>null,plLoveRail=()=>"",srSlot=()=>"",nearMine=()=>"",dSpot=()=>null,NAT=null;'+cut('const dsNear=','function dStartHTML(){')+cut('function dFoodRows(L){','function dPaint(){')+'return dRails()')(()=>({ll:[37.5,127],name:'연남동'}),DPK,{DateMedia:M},()=>[{x:{id:'1'}}],()=>'',[['food','맛집'],['cafe','카페']],x=>String(x),x=>x.k,()=>false,new Map(),'');
const by={food:[{id:'1',name:'가',k:'한식',cat:'음식점 > 한식',dist:10},{id:'2',name:'나',k:'국수',cat:'음식점 > 한식 > 국수',dist:20}],cafe:[]};
test('자료가 없으면 사진과 영상 자리를 만들지 않는다',()=>{
 const h=rails({status:'ok',by,see:'cafe',pics:null,clips:null});
 A.equal(/dmRow|한국관광공사|영상/.test(h),false);A.ok(h.includes('<b>나</b>')&&h.includes('<b>가</b>'));A.equal(h.includes('카페'),false,'빈 종류는 건너뛴다');
 A.equal(h.includes('dcP'),false,'사진이 없으면 색 네모로 자리를 메우지 않는다');
});
test('사진이 있으면 출처와 함께 보인다',()=>{
 A.match(rails({status:'ok',by:{...by,food:by.food.map(x=>({...x,lat:1,lng:1}))},see:'food',pics:{food:[{id:'t',name:'나',lat:1,lng:1,pic:'https://a.visitkorea.or.kr/a.jpg'}],cafe:[],date:[]},clips:null}),/dcP[\s\S]*한국관광공사/);
});
test('그림을 바깥에서 불러온다는 것을 개인정보 안내에 적고, 부품을 함께 싣는다',()=>{
 for(const f of ['index.html','privacy.html'])A.ok(fs.readFileSync(path.join(__dirname,'../app',f),'utf8').includes('누르기 전에도 유튜브와 한국관광공사 서버에서 불러오며'),f);
 A.ok(html.includes('src="date-media.js"')&&fs.readFileSync(path.join(__dirname,'../app/sw.js'),'utf8').includes("'date-media.js'"));
});
