require('./_page');
// 카카오에서 찾은 이름, 주소, 자리를 저장하지 않는다. 남기는 것은 장소 번호와 본인이 적은 말, 공공 자료의 이름과 자리뿐이다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('./_full.js')(),L=require('../app/list-in.js');
const at=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const ridePoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>32&&p[0]<39&&p[1]>124&&p[1]<132;
const RH={inKorea:(a,b)=>a>33&&a<39&&b>124&&b<132};

function office(PRO,rows){
 const Status={OK:'OK',ZERO_RESULT:'ZERO',ERROR:'ERROR'},asked=[],log={sync:0,draw:0},T=[];
 const svc={Status,Places:class{keywordSearch(q,cb){asked.push(q);cb(rows,rows.length?'OK':'ZERO')}},Geocoder:class{addressSearch(q,cb){asked.push(q);cb(rows,rows.length?'OK':'ZERO')}}};
 const f=new Function('PRO','ridePoint','noJob','kkReady','wlSync','rq','editPro','window','setTimeout','clearTimeout',at('const officeKey=','const routeKey=')+';return {officeKey,officeOk,officeSet,officePoint,officeWait}')(PRO,ridePoint,()=>false,async()=>svc,()=>log.sync++,()=>log.draw++,false,{KAKAO_JS_KEY:'k'},(g,ms)=>{if(ms<9000)T.push(g);return 0},()=>{});
 return {f,asked,log,run:async()=>{for(const g of T.splice(0))g();for(let i=0;i<8;i++)await null}};
}
test('직장은 장소 번호만 저장하고, 자리는 열 때 적은 말로 다시 찾아 이 창에서만 쓴다',async()=>{
 const PRO={work:{가:'은빛상사'},wll:{가:'p77'},wlu:{가:1}},o=office(PRO,[{id:'5',y:'37.1',x:'127.1'},{id:'77',y:'37.4',x:'127.2'}]);
 A.equal(o.f.officePoint('가'),null);A.equal(o.f.officeSet('가'),true,'찾는 중에도 등록됨으로 보인다');A.equal(o.f.officeWait('가'),true);
 o.f.officePoint('가');await o.run();
 A.deepEqual(o.asked,['은빛상사'],'한 번만 묻는다');A.deepEqual(o.f.officePoint('가'),[37.4,127.2]);A.equal(o.f.officeWait('가'),false);A.equal(o.log.sync,1);A.equal(o.log.draw,1);
 A.deepEqual(PRO,{work:{가:'은빛상사'},wll:{가:'p77'},wlu:{가:1}},'찾은 자리를 저장할 자료에 넣지 않는다');
});
test('없어진 장소는 위치 확인 필요로 돌아가고, 예전에 저장한 좌표는 그대로 읽는다',async()=>{
 const o=office({work:{가:'은빛상사'},wll:{가:'p77'},wlu:{가:1}},[]);o.f.officePoint('가');await o.run();A.equal(o.f.officeSet('가'),false);A.equal(o.f.officeWait('가'),false);
 const b=office({work:{가:'옛 회사'},wll:{가:[37.5,127]},wlu:{가:1}},[]);A.deepEqual(b.f.officePoint('가'),[37.5,127]);A.equal(b.asked.length,0);
 const c=office({work:{가:'서울 중구 세종대로 110'},wll:{가:'a1'},wlu:{가:1}},[{y:'36',x:'127'},{y:'37.56',x:'126.97'}]);c.f.officePoint('가');await c.run();A.deepEqual(c.f.officePoint('가'),[37.56,126.97],'주소로 고른 곳은 차례로 찾는다');
 for(const v of ['p','px','77','a12',{},null,'p1234567890123456'])A.equal(c.f.officeKey(v),false);
});
test('직장을 고르면 칸에는 적은 말이 남고 좌표 대신 번호를 담는다',()=>{
 const s=at('function officeSearch(inp){','document.addEventListener');A.ok(s.includes('PFLL[inp.name]=r.k'));A.ok(!/PFLL\[inp\.name\]=r\.ll|inp\.value=\(r\.n/.test(s));
 A.match(S,/filter\(\(\[w\]\)=>!officeKey\(PRO\?\.wll\?\.\[w\]\)\)/,'내보내는 파일에도 찾은 자리를 적지 않는다');
});
test('직장 자리를 찾는 동안은 다녀온 곳을 기록하지 않는다',()=>{const s=fs.readFileSync(path.join(__dirname,'../app/date-track.js'),'utf8');A.match(s,/live\(\)&&!hold\(\)/);A.match(s,/S=hold\(\)\?start\(at\):step/)});

const HERE=[37.49,126.99],pub=(near,asked=[])=>new Function('RH','window','ShopBase','ListIn','RHNEAR','dHere','dSpot',at('const pubAt=','const plLoved=')+';return {pubOf,pubKeep,pubLook,pubName,plSay}')(RH,{ShopBase:1},{near:async p=>(asked.push(p),near),same:(x,y)=>y.ok},L,{src:'pick',only:true,ll:[37.5,127]},()=>({src:'area',ll:HERE}),()=>null);
test('찜에는 공공 자료에 같은 가게가 하나일 때만 그 이름과 자리를 적는다',async()=>{
 const x={id:'9',name:'달빛커피 역앞점',lat:37.5,lng:127},v={c:'cafe',q:'달빛커피 역앞점'};
 A.deepEqual(await pub([{name:'달빛 커피',lat:37.50001,lng:127,ok:1},{name:'딴집',lat:37.5,lng:127}]).pubKeep(x,v),{c:'cafe',q:'달빛 커피',bl:[37.50001,127],u:1});
 A.deepEqual(await pub([{name:'달빛커피1',lat:37.5,lng:127,ok:1},{name:'달빛커피2',lat:37.5,lng:127,ok:1}]).pubKeep(x,v),v,'둘 이상이면 정하지 않는다');
 const p=pub([{name:'달빛 커피',lat:37.5,lng:127,ok:1}]);await p.pubLook([x]);A.equal(p.pubName('9'),'달빛 커피');A.equal(p.pubName('8'),'');
 const asked=[];await pub([],asked).pubKeep(x,v);A.ok(asked.length&&asked.every(q=>q===HERE),'카카오에서 찾은 자리가 아니라 보고 있는 동네로 공공 자료를 편다');
 A.equal(p.plSay(x),'달빛 커피');A.equal(p.plSay({id:'8',name:'별빛'}),'','캘린더에 카카오 이름을 옮기지 않는다');A.equal(p.plSay({id:'8',name:'별빛'},{u:1,q:'내가 친 말'}),'내가 친 말');A.equal(p.plSay({id:'b1',name:'공공'}),'공공');
});
test('옛 지도 목록에는 공공 자료의 자리만 있고 카카오 주변 시설이 없다',()=>{
 const r=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',f),'utf8')),P=r('tools/public-ll.json'),M=r('apts.json').apts,B=r('tools/base.json');A.ok(M.length>=152);
 for(const a of M){A.equal(a.inf,undefined);A.deepEqual(a.ll,P[a.id])}for(const a of B)A.equal(a.ll,undefined);A.ok(Object.values(P).every(p=>RH.inKorea(...p)));
 const s=fs.readFileSync(path.join(__dirname,'../tools/build.py'),'utf8');A.match(s,/public-ll\.json/);A.ok(!/KEEP = \[[^\]]*'(ll|inf)'/.test(s));
 A.match(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),/APTS=all\.filter\(a=>a\.ll\)/);
});
test('사는 곳은 앱이 가진 동 이름에서 고른다',()=>{
 const r=f=>JSON.parse(fs.readFileSync(path.join(__dirname,'../app',f),'utf8')),d=r('nat/index.json').d,D=r('facts/dong.json'),f=new Function(at('function homeRows(','function adSearch(')+';return homeRows')(),n=q=>f(q,d,D).map(x=>x.n);
 A.deepEqual(n('성남 신흥동'),['경기 성남시 수정구 신흥동']);A.deepEqual(n('서울 도봉구 창동'),['서울 도봉구 창동']);A.ok(n('신흥동').length>1);A.equal(n('다산').at(0),'경기 남양주시 다산동');A.equal(n('세종 반곡동')[0],'세종 반곡동');A.deepEqual(n('없는이름동'),[]);A.deepEqual(f('창동',null,null),[]);
 A.ok(!at('function adSearch(','document.addEventListener(').includes('kkReady'));
});
test('주차장과 예보의 시군구는 공공 자료로 안다',()=>{
 const s=fs.readFileSync(path.join(__dirname,'../app/arrive.js'),'utf8'),P=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/facts/population.json'),'utf8')),f=require('../app/arrive.js').areaOf;
 A.ok(!s.includes('coord2RegionCode'));A.deepEqual(f('경기 용인시 처인구',P),{g:'41461',sd:'경기'});A.equal(f('전남광주 동구',P).sd,'광주');A.equal(f('전남광주 순천시',P).sd,'전남');A.deepEqual(f('세종',P),{g:'36110',sd:'세종'});A.equal(f('없는 곳',P),null);
 const seen=new Set();for(const c of fs.readdirSync(path.join(__dirname,'../app/facts/eat')).filter(x=>/^\d+_\d+/.test(x)).filter((x,i)=>i%40===0))for(const g of Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname,'../app/facts/eat',c),'utf8'))))seen.add(g);for(const g of seen)A.ok(f(g,P),g);
});
