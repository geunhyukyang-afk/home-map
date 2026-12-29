// 105.775 캘린더에 그날 사진, 마이와 부동산의 되풀이되는 글 줄이기
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')();
const at=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const cal=at('function renderCal(){',"document.addEventListener('click'");
test('사진을 남긴 날은 사진으로 채우고, 날짜를 모르는 기록은 넣지 않는다',()=>{A.ok(cal.includes('RH.undated(c)||!RH.picsOf(c).length'));A.ok(cal.includes('class="cPh"')&&cal.includes("' 사진 있음'"))});
test('일정이 없는 날에는 다음 일정으로 바로 간다',()=>{A.ok(cal.includes('다음 일정 · ')&&cal.includes('x.day>CALSEL&&x.day>=today'));A.ok(S.includes('CALSEL=day.dataset.calday;CALMONTH=CALSEL.slice(0,7)'))});
test('남긴 기록을 종일 일정이라고 적지 않는다',()=>A.ok(cal.includes("it.kind==='rec'?'':'종일'")));
test('모두 예산 안일 때만 줄마다의 표시를 감춘다',()=>{A.ok(S.includes("'<span class=\"rowSt st-'+o.st+' '+o.cls+'\">'"));A.ok(S.includes('.doorTrack:not(:has(.rowSt:not(.st-ok))) .rowSt.st-ok{display:none!important}'))});
