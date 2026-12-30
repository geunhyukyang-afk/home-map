// 화면을 다시 그려도 키우고 옮겨 둔 지도가 그대로인지 지킨다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),core=fs.readFileSync(__dirname+'/../app/priv/core.js','utf8');
const cut=(a,b)=>{const i=core.indexOf(a);A.ok(i>=0,a);return core.slice(i,core.indexOf(b,i))};
test('맛집 지도는 다시 그릴 때 새로 만들지 않고 보던 것을 옮겨 쓴다',()=>{
 A.match(cut('function rhMiniMount(){','area.hcTurn!==turn'),/if\(rhMiniKeep\(area\)\)return/);
 const k=cut('function rhMiniKeep(area){','function rhMiniKakao(');A.ok(k.includes('area.replaceWith(old)')&&!k.includes('new kk.Map'));
});
test('손으로 키우거나 옮긴 지도는 뒤늦게 온 자료가 다시 맞추지 않는다',()=>{
 let lv=5,fit=0,moved=false;const M={map:{getLevel:()=>lv},lv0:5,fitNear:()=>fit++},DBL={n:0};
 const f=new Function('RHSH','RHMINIK','DBL','rhMapMoved','rhNearOn','requestAnimationFrame',cut('let nearFitT=0;','function rhNearPaintAll')+';return {nearFitSoon,nearFitNew}')('mid',M,DBL,()=>moved,()=>true,g=>{g();return 0});
 f.nearFitSoon();A.equal(fit,1);lv=3;f.nearFitSoon();A.equal(fit,1);lv=5;moved=true;f.nearFitSoon();A.equal(fit,1);moved=false;DBL.n=2;f.nearFitSoon();A.equal(fit,1);
 DBL.n=0;lv=3;f.nearFitNew();A.equal(fit,2);
});
test('부동산 지도도 같은 곳이면 보던 배율을 잇고, 새로 고른 자리는 그 자리에 맞춘다',()=>{
 A.ok(core.includes('mapNow?.key===data.key&&!mapNow.el.isConnected)mapHold(true)'));A.ok(core.includes('const mapNew=()=>{mapKeep=null;if(mapNow)mapNow.key=null}'));
 A.ok(cut('function homesAround(ll,name){','\n}').includes('mapNew()'));
});
