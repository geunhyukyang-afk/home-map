// 105.781 캘린더에서 연도와 월을 바로 골라 옮겨 간다.
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')();
const at=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const f=y=>new Function('planToday','CALYEAR',at('const calYears=','const calDays=')+';return {calYears,calPickHTML}')(()=>'2026-12-29',y);
test('기록이 오래됐으면 그해부터, 앞으로는 다섯 해까지 고른다',()=>{A.deepEqual([f(2026).calYears([])[0],f(2026).calYears([]).at(-1)],[2021,2031]);A.equal(f(2026).calYears(['2014-05-01'])[0],2014);A.equal(f(2026).calYears(['1970-01-01'])[0],1970)});
test('기록이나 일정이 있는 달을 알아볼 수 있다',()=>{const h=f(2025).calPickHTML(['2025-08-03','2026-09-10'],'2026-12');A.match(h,/data-calto="2025-08" aria-pressed="false" class="has" aria-label="8월, 기록이나 일정 있음"/);A.match(h,/data-calyear="2026" aria-pressed="false" class="has"/);A.equal(h.split('data-calto=').length,13)});
test('고르면 그달의 첫 기록 날을 열고, 이번 달이면 오늘을 연다',()=>A.ok(S.includes("if(D[0]&&CALMONTH!==planToday().slice(0,7))CALSEL=D[0]")));
