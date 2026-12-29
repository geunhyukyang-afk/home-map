// 105.784 같은 날 같은 곳은 한 번 다녀온 것. 날짜 모르는 기록은 횟수를 늘리지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),RH=require('../app/record-hub.js');
const r=(id,d,o)=>({id,uid:'a',item:'us',at:d?Date.parse(d+'+09:00'):0,place:'123456',pics:['p'+id],...o});
test('같은 날 두 기록은 모두 첫 방문이고, 다른 날이 두 번째다',()=>{
 const L=[r('a','2025-08-16T11:00:00'),r('b','2025-08-16T19:00:00'),r('c','2025-09-01T12:00:00'),r('d','')],m=RH.visitNumbers(L);
 A.deepEqual(['a','b','c','d'].map(i=>m.get(i)),[1,1,2,1]);
 A.equal(RH.visitMeta(L[0],L).hero,'두 번째 방문');A.equal(RH.visitMeta(L[1],L.slice(0,2)).hero,'첫 방문');
 A.equal(RH.visitDays(L),2);A.equal(RH.visitDays([L[3]]),1);A.equal(RH.visitDays([]),0)});
test('첫 방문한 날은 날짜를 아는 기록에서 고른다',()=>{const L=[r('d',''),r('a','2025-08-16T11:00:00')];A.equal(RH.visitMeta(L[1],L).firstAt,L[1].at)});
