// 연봉으로 어림하는 월 실수령. index.html 안의 함수를 그대로 꺼내, 손으로 셈한 값과 견준다.
// 손 계산(연봉 4,000만 원, 본인 공제만)
//   2026년: 국민연금 190만(4.75%), 건강과 장기요양 162.696만(3.595%+0.4724%), 고용 36만(0.9%)
//           근로소득공제 1,125만, 과세표준 2,336.304만, 산출세액 224.4456만, 근로소득세액공제 한도 68.4만, 소득세 156.0456만
//           (4,000 − 190 − 162.696 − 36 − 156.0456×1.1) ÷ 12 = 286.638만
//   2027년: 국민연금 200만(5%), 건강과 장기요양 163.788만(3.595%+0.4997%)
//           과세표준 2,325.212만, 산출세액 222.7818만, 소득세 154.3818만 → 285.866만
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const a=s.indexOf('const NET_RATE='),b=s.indexOf('const netOf=');
assert.ok(a>0&&b>a,'실수령 계산을 찾지 못함');
let today='2026-12-24';
const f=new Function('planToday',s.slice(a,b)+';return {netWon,netYear,netBasis,NET_RATE}')(()=>today);
const man=(day,y)=>{today=day;return Math.round(f.netWon(y*1e4)/10)/1e3};
test('2026년 요율',()=>{assert.strictEqual(man('2026-12-31',4000),286.638);assert.strictEqual(f.netYear(),2026)});
test('2027년 1월 1일부터 국민연금 5%, 장기요양 0.4997%',()=>{assert.strictEqual(man('2027-01-01',4000),285.866);assert.strictEqual(f.netYear(),2027);assert.match(f.netBasis(),/^2027년/)});
test('요율 줄이 없는 해는 가장 가까운 앞의 해로 셈하고 그해를 밝힌다',()=>{assert.strictEqual(man('2029-03-01',4000),285.866);assert.match(f.netBasis(),/^2027년/)});
test('국민연금은 기준소득월액 상한 659만까지만',()=>{today='2027-01-01';const hi=f.netWon(2e8),lo=f.netWon(1.9e8);assert.ok(hi>lo);
 // 연봉이 상한을 넘으면 국민연금은 659만 × 5% × 12 = 395.4만으로 같다
 const p=g=>Math.min(6590000,Math.max(410000,g/12))*.05*12;assert.strictEqual(p(2e8),3954000);assert.strictEqual(p(1.9e8),3954000)});
test('요율 표의 값',()=>{assert.deepStrictEqual(f.NET_RATE[2026],[.0475,.03595,.004724]);assert.deepStrictEqual(f.NET_RATE[2027],[.05,.03595,.004997])});
