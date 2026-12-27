// 달력: 우리 일정이 먼저이고, 기록과 기념일이 함께 나오며, 데이트 코스를 바로 넣는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
test('처음에는 우리 일정만, 청약 전체는 고를 때만',()=>{
  const f=/const calAll=([^\n]*);/.exec(html)[1],run=v=>new Function('localStorage','return ('+f+')()')({getItem:()=>v});
  A.equal(run(null),false);A.equal(run('1'),true);A.equal(run('0'),false);
});
test('기록과 기념일을 읽어 같은 달력에 둔다',()=>{
  const src=html.slice(html.indexOf('function calMemory(){'),html.indexOf('const calPicked='));
  const out=new Function('ourDates','WHO','PRO','window','planToday','rhOf','rhTitle','rhArea',src+';return calMemory()')({values:()=>({love:'2026-01-01'})},['가'],{birth:{}},{RecordHub:require('../app/record-hub.js')},()=>'2026-12-28',()=>[{id:'r1',at:Date.UTC(2026,11,27,3)}],()=>'산책',()=>'잠실');
  A.ok(out.some(([d,x])=>x.ann&&d>='2026-12-28'));A.deepEqual(out.filter(([,x])=>x.rec).map(([d,x])=>[d,x.rec,x.item.type]),[['2026-12-27','r1','기록']]);
});
test('데이트 코스에서 달력에 넣는다',()=>{A.ok(html.includes('data-dcal>')&&html.includes("openCalendar(null,null,false,{day:planToday()"));A.ok(html.includes("const planTypes=['임장','계약','청약','기타'];"),'저장하는 종류는 그대로다')});
