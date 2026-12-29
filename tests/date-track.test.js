// 다녀온 곳 모으기: 한곳에 오래 머문 것만 추리고, 본인이 고른 곳만 남기고, 다음 코스에 쓴다. 이동 자료는 모두 지어낸 것이다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const T=require('../app/date-track.js'),C=require('../app/date-course.js'),html=require('./_full.js')(),src=fs.readFileSync(__dirname+'/../app/date-track.js','utf8');
const t0=Date.parse('2027-01-09T13:00:00+09:00'),M=60000,O=[37.5,127.05],at=(min,e,n,acc=20)=>({la:O[0]+n/111195,ln:O[1]+e/88200,acc,at:t0+min*M});
// 자리마다 조금씩 흔들리는 값. 난수 대신 정해진 흔들림을 써서 늘 같다.
const stay=(from,to,e,n,gap=2,acc=25)=>{const L=[];for(let m=from,i=0;m<=to;m+=gap,i++)L.push(at(m,e+18*Math.sin(i*2.1),n+18*Math.cos(i*1.7),acc));return L};
const walk=(from,to,a,b,gap=2)=>{const L=[];for(let m=from;m<=to;m+=gap){const k=(m-from)/(to-from);L.push(at(m,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k))}return L};
const run=(F,no)=>F.reduce((S,f)=>T.step(S,f,no),T.start(F[0].at)),end=(F,no)=>T.stop(run(F,no),F.at(-1).at).L,mins=L=>L.map(v=>[Math.round((v.a-t0)/M),Math.round((v.b-t0)/M)]);
test('점심, 카페, 저녁에 머문 세 곳만 남고 걸어간 길은 남지 않는다',()=>{
 const F=[...stay(0,60,0,0),...walk(62,74,[0,0],[700,200]),...stay(76,150,700,200),...walk(152,170,[700,200],[1500,900]),...stay(172,250,1500,900)],S=run(F),L=end(F);
 A.equal(L.length,3);for(const [i,[a,b]] of [[0,60],[76,150],[172,250]].entries())A.ok(Math.abs(mins(L)[i][0]-a)<=6&&Math.abs(mins(L)[i][1]-b)<=6,JSON.stringify(mins(L)));
 A.ok(T.far(L[1],at(0,700,200))<30);A.ok(JSON.stringify(S).length<700,'이동한 자리를 쌓지 않는다');
});
test('스쳐 지나간 곳, 걷기만 한 날, 흐린 위치는 머문 곳이 아니다',()=>{
 A.equal(end([...stay(0,12,0,0),...stay(14,26,900,0)]).length,0);A.equal(end(walk(0,120,[0,0],[8000,0])).length,0);A.equal(end(stay(0,60,0,0,2,400)).length,0);
});
test('한 번 튄 위치로 머문 곳이 끊기지 않고, 잠깐 나갔다 온 것은 하나로 잇는다',()=>{
 A.equal(end([...stay(0,30,0,0),at(31,2500,0),...stay(33,60,0,0)]).length,1);
 const L=end([...stay(0,30,0,0),...stay(32,42,400,0),...stay(44,80,0,0)]);A.equal(L.length,1);A.deepEqual(mins(L),[[0,80]]);
});
test('화면이 꺼졌다 켜져도 같은 자리면 잇고, 그동안 닫혀 있던 것을 알린다. 세 시간이 넘으면 잇지 않는다',()=>{
 const L=end([at(0,0,0),at(1,5,5),at(55,10,0),at(120,900,0),at(165,905,5)]);A.deepEqual(mins(L),[[0,55],[120,165]]);A.ok(L[0].hole*2>L[0].b-L[0].a);
 A.equal(end([...stay(0,6,0,0),...stay(300,306,0,0)]).length,0,'주차한 곳으로 돌아온 것을 다섯 시간 머문 것으로 보지 않는다');
});
test('집과 직장 둘레는 아무것도 적지 않는다',()=>{
 const no=[{la:O[0],ln:O[1],r:200}],S=run(stay(0,90,0,0),no);A.equal(S.cur,null);A.deepEqual(S.L,[]);A.equal(end([...stay(0,60,0,0),...stay(64,120,900,0)],no).length,1);
});
test('자정을 넘겨도 그날 것이고, 새벽 다섯 시나 열네 시간이 지나면 저절로 끝난다',()=>{
 const S=T.start(Date.parse('2027-01-09T19:00:00+09:00')),k=s=>Date.parse(s+':00+09:00');
 A.equal(T.dayOf(k('2027-01-10T01:30')),'2027-01-09');A.ok(!T.over(S,k('2027-01-10T01:30')));A.ok(T.over(S,k('2027-01-10T05:01')));A.ok(T.over(T.start(k('2027-01-09T06:00')),k('2027-01-09T20:01')));
 A.equal(T.clock(k('2027-01-09T13:05')),'오후 1:05');A.equal(T.clock(k('2027-01-09T00:30')),'오전 12:30');A.equal(T.long(74*M),'1시간 15분');A.equal(T.span(k('2027-01-09T13:05'),k('2027-01-09T14:09')),'오후 1:05 ~ 2:09');A.equal(T.span(k('2027-01-09T11:30'),k('2027-01-09T12:20')),'오전 11:30 ~ 오후 12:20');
 A.equal(T.step({...S,done:1},at(0,0,0)).cur,null,'끝낸 뒤에는 더 읽지 않는다');
});
test('남기는 것은 고른 곳의 이름, 종류, 머문 시간, 차례뿐이고 좌표가 없다',()=>{
 const v=end(stay(10,75,0,0))[0],r=T.row(v,{id:'12345',name:'은빛국수',c:'food',k:'면',lat:37.5,lng:127},'2027-01-09');A.deepEqual(r,{d:'2027-01-09',m:790,s:64,n:'은빛국수',p:'12345',c:'food',k:'면'});
 A.equal(T.row(v,{id:'t99',name:'은빛호수',c:'date'},'2027-01-09').p,'');
});
const K=(d,...L)=>L.map(([m,s,c,k])=>({d,m,s,n:k+m,p:'',c,k})),days=[K('2027-01-02',[780,60,'food','면'],[850,95,'cafe',''],[1080,90,'food','고기']),K('2027-01-03',[790,70,'food','면'],[870,100,'cafe',''],[1090,95,'food','고기']),K('2027-01-09',[785,65,'food','일식'],[860,105,'cafe',''],[1100,80,'food','고기'])].flat();
test('세 번 넘게 되풀이한 것만 버릇으로 배운다',()=>{
 const h=T.learn(days);A.equal(h.days,3);A.equal(h.stay.cafe,100);A.ok(h.stay.food>=70&&h.stay.food<=95);A.equal(h.cafeFirst,true);A.equal(h.early,true);A.deepEqual(h.food.filter(x=>x==='고기').length,3);
 const one=T.learn(days.slice(0,3));A.deepEqual(one.stay,{});A.ok(!one.cafeFirst&&!one.early);A.deepEqual(T.learn([]).stay,{});
});
test('배운 버릇이 다음 코스의 차례와 머무는 시간을 바꾸고, 없으면 예전과 똑같다',()=>{
 const xy=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000}),S=(id,name,cat,e,n)=>({id,name,cat,...xy(e,n)}),hub=S('t1','은빛호수','',0,0);
 const o={budget:2e5,people:2,start:'12:00',day:6,month:5,hub,spots:{food:[S('1','가국수','한식 > 국수',80,-100),S('2','나고기','한식 > 육류,고기',150,100),S('3','다스시','일식 > 초밥',200,0)],cafe:[S('4','라찻집','카페 > 전통찻집',-90,-90),S('5','마커피','카페',120,60)],date:[hub,S('t2','초록공원','공원',300,100),S('t3','달빛거리','거리',-300,50)]}};
 const a=C.build(o),b=C.build({...o,habit:T.learn(days)}),k=P=>P.stops.map(s=>s.k);A.ok(a.ok&&b.ok);
 A.deepEqual(C.build({...o,habit:null}),a);A.equal(a.habit,false);A.equal(k(a)[1],'play');A.equal(k(b)[1],'cafe','점심 뒤에 카페부터');A.ok(b.stops[1].stay>=100);A.equal(k(b).at(-1),'dinner','저녁 뒤에 바로 헤어진다');
 A.ok(!C.why(a).includes('지난 데이트')&&C.why(b).includes('지난 데이트처럼'));
 A.deepEqual(C.taste(['한식 > 국수'],Array(9).fill('면')),{'면':1});A.deepEqual(C.taste(['한식 > 국수'],[]),{});
});
test('대표 관리자와 지금 연결된 짝에게만 보이고, 스위치 하나로 모두 꺼진다',()=>{
 A.ok(html.includes('src="date-track.js"')&&fs.readFileSync(__dirname+'/../app/sw.js','utf8').includes("'date-track.js'"));
 A.ok(html.includes("const trk=()=>{if(!TRKON||!me||!trkFor()||")&&html.includes("trkWho(!window.hcGuest?.()&&await user.can('top')===true)"));
 const code=html.slice(html.indexOf('let TRKV=null,TRKTOP'),html.indexOf('const trkOf=')),wait=()=>new Promise(r=>setTimeout(r,5));
 const mk=(o)=>new Function('TRKON','db','me','pairOn','setTimeout','onDate','rq','trk',code+';return {trkWho,trkFor}')(o.on??true,{doc:p=>{A.equal(p,'profile/flags');return {get:async()=>({exists:!!o.flag,data:()=>({trk:o.flag})}),set:async v=>{o.put=v}}}},o.me,()=>o.pair,()=>0,()=>false,()=>{},()=>null);
 return (async()=>{let o,v;
  o={me:'top',pair:'mate'};v=mk(o);v.trkWho(true);await wait();A.ok(v.trkFor());A.deepEqual(o.put,{trk:'top'});
  o={me:'mate',pair:'top',flag:'top'};v=mk(o);v.trkWho(false);await wait();A.ok(v.trkFor(),'대표의 짝');A.equal(o.put,undefined);o.pair='new';A.ok(!v.trkFor(),'짝이 바뀌면 닫힌다');o.pair=null;A.ok(!v.trkFor());
  for(const x of [{me:'a',pair:'b'},{me:'a',pair:null},{me:'mate',pair:'new',flag:'top'}]){v=mk(x);v.trkWho(false);await wait();A.ok(!v.trkFor(),JSON.stringify(x));A.equal(x.put,undefined)}
 })()
});
test('묻는 한 곳은 가까운 차례와 때로 고르고, 정하는 것은 본인이다',()=>{
 const k=s=>Date.parse('2027-01-09T'+s+':00+09:00'),L=[{name:'가',c:'cafe'},{name:'나',c:'food'},{name:'다',c:'date'}];
 A.equal(T.guess(L,{a:k('12:00'),b:k('13:00')}).name,'나');A.equal(T.guess(L,{a:k('14:30'),b:k('15:30')}).name,'가');A.equal(T.guess(L,{a:k('09:00'),b:k('10:00')}).name,'가');A.equal(T.guess([],{a:0,b:1}),null);
 A.ok(src.includes("PK.set(v.a,guess(G.L,v))")&&src.split('PK.set(').length===4,'누르기 전에는 고른 것이 없다');
});
test('물음에 위치를 쓴다는 말과 거절하는 단추가 있고, 하루 한 번 세 번까지만 묻는다. 안내 글은 실제와 같다',()=>{
 A.ok(src.includes('앱을 보는 동안만 내 위치를 써요')&&src.includes('data-trk="more">자세히')&&src.includes('data-trk="not">다음에'));A.ok(src.includes("c.mode==='no'||Q.d===day||Q.n>2"));
 const P=fs.readFileSync(__dirname+'/../app/privacy.html','utf8');for(const w of ['20분 넘게 머문 자리','고르지 않은 자리는 7일','가장 최근 200곳','가까운 가게 보기를 누를 때 그 자리를 카카오에'])A.ok(P.includes(w),w);
 A.ok(src.includes('slice(-200)')&&/WEEK=7\*/.test(src));
});
test('위치는 서버로 가지 않고, 보이는 동안에만 읽고, 로그아웃하면 지워지는 자리에 둔다',()=>{
 A.ok(!/fetch\(|firestore|\.doc\('|writeMark|sendBeacon|XMLHttp|watchPosition/.test(src));A.match(src,/if\(doc\.hidden\)return/);
 for(const k of src.match(/o\.(?:set|get)\('([^']+)'/g))A.match(k,/'hc-trk/);A.ok(!/DEVKEYS=\[[^\]]*hc-trk/.test(html));A.ok(!/FILEKEEP=[^\n]{0,900}hc-trk/.test(html));A.ok(html.includes("filter(k=>k.startsWith('hc-')).forEach(k=>localStorage.removeItem(k))"));
 A.ok(src.includes("if(p&&!(s.me&&s.peer))"),'둘의 기록은 둘 다 허용했을 때만');A.ok(!src.includes('항상 허용'),'아직 안 되는 선택지는 화면에 넣지 않는다');
});
test('모으는 동안의 표시는 아래 메뉴 안의 작은 그림 하나이고, 누르면 끄기가 나온다',()=>{
 A.ok(src.includes("querySelector('nav.bnav')||doc.body).append(bar)")&&!/#trkBar\{position:fixed/.test(src));
 const f=src.slice(src.indexOf(' function now(){'),src.indexOf(' const dayT='));A.ok(f.includes('다녀온 곳 모으는 중')&&f.includes('data-trk="stop">끄기')&&f.includes('앱을 보는 동안만 내 위치를 써요'));A.ok(src.includes("다녀온 곳 모으는 중, 끄기"),'읽어 주는 이름');
});
