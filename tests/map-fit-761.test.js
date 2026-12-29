const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv/core.js'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const f=(N,pins)=>{const c=vm.createContext({RHNEAR:N,nearPins:()=>pins});vm.runInContext(cut('function nearFitPts(){','// 점수는 순위를')+';this.f=nearFitPts',c);return JSON.parse(JSON.stringify(c.f()))};
const pins=Array.from({length:14},(_,i)=>({id:'p'+i,lat:37+i/1000,lng:127}));
test('찾은 곳이 있으면 지도를 그곳들에 맞추고, 순위가 있으면 앞의 열 곳에 맞춘다',()=>{
  A.equal(f({status:'loading',key:'k'},pins).length,0);A.equal(f({status:'ok',key:'k'},pins).length,14);
  A.equal(f({status:'ok',key:'k',byRate:{key:'k',ids:pins.map(p=>p.id)}},pins).length,10);
});
test('넓은 반경에서는 바로 옆 열다섯 곳이 아니라 반경 전체에서 찾는다',()=>{A.ok(s.includes("sort:N.radius>1000?'accuracy':'distance'"));A.ok(s.includes("'반경 '+esc(RH.radiusLabel(N.radius))+' 안 '"))});
test('손으로 옮긴 지도는 순위가 늦게 와도 다시 맞추지 않는다',()=>A.match(cut('async function nearRank(','document.addEventListener'),/!rhMapMoved\(\)/));
