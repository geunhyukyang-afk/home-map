// 내 기록으로 코스 짜기.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../app/course-learn.js'),html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const NOW=Date.parse('2026-12-26T12:00:00+09:00'),day=(n,h=12)=>NOW-n*86400000+(h-12)*3600000; // 2026-12-26은 토요일
const rec=(n,kinds,ids=[])=>({at:day(n),stops:kinds.map((k,i)=>({k,p:ids[i]||''}))}),FC=['food','cafe'],CF=['cafe','food'];
const near=(id,m,catShort='')=>({id:String(id),name:'가게'+id,lat:37.5+m/111195,lng:127,catShort});
const pool={food:[near(101,0,'한식'),near(102,300,'고기')],cafe:[near(103,100),near(104,900)],date:[near(105,50)]};
test('기록이 적거나 버릇이 없으면 배운 척하지 않는다',()=>{
 A.equal(C.plan(C.learn([],NOW),{pool}),null);
 A.equal(C.plan(C.learn([rec(7,FC),rec(14,FC)],NOW),{pool}),null);
 A.equal(C.plan(C.learn([rec(7,FC),rec(14,CF),rec(21,['date','food'])],NOW),{pool}),null);
});
test('자주 간 순서로 짜고, 까닭의 숫자는 기록과 같다',()=>{
 const p=C.plan(C.learn([rec(7,CF),rec(14,CF),rec(21,FC)],NOW),{pool});
 A.equal(p.why,'주말 데이트 3번 중 2번이 카페, 맛집 순서였어요');A.deepEqual(p.stops.map(s=>s.c),CF);
});
test('주말과 평일을 따로 보고, 한쪽이 적으면 모두로 본다',()=>{
 const L=[rec(7,CF),rec(14,CF),rec(21,CF),rec(3,FC),rec(10,FC),rec(17,FC)],p=C.learn(L,NOW);
 A.deepEqual(C.habit(p,NOW).order,CF);A.deepEqual(C.habit(p,day(3)).order,FC);
 A.ok(!/주말|평일/.test(C.habit(C.learn([rec(7,CF),rec(3,CF),rec(4,CF)],NOW)).why));
});
test('둘이 같은 날을 따로 남겨도 한 번으로 센다',()=>{A.equal(C.learn([rec(7,FC),rec(7,FC),rec(14,FC)],NOW).courses.length,2)});
test('한 번 간 곳은 빼고, 여러 번 간 곳은 하나만 넣는다',()=>{
 const p=C.plan(C.learn([rec(21,FC,['101','103']),rec(28,FC,['101','103']),rec(35,FC,['102'])],NOW),{pool});
 A.deepEqual(p.stops.map(s=>s.id),['101','104']);A.equal(p.stops[0].why,'2번 간 곳');
});
test('최근에 갔거나 별점이 낮은 곳은 다시 권하지 않는다',()=>{
 const base=[rec(21,FC,['101']),rec(28,FC,['101']),rec(35,FC)];
 A.equal(C.plan(C.learn([...base,rec(7,FC,['101'])],NOW),{pool}).stops[0].id,'102');
 A.equal(C.plan(C.learn([...base,{at:day(20),place:'101',rt:1}],NOW),{pool}).stops[0].id,'102');
});
test('많이 간 갈래를 앞세우고, 넘긴 곳은 다시 내지 않는다',()=>{
 const P={food:[near(1101,0,'고기'),near(1102,0,'고기'),near(1103,0,'한식'),near(1104,5,'고기')],cafe:pool.cafe},p=C.learn([rec(7,FC,['1101']),rec(8,FC,['1102']),rec(9,FC)],NOW);
 const a=C.plan(p,{pool:P});A.equal(a.stops[0].id,'1104');A.equal(a.stops[0].why,'고기 2번 갔어요');A.equal(C.plan(p,{pool:P,skip:['1104']}).stops[0].id,'1103');
});
test('찾은 곳이 모자라면 없는 코스를 만들지 않는다',()=>{A.equal(C.plan(C.learn([rec(7,FC),rec(14,FC),rec(21,FC)],NOW),{pool:{food:pool.food}}),null)});
test('숙소는 배우지 않고, 앱의 코스 칸에 그대로 들어간다',()=>{
 const p=C.plan(C.learn([rec(7,['food','cafe','stay']),rec(14,FC),rec(21,FC)],NOW),{pool});A.deepEqual(p.stops.map(s=>s.c),FC);
 const i=html.indexOf('const DCK='),src=html.slice(i,html.indexOf('const drClean=',i));
 A.deepEqual(new Function('RH',src+'return dcClean')({inKorea:()=>true})(p.stops),p.stops.map(({c,id})=>({c,id})));
});
