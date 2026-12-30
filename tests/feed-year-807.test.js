require('./_page');
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),css=R('index.html'),RH=require('../app/record-hub.js');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const mk=ym=>vm.runInNewContext('(()=>{let RHYM='+JSON.stringify(ym)+';'+cut('const inYm=','// 연도와 월을 고르는 창')+';return {yGroups,inYm,ymName}})()',{RH});
const at=(y,m,d)=>({at:Date.UTC(y,m-1,d,3)}),wrap=G=>'['+G.length+']';
test('해마다 제목은 한 번만, 날짜 모르는 기록은 맨 끝에 따로',()=>{
  const h=mk('').yGroups([at(2026,12,1),at(2026,3,1),at(2024,5,5),{at:0}],wrap);
  A.equal((h.match(/2026년<\/b>/g)||[]).length,1);A.equal((h.match(/2024년<\/b>/g)||[]).length,1);
  A.ok(h.indexOf('2026년')<h.indexOf('2024년')&&h.indexOf('2024년')<h.indexOf('날짜 모름'));A.ok(!/1970|2000/.test(h));
});
test('고른 해와 달의 기록만 남고, 날짜 모르는 기록은 어느 해에도 넣지 않는다',()=>{
  const {inYm,ymName}=mk('');A.ok(inYm(at(2024,2,3),'2024')&&inYm(at(2024,2,3),'2024-02')&&!inYm(at(2024,3,3),'2024-02'));A.ok(!inYm({at:0},'1970'));A.equal(ymName('2024-02'),'2024년 2월');
  A.ok(s.includes('if(RHYM)L=L.filter(c=>inYm(c,RHYM));'));
});
test('고른 뒤에도 제목에서 바꾸거나 전체로 돌아온다',()=>{const h=mk('2024-02').yGroups([at(2024,2,3)],wrap);A.match(h,/2024년 2월<\/b>/);A.match(h,/data-rhclear="ym"/);A.match(mk('2024-02').yGroups([],wrap),/2024년 2월/)});
test('이어 붙일 때 같은 해 제목을 되풀이하지 않는다',()=>{const g=mk('').yGroups;A.ok(!g([at(2024,1,2)],wrap,1,'2024').includes('fpYr'));A.ok(g([at(2023,1,2)],wrap,1,'2024').includes('2023년'))});
test('고르는 창은 캘린더와 같은 틀이고 기록 없는 달은 막는다',()=>{const f=cut('function ySheet(y,o){','function rhStoryData(){');A.ok(f.includes('class="cPick"')&&f.includes('class="cYears"')&&f.includes('class="cMonths"')&&f.includes("' disabled'"));A.match(css,/\.fpYr\{position:sticky;top:0/)});
