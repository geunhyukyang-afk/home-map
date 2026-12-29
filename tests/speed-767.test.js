const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),f=R('priv/finder.js');
const cut=(t,a,b)=>{const i=t.indexOf(a),j=t.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return t.slice(i,j)};
test('손가락으로 미는 동안에는 다시 그리지 않고, 멈추면 그린다',()=>{
  let now=1000;const H={},Q=[],c=vm.createContext({window:{},addEventListener:(n,g)=>{(H[n]??=[]).push(g)},Date:{now:()=>now},setTimeout:g=>{Q.push(g);return Q.length},clearTimeout(){},document:{activeElement:null,querySelector:()=>null},scrollY:0,MERGED:0,classSoon:(a,b)=>b(),akDrop(){},render(){c.n++},scrollTo(){},n:0,Promise});
  vm.runInContext(cut(s,'let mvAt=0,mvDown=false;','try{applyBrand()}')+';this.go=rq;this.mv=hcMoving;this.still=hcStill',c);
  c.go();Q.pop()();A.equal(c.n,1);
  H.scroll[0]();c.go();Q.pop()();A.equal(c.n,1);now+=300;Q.pop()();A.equal(c.n,1);now+=1300;Q.pop()();A.equal(c.n,2);
  // 자료가 잇따라 오면 1.5초에 한 번만 그리고, 무엇을 누르면 바로 그린다.
  c.go();now+=100;Q.pop()();A.equal(c.n,2);H.click[0]();now+=50;Q.pop()();A.equal(c.n,3);now+=1600;c.n=2;
  c.go();for(let i=0;i<40;i++){H.scroll[0]();now+=150;Q.pop()?.();if(c.n===3)break}A.equal(c.n,3);
});
test('받은 단지 자료도 멈춘 다음에 화면에 넣는다',()=>{A.ok(s.includes('readRegion(r.f).then(hcStill)'));A.match(cut(s,'function natPeek(','const natMissed='),/then\(hcStill\)/)});
test('단지 자료는 쉬는 틈에 조금씩 미리 정리하고, 정리한 값은 한 번에 할 때와 같다',()=>{
  const w=cut(f,'let warmT=0,warmJob=null;','XAFTER.push(t=>{if(t===');A.match(w,/performance\.now\(\)<end/);A.match(w,/IDX\.set\(J\.f,\{L:J\.L,size:J\.n,sd:J\.sd,v:J\.v\}\)/);A.match(cut(f,'function homes(){','const byId='),/I\.L!==L\|\|I\.size!==L\.length\|\|I\.sd!==x\.sd/);
});
test('보기만 하고 닫은 집 창은 뒤 화면을 다시 그리지 않는다',()=>A.ok(f.includes("if(used&&!document.querySelector('dialog[open]')")));
test('나눠 읽은 지역 자료는 통째로 읽은 것과 똑같다',async()=>{
  const c=vm.createContext({window:{},setTimeout,JSON,Promise});vm.runInContext(cut(s,'const breath=','// ── 단지 정보')+';this.go=readRows',c);
  const D=path.join(__dirname,'..','app/nat');let big=0;
  for(const f of fs.readdirSync(D).filter(f=>/^(?:v|u|uv|o)?\d+\.json$/.test(f))){const t=fs.readFileSync(path.join(D,f),'utf8'),v=await c.go(t);if(t.length>180000)big++;A.equal(JSON.stringify(v)===JSON.stringify(JSON.parse(t)),true,f)}
  A.ok(big>5);A.equal(JSON.stringify(await c.go('[]')),'[]');await A.rejects(c.go('[{"id":"1"'));
});
test('자료가 더 와도 그대로인 단지는 다시 셈하지 않고, 내용이 바뀐 단지는 다시 셈한다',()=>{
  const c=vm.createContext({n:0,PRO:{},me:'a',planToday:()=>'d',batch:f=>f()});vm.runInContext('let AKEEP=null;function aClass(a){n++;return {v:a.tr[0][2]}}'+cut(s,'let ACM=new Map(),','// 아래 메뉴로만')+cut(s,'const akDrop=',';document.addEventListener'.slice(1))+';this.go=aAll;this.drop=akDrop',c);
  const mk=(id,p)=>({id,tr:[['26.12.01',3,p]],_m:{ar:59}}),L=[mk('1',100),mk('2',200)];
  c.go(L);A.equal(c.n,2);c.go([mk('1',100),mk('2',200),mk('3',300)]);A.equal(c.n,3);
  A.equal(c.go([mk('1',150)])[0].c.v,150);A.equal(c.n,4);c.drop();c.go(L);A.equal(c.n,6);c.PRO={};vm.runInContext('PRO={}',c);c.go(L);A.equal(c.n,8);
});
test('자료를 다시 받아 그릴 때는 받은 때에 셈을 버린다',()=>{A.ok(s.includes('function rq(again){if(again!==1)akDrop()'));A.ok(s.includes('function render(){if(!NAVR&&!MERGED)akDrop()'))});
test('새 단지가 많으면 나눠 셈하고, 전체를 그릴 일이 섞이면 한 번에 전체를 그린다',async()=>{
  const Q=[],D=[],c=vm.createContext({window:{},PRO:{},me:'a',tab:'apt',AVW:'list',planToday:()=>'d',batch:f=>f(),inRg:()=>true,APT:Array.from({length:400},(_,i)=>({id:'n'+i,nat:1,tr:[1]})),aClass:()=>{t+=1;return {}},performance:{now:()=>t},setTimeout:f=>Q.push(f),hcStill:async()=>{}});let t=0;
  vm.runInContext(cut(s,'let ACM=new Map(),','// 아래 메뉴로만')+';this.go=classSoon;this.n=()=>ACM.size',c);
  c.go(()=>D.push('하나'));A.equal(D.length,0);Q.shift()();A.ok(c.n()>0&&c.n()<400);c.go(0,()=>D.push('전체'));c.go(()=>D.push('둘'));while(Q.length)Q.shift()();await 0;await 0;
  A.deepEqual(D,['전체']);A.equal(c.n(),400);c.APT.length=3;c.go(()=>D.push('곧'));A.equal(D[1],'곧');
});
