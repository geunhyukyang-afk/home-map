// 702: 달력에서 다가오는 날을 바로 보고, 기념일을 넣고 나오면 달력에 보인다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('며칠 뒤인지 셈한다',()=>{const src=/const gap=(date=>\{[^\n]+\});/.exec(html)[1],gap=new Function('P','today','return '+src)(d=>new Date(d+'T00:00:00'),'2026-12-28');A.equal(gap('2027-01-03'),'6일 뒤');A.equal(gap('2026-12-27'),'1일 전');A.equal(gap('2026-12-28'),'오늘')});
test('지난 날은 다가오는 날에 섞이지 않는다',()=>A.ok(html.includes("if(date!==selected)(date<today?behind:ahead).push([date,row.item])")));
test('기념일 창을 닫으면 달력을 다시 그린다',()=>A.match(html,/\$\('ourDates'\)\?\.addEventListener\('close'/));
test('기념일에 일정을 더하면 이름이 채워진다',()=>A.ok(html.includes("an[1].item.title+' 데이트'")));
