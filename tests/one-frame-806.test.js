require('./_page');
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),css=R('index.html'),rent=R('rent-guide.js');
const cut=(t,a,b)=>{const i=t.indexOf(a),j=t.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return t.slice(i,j)};
const [pack,spread]=vm.runInNewContext('('+'()=>{'+cut(s,'function pinPack(','// 작은 지도 두 장이')+';return [pinPack,pinSpread]})()');
test('데이트와 부동산 지도는 높이, 모서리, 안쪽 여백이 같다',()=>{
  A.match(css,/#uhome \.dMapCard[^{]*\{width:calc\(100% - 40px\)!important;height:236px!important;margin:0 20px 18px!important;border-radius:16px!important\}/);
  A.match(css,/\.hMapWrap \.hMapCard(?::not\(#_\))+\{[^}]*height:236px!important[^}]*border-radius:16px!important/);
});
test('지도 위 동네 이름은 두 화면이 같은 모양이고, 아래 목록이 보여 주는 지역과 같다',()=>{
  A.ok(s.includes('class="uhHead mapHd"><button type="button" class="uhWhere"'));
  const h=cut(s,'function hHead(pins){','function hHeadPut(');
  A.ok(h.includes("window.X_rentTop?.(k)")&&h.includes("window.X_rentPins?.()")&&h.includes("if(twOn())return {t:'둘의 중간'"));
});
test('예산 내 전세 목록이 보이면 지도에도 그 단지와 그 값을 찍는다',()=>{
  const f=cut(rent,'window.X_rentTop=k=>{','// 조건을 넣기 전의'),w={};
  vm.runInNewContext(f,{window:w,stored:()=>({top:{jeon:{q:1,ask:{sg:['1','2']},L:[{c:'1',name:['가','나'],last:['d',3,50000]}]}}}),sgNames:L=>'동네'+L[0],KIND:{jeon:'전세'},title:n=>n[1],won:x=>x+'만'});
  const t=w.X_rentTop('jeon');A.equal(t.at,'동네1 외 1곳');A.equal(JSON.stringify(t.L[0]),'{"id":"jeon:0","sg":"1","name":"나","pt":"50000만"}');A.equal(w.X_rentTop('wol'),null);
  A.ok(rent.includes("'data-rentone=\"'+k+':'+i+'\"'"),'핀을 누르면 목록의 그 줄이 열린다');
});
test('이름표는 크게 보기 단추 밑으로 들어가지 않고, 붙은 번호는 벌어진다',()=>{
  const v=pack([{x:300,y:180,w:120}],350,0,[[260,190,350,236]])[0];A.ok(!(v.m==='tg'&&v.low&&v.dx===0));
  const P=spread([{x:100,y:100,big:true},{x:104,y:100,big:true}]);A.ok(Math.hypot(P[0].x-P[1].x,P[0].y-P[1].y)>=20);
});
