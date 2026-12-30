require('./_page');
// 부동산 큰 지도: 집·기록을 따로 켜고 끄고, 직장 거리만 볼 수 있고, 멀리서는 겹치지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);A.ok(i>0&&j>i,a);return s.slice(i,j)};
test('집·기록·직장 단추가 지도 위에 바로 있고, 고른 것은 저장된다. 하트는 처음에 꺼져 있다',()=>{
  const box=cut('const mapBox=','// 주변 시설 켜고 끄기');
  A.ok(box.indexOf('data-mhomes')<box.indexOf('MapMore')&&box.indexOf('data-mrecs')<box.indexOf('MapMore')&&box.indexOf('data-mwork')<box.indexOf('MapMore'));
  A.match(s,/let RHMAP=store\.get\('hc-mapsee',null\)\?\.rec===1/);A.match(s,/home:store\.get\('hc-mapsee',null\)\?\.home!==0/);
  A.match(s,/data-mrecs'\)\)\{RHMAP=!RHMAP;RHMF='';seeSave\(\)/);A.match(s,/data-mhomes'\)\)\{mapSee\.home=!mapSee\.home;seeSave\(\)/);
});
test('이름표는 겹치지 않고, 자리가 없으면 점으로 남는다',()=>{
  const src=cut('  const names=(L,w,h,spots)=>{','  const drawWork=');
  const put=[],f=new Function('covers','hangul','digits','PILL','put',src+'return names')(()=>[],t=>t.length*12,n=>String(n).length*7.6,28,(x,y,t,say,cls)=>put.push({x,y,name:t.name,cls}));
  f([{x:100,y:100,n:9,name:'가나구'},{x:104,y:102,n:50,name:'다라구'},{x:250,y:100,n:3,name:'마바구'},{x:101,y:101,n:2,name:'사아구'},{x:102,y:103,n:1,name:'자차구'}],390,600,[]);
  const N=put.filter(p=>p.name);A.ok(N.some(p=>p.name==='다라구'&&p.y===102));A.ok(N.some(p=>p.name==='마바구'));
  for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++)A.ok(Math.abs(N[i].x-N[j].x)>=60||Math.abs(N[i].y-N[j].y)>=28,N[i].name+N[j].name);
});
test('직장 거리 보기는 보여도 되는 직장만 쓰고, 상대가 안 켰으면 그 말만 한다',()=>{
  const src=cut('const wkName=','function wkFit()');A.ok(!src.includes('officePoint'));
  const run=(see,pt)=>new Function('see','pt',`const window={hcLinked:()=>true},PRO={},WHO=['나','하늘'],iAm=()=>'나',soloPerson=()=>'',crew=()=>WHO,noJob=()=>false,shOf=()=>false,seeW=w=>w==='나'||see,seenPoint=w=>seeW(w)?pt[w]:null,tripOn=()=>false,crowSay=()=>'직선 약 22km',esc=x=>x,roadLost=new Set(),location={origin:'',pathname:''};${src};return {s:wkState(),h:wkBarHTML()}`)(see,pt);
  const off=run(false,{나:[37.5,127],하늘:[37.4,127.1]});A.equal(off.s.L.length,1);A.ok(off.h.includes('직장 보이기를 아직 안 켰어요')&&off.h.includes('켜 달라고 하기')&&!off.h.includes('22km'));
  const on=run(true,{나:[37.5,127],하늘:[37.4,127.1]});A.equal(on.s.L.length,2);A.ok(on.h.includes('직선 약 22km'));
  const none=run(true,{나:[37.5,127]});A.ok(none.h.includes('직장 위치가 아직 없어요')&&none.h.includes('골라 달라고 하기'));
  const mine=run(true,{});A.ok(mine.h.includes('내 직장 위치가 없어요')&&mine.h.includes('data-myed'));
});
test('지도를 이어 쓸 때 앞서 그리던 일은 멈추고, 목록은 손으로 여닫을 때만 움직인다',()=>{
  A.match(s,/mapNow\.kill=\(\)=>\{dead=true;/);A.match(s,/if\(dead\|\|!el\.isConnected\)return;/);
  A.match(html,/body\.mapView\.sheetGo #p-apt \.mapResults\.mSheet>\.mapSheet\{transition/);
});
