// 전월세 찾기의 지역: 시도를 먼저, 그 안의 시군구를 다음에 고른다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8');
const body=src.slice(src.indexOf('const sidoOf='),src.indexOf('// 대출은 마이에 넣은 연봉과'));
const R=[['서울',{sg:{'11110':['종로구'],'11140':['중구']}}],['경기',{sg:{'41135':['성남시 분당구'],'41450':['하남시']}}],['세종',{sg:{'36110':['']}}]];
const pick=(S,view={},at='',home=[])=>new Function('regions','near','S','view','HOT','E','esc',body+';return areaPick()')(()=>R,L=>L,S,view,{at},()=>({pickedSds:()=>home}),x=>x);
const sgs=h=>[...h.slice(h.indexOf('data-add')).matchAll(/value="(\d+)"/g)].map(m=>m[1]),sd=h=>(h.match(/value="([^"]*)" selected/)||[])[1]||'';
test('시도를 고르기 전에는 시군구를 늘어놓지 않는다',()=>{const h=pick({sg:[]});A.equal(sd(h),'');A.deepEqual(sgs(h),[]);A.ok(/data-add[^>]*disabled/.test(h))});
test('고른 시도의 시군구만 나오고 이미 고른 곳은 빠진다',()=>{const h=pick({sg:['41135']});A.equal(sd(h),'경기');A.deepEqual(sgs(h),['41450'])});
test('첫 화면에서 본 시도를 이어받고, 전국이면 홈에서 고른 시도를 쓴다',()=>{A.equal(sd(pick({sg:[]},{},'경기')),'경기');A.equal(sd(pick({sg:[]},{},'전국',['서울'])),'서울')});
test('방금 고른 시도가 가장 먼저다',()=>A.equal(sd(pick({sg:['41135']},{sd:'서울'},'경기')),'서울'));
test('시군구가 하나뿐인 세종도 이름이 비지 않는다',()=>A.ok(pick({sg:[]},{sd:'세종'}).includes('<option value="36110">세종</option>')));
