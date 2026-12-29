const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js');
test('비교한 집 모두 걸리는 시간을 모르면 한 줄만 적고, 한 곳이라도 알면 집마다 적는다',()=>{
  const i=s.indexOf('const commutesKnown='),c=vm.createContext({goers:()=>['a','b'],aCm:(h,w)=>h[w]});vm.runInContext(s.slice(i,s.indexOf('\n',i)).replace('const ','var '),c);
  A.equal(c.commutesKnown([{},{a:{}}]),false);A.equal(c.commutesKnown([{},{b:{car:0}}]),true);
});
test('멀리 떨어진 다음 집은 거리 옆에 다른 날 추천이라고 한 번만 적는다',()=>{const n=R('priv/notice.js');A.equal(n.split('x-far').length,2);A.ok(n.includes('다른 날 추천'))});
