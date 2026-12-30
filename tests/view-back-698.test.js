// v105.698: 화면 위의 뒤로는 떠나온 화면으로 간다. 마이에서 계약 준비를 열고 뒤로를 누르면 마이로 온다.
const test=require('node:test'),A=require('node:assert');
const S=require('./_full.js')();
test('위쪽 뒤로 단추는 휴대전화의 뒤로와 같은 길을 쓴다',()=>{A.ok(S.includes("closest?.('.cleanBack')&&browseTrail.viewBack()"));A.match(S,/function viewBack\(\)\{const l=lane\[index\];if\(!\(l\?\.view\|\|l\?\.child\)\|\|l\.pending\|\|playing/)});
test('가는 곳이 달라질 수 있으니 단추에는 뒤로라고만 적는다',()=>{A.ok(!S.includes('>‹　부동산<')&&!S.includes('>‹　찜<'));A.ok(S.includes("(t?'<b>'+t+'</b>':'뒤로')+'</button>'")&&S.includes("' aria-label=\"뒤로, 지금 화면은 '+t"))});
