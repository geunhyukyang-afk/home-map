const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),f=R('priv/finder.js');
const cut=(t,a,b)=>{const i=t.indexOf(a),j=t.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return t.slice(i,j)};
test('손가락으로 미는 동안에는 다시 그리지 않고, 멈추면 그린다',()=>{
  let now=1000;const H={},Q=[],c=vm.createContext({window:{},addEventListener:(n,g)=>{(H[n]??=[]).push(g)},Date:{now:()=>now},setTimeout:g=>{Q.push(g);return Q.length},clearTimeout(){},document:{activeElement:null,querySelector:()=>null},scrollY:0,render(){c.n++},scrollTo(){},n:0,Promise});
  vm.runInContext(cut(s,'let mvAt=0,mvDown=false;','try{applyBrand()}')+';this.go=rq;this.mv=hcMoving;this.still=hcStill',c);
  c.go();Q.pop()();A.equal(c.n,1);
  H.scroll[0]();c.go();Q.pop()();A.equal(c.n,1);now+=300;Q.pop()();A.equal(c.n,2);
  c.go();for(let i=0;i<40;i++){H.scroll[0]();now+=150;Q.pop()?.();if(c.n===3)break}A.equal(c.n,3);
});
test('받은 단지 자료도 멈춘 다음에 화면에 넣는다',()=>{A.ok(s.includes('readRegion(r.f).then(hcStill)'));A.match(cut(s,'function natPeek(','const natMissed='),/then\(hcStill\)/)});
test('단지 자료는 쉬는 틈에 조금씩 미리 정리하고, 정리한 값은 한 번에 할 때와 같다',()=>{
  const w=cut(f,'let warmT=0,warmJob=null;','XAFTER.push(t=>{if(t===');A.match(w,/performance\.now\(\)<end/);A.match(w,/IDX\.set\(J\.f,\{L:J\.L,size:J\.n,sd:J\.sd,v:J\.v\}\)/);A.match(cut(f,'function homes(){','const byId='),/I\.L!==L\|\|I\.size!==L\.length\|\|I\.sd!==x\.sd/);
});
test('보기만 하고 닫은 집 창은 뒤 화면을 다시 그리지 않는다',()=>A.ok(f.includes("if(used&&!document.querySelector('dialog[open]')")));
