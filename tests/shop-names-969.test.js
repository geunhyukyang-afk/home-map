// 가게 이름: 공공 자료에서 먼저 찾아 저장하고, 카카오에만 있으면 번호와 본인이 친 말만 남긴다. 옛 이름은 본인이 고른 것만 바꾼다.
const test=require('node:test'),A=require('node:assert/strict'),B=require('../app/shop-base.js'),K=require('../app/date-ask.js');
const S=require('./_full.js')(),cut=(a,b)=>{const i=S.indexOf(a),j=S.indexOf(b,i);A.ok(i>0&&j>i,a);return S.slice(i,j)};
const RH={inKorea:(a,b)=>a>33&&a<39&&b>124&&b<132};
const kk={id:'123456',name:'카카오가 준 이름',lat:37.5,lng:127,group:'food',cat:'음식점'},base={id:'b1',name:'공공 가게',base:true,group:'cafe',lat:37.4,lng:127.1};

const stop=new Function('RH',cut('const plHide=','let plSeq=')+cut("const dcCat=",'const dcOrdName=')+cut('const plTq=','const plSame=')+';return plStop')(RH);
test('카카오에서 고른 곳은 번호와 친 말만, 공공 자료에서 고른 곳은 그 이름과 자리를 적는다',()=>{
 A.deepEqual(stop({...kk,tq:' 은행골 가락점 '}),{c:'food',id:'123456',u:1,q:'은행골 가락점'});A.deepEqual(stop(kk),{c:'food',id:'123456',u:1});
 A.deepEqual(stop(base),{c:'cafe',w:'공공 가게',ll:[37.4,127.1]});A.ok(!JSON.stringify([stop(kk),stop({...kk,tq:'가락'})]).includes(kk.name));
 A.ok(!/q:(x|C\[i\]\.x)\.name/.test(S),'카카오 이름을 찾는 말로 적는 곳이 없다');
});

const world=(M,course={})=>{
 const D={items:M,course,toast:[]},marks={a:M};
 const f=new Function('D','marks','plStop','stopT','PLSEEN','RH',`let PLNOC,PLRD;const me='a',DCK={food:'맛집',cafe:'카페',date:'나들이',etc:'장소'},DCO={},DPK={},mk=(u,i)=>marks[u]?.[i]||{},toast=t=>D.toast.push(t),dcCat=x=>x.group,plTq=x=>x.tq||'',
  pubKeep=async(x,v)=>D.pub?{...v,q:D.pub,bl:[37.1,127.1],u:1}:v,store={get:()=>D.course,set:(k,v)=>{D.course=v}},dcLoad=()=>{},
  writeMark=async(k,g)=>{marks.a=D.items=g({items:D.items}).items;return true};`+cut('const dcClean=','const drClean=')+cut('async function plMarkV(','function plOldOpen(')+';return {plMarkV,plOldL,plOldPut}')(D,marks,stop,0,new Map(),RH);
 return {D,...f};
};
test('정리할 곳은 옛 이름이 남은 것과 이름이 없는 것뿐이고, 붙여 넣은 목록과 새로 적은 것은 뺀다',()=>{
 const w=world({'pl-111':{i:'yes',q:'옛 이름',c:'food',at:3},'pl-222':{i:'no',q:'옛 카페',bl:[37,127],c:'cafe',at:2},'pl-333':{i:'yes',q:'',u:1,c:'food',at:1},'pl-444':{i:'yes',q:'새로 친 말',u:1},'pl-555':{i:'yes',q:'붙여 넣은 이름',im:9},'pl-b1':{i:'yes',q:'공공',ll:[37,127]},'apt-1':{i:'yes'},'pl-666':{i:'',q:'뺀 곳'}},{'성남':[{c:'food',id:'777',q:'옛 코스'},{c:'food',id:'888',q:'친 말',u:1},{c:'food',id:'999'}]});
 A.deepEqual(w.plOldL().map(o=>o.id),['111','222','333','777']);
});
test('고른 한 곳만 바꾸고 나머지와 찜한 때는 그대로 둔다',async()=>{
 const M={'pl-111':{i:'yes',q:'옛 이름',c:'food',at:3},'pl-222':{i:'no',q:'옛 카페',bl:[37,127],c:'cafe',at:2}},w=world(M),at=id=>w.plOldL().find(o=>o.id===id);
 A.equal(await w.plOldPut(at('111'),{own:true,name:'우리가 부르는 이름'}),true);A.deepEqual(w.D.items['pl-111'],{i:'yes',at:3,c:'food',q:'우리가 부르는 이름',u:1});A.equal(w.D.items['pl-222'].q,'옛 카페');
 await w.plOldPut(at('222'),base);A.deepEqual(w.D.items['pl-222'],{i:'no',at:2,c:'cafe',q:'공공 가게',u:1,bl:[37.4,127.1]});A.equal(w.plOldL().length,0);
 const v=world({'pl-111':{i:'yes',q:'옛 이름',c:'food',at:3}});A.equal(await v.plOldPut(v.plOldL()[0],kk),false,'친 말이 없으면 바꾸지 않는다');A.equal(v.D.items['pl-111'].q,'옛 이름');
 await v.plOldPut(v.plOldL()[0],{...kk,tq:'은행골'});A.deepEqual(v.D.items,{'pl-123456':{i:'yes',at:3,c:'food',q:'은행골',u:1}});
 const c=world({},{'성남':[{c:'food',id:'777',q:'옛 코스',tm:'12:00'},{c:'cafe',id:'888'}]});await c.plOldPut(c.plOldL()[0],{own:true,name:'그 집'});A.deepEqual(c.D.course['성남'],[{c:'food',id:'777',q:'그 집',u:1,tm:'12:00'},{c:'cafe',id:'888'}]);
});
test('찜을 다시 눌러도 옛 카카오 이름과 자리가 새 표시를 달고 남지 않는다',async()=>{
 const w=world({'pl-123456':{i:'no',q:'옛 이름',bl:[37,127]}}),v=await w.plMarkV('123456',kk,null);A.deepEqual(v,{c:'food',q:'',u:1,bl:null});
 A.deepEqual(await w.plMarkV('777',null,{id:'777',c:'food',q:'상대의 옛 이름'}),{c:'food',q:'',u:1});A.deepEqual(await w.plMarkV('777',null,{id:'777',c:'food',q:'상대가 친 말',u:1}),{c:'food',q:'상대가 친 말',u:1});
 A.equal((await w.plMarkV('123456',kk,{id:'123456',c:'food',q:'붙여 넣은 이름',im:3})).q,'붙여 넣은 이름');
});
test('공공 자료에서 친 말로 찾는다: 이름이 같은 곳부터, 동네 이름을 함께 적어도 된다',async()=>{
 const fs=require('node:fs'),path=require('node:path'),W={fetch:async u=>({ok:true,json:async()=>u.includes('index')?{asOf:'2026-12-28',cells:{1875:[6350]}}:{'경기 성남시':{'둔촌대로':[['달빛커피 모란점',10,10,'a','1'],['달빛커피',900,900,'a','2'],['은행골',20,20,'j','3']]}}})};
 const X=new Function('module','window',fs.readFileSync(path.join(__dirname,'../app/shop-base.js'),'utf8')+';return window.ShopBase')(undefined,W),ll=[37.5,127];
 A.deepEqual((await X.find('달빛커피',ll,3000)).map(x=>x.name),['달빛커피','달빛커피 모란점']);A.deepEqual((await X.find('성남 은행골',ll,3000)).map(x=>x.name),['은행골']);A.deepEqual(await X.find('둔촌대로',ll,3000),[]);A.deepEqual(await X.find('가',ll,3000),[]);
});
test('이름 없이 번호만 온 코스도 받고, 다시 찾은 이름은 보이기만 한다',()=>{
 const a=K.ask({at:5,iso:'2027-01-09',t:'12:00',sd:'서울',sg:'1',s:[{c:'food',id:'10001000',u:1},{c:'cafe',id:'10001001',q:'친 말',u:1,nm:'카카오 이름'}]});
 A.deepEqual(a.s,[{c:'food',id:'10001000',u:1},{c:'cafe',id:'10001001',q:'친 말',u:1}]);A.equal(K.nameOf(a.s[0]),'맛집');A.equal(K.nameOf({...a.s[0],nm:'지금 찾은 이름'}),'지금 찾은 이름');
});
