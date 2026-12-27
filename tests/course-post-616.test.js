// 코스 남기기: 장소마다 사진과 글. 카카오에서 받은 이름, 주소, 자리는 기록에 넣지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),RH=require('../app/record-hub.js'),OF=require('../app/open-feed.js');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const run=out=>new Function('RH','DCK','dcFind','esc','escT','rhRec',cut('const cpOf=','document.addEventListener(\'scroll\',e=>{const r=e.target;if(!r.matches')+out)(RH,{food:'맛집',cafe:'카페',date:'나들이',own:'직접 쓴 곳'},id=>id==='101'?{name:'검색 이름'}:null,esc,esc,()=>null);
const C={id:'c1',item:'us',uid:'a',fd:'food',text:'좋은 날',pics:['aaaaaa1','aaaaaa2'],stops:[{k:'food',p:'101',n:'우리 국숫집',t:'또 가자',g:['aaaaaa1']},{k:'cafe',p:'102',g:['aaaaaa2']},{k:'own',n:'<강변>',g:[]}]};
test('이름이 없으면 종류로, 있으면 우리가 지은 이름으로 보인다',()=>{
  const n=run('return cpOf('+JSON.stringify(C)+').map(cpName)');A.deepEqual(n,['우리 국숫집','카페','<강변>']);
  A.equal(run('return cpTitle('+JSON.stringify(C)+')'),'우리 국숫집, <강변> 외 1곳');
});
test('들른 순서에 적은 글은 코드로 살아나지 않는다',()=>{const h=run('return cpList('+JSON.stringify(C)+')');A.ok(!h.includes('<강변>'));A.ok(h.includes('data-cpgo="c1"'));A.equal(run('return cpList({stops:"x"})'),'')});
test('저장하는 글에는 카카오에서 받은 이름과 자리가 없다',()=>{
  const s=cut('stops=S.map(s=>','pics=stops.flatMap');A.ok(!/lat|lng|name|addr/.test(s),s);
});
test('코스로 들른 곳도 다녀온 곳으로 친다',()=>{A.equal(RH.visitedPlace([C],{id:'101',name:'x'}).id,'c1');A.equal(RH.visitedPlace([C],{id:'999',name:'x'}),null)});
test('공개할 때 코스를 기록 그대로 싣는다',()=>{A.deepEqual(OF.postOf(C,'a',1).stops,C.stops);A.ok(OF.openable(C))});
