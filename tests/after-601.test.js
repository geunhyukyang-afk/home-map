// 데이트 자리는 짐작하지 않는다, 마지막에 고른 것이 이긴다, 저장은 상대 기록을 고치지 않는다, 자주 쓰는 화면부터 연다.
const {test}=require('node:test'),A=require('node:assert/strict'),html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const RH={inKorea:(a,b)=>a>33&&a<39&&b>124&&b<132};
const here=(near,sync)=>new Function('RHNEAR','rhCenterSync','RH','dSpot','dSpotLabel','dStart',cut('function dCenter(){','const dHere=')+'return dCenter()')(near,()=>sync,RH,()=>null,()=>'',()=>['이름난곳','','',[37.6,126.9]]);
test('직장, 사는 곳, 지난 기록으로는 데이트 자리를 정하지 않는다',()=>{
  for(const src of ['work','home','record','none']){const r=here({},{ll:[37.5,127],src,name:'가'});A.equal(r.src,'start',src);A.equal(r.name,'이름난곳');A.deepEqual(r.ll,[37.6,126.9])}
  A.equal(here({},{ll:[37.5,127],src:'area',name:'나구'}).name,'나구');
  const g=here({src:'geo',ll:[37.1,127.1]},{ll:[37.5,127],src:'area',name:'나구'});A.equal(g.src,'geo','내 위치를 누르면 앞서 고른 동네보다 먼저');A.deepEqual(g.ll,[37.1,127.1]);
});
test('저장하기는 내 문서에만 쓰고, 앞서 남긴 표시도 읽는다',()=>{
  const p=(picks,c)=>new Function('me','picks',cut('let RHPICKS=null;','\nconst rhLinkHTML')+'RHPICKS=picks;return rhPicked')('u1',picks)(c);
  A.equal(p({},{id:'a',sv:{u1:5}}),true);A.equal(p({a:0},{id:'a',sv:{u1:5}}),false);A.equal(p({a:9},{id:'a'}),true);A.equal(p(null,{id:'a'}),false);
  A.equal(html.includes("update({['sv."),false);
  A.ok(html.includes("RHFOLD==='saved_'?rhPicked(c)"),'저장한 것을 모아 볼 곳이 있다');
});
test('자주 쓰는 화면부터 열되 메뉴 자리는 바꾸지 않는다',()=>{
  const b=cut('메뉴 자리는 그대로 두고','document.addEventListener');
  const run=L=>{const m={'hc-tabs':L};new Function('store',b.slice(b.indexOf('\n'),b.lastIndexOf('}')))({get:(k,v)=>m[k]??v,set:(k,v)=>m[k]=v});return [m['hc-avw'],m['hc-uhou']].join()};
  A.equal(run([]),'list,0');A.equal(run(Array(5).fill('map')),'list,0');A.equal(run(Array(6).fill('map')),'map,0');
  A.equal(run(Array(7).fill('feed')),'talk,0');A.equal(run(Array(6).fill('home')),'list,1');
});
