const test=require('node:test'),assert=require('node:assert');
const T=require('../app/terms.js');
test('이름은 겹치지 않고, 함께 볼 말은 모두 있다',()=>{
  const K=T.LIST.map(t=>t.k);assert.equal(new Set(K).size,K.length);
  for(const t of T.LIST)for(const s of t.see){assert.ok(T.get(s),t.k+' -> '+s);assert.notEqual(s,t.k)}
});
test('풀이는 짧고 쉬운 말투다',()=>{
  for(const t of T.LIST){
    assert.ok(t.s.length<=60&&t.m.length<=90,t.k+' '+t.s.length+' '+t.m.length);
    for(const x of [t.s,t.m])assert.match(x,/(요|세요)\.$/,t.k)
  }
});
test('상환 방법의 예는 계산과 같다',()=>{
  const P=1e8,r=.04/12,n=360,even=P*r/(1-(1+r)**-n),won=x=>{const c=Math.round(x/1000),m=Math.floor(c/10);return m+'만 '+c%10+'천 원'},man=x=>Math.round(x/1e4).toLocaleString('en-US')+'만 원';
  const R=T.get('repay').ex.rows;
  assert.deepEqual(R[0].slice(1),[won(even),won(P/n+P*r)]);
  assert.deepEqual(R[1].slice(1),[won(even),won(P/n+P/n*r)]);
  assert.deepEqual(R[2].slice(1),[man(even*n-P),man(P*r*(n+1)/2)])
});
test('여러 이름으로 찾는다',()=>{
  for(const [q,k] of [['ltv','ltv'],['엘티브이','ltv'],['원금 균등','repay'],['복비','fee'],['줍줍','leftover'],['종부세','hold'],['허그','guard'],['채권최고액','mort']])assert.equal(T.find(q)[0]?.k,k,q);
  assert.equal(T.find('없는말없는말').length,0);assert.equal(T.find('').length,T.LIST.length)
});
test('제목에서 고르는 말은 모두 있는 말이다',()=>{
  for(const [s,k] of [['특약: 수리와 근저당','mort'],['근저당 말소','off'],['가압류','seize'],['전입신고와 확정일자','fixdate'],['소유권 이전 등기','transfer'],['토지거래허가구역 여부','permit'],['이사 예약','']])assert.equal(T.pick(s),k,s);
  const D=require('../app/deal.js');for(const x of D.BUY.flatMap(s=>s.subs)){const k=T.pick(x.t);if(k)assert.ok(T.get(k),x.t)}
});
