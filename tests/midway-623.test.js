// 둘의 중간: 각자 직접 고른 출발 동네만 쓰고, 기기의 위치나 직장, 사는 곳은 보내지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=require('./_full.js')(),RH=require('../app/record-hub.js');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const src=cut('// ── 둘의 중간 ──',"document.addEventListener('click',e=>{if(e.target.closest?.('[data-mw]'))");
const NAT={d:{가도:{sg:{1:['서구',0,37.5,126.8],2:['가운데구',0,37.5,127.0],3:['동구',0,37.5,127.2]}},나도:{sg:{1:['먼시',0,35.2,129.0]}}}};
const make=(pair,towns=[])=>new Function('NAT','RH','DTOWNS','me','pairOn',src+';return {mwMid,mwSpot,mwOf,set:v=>{DFROM=v}}')(NAT,RH,towns,'a',()=>pair);
test('중간은 더 먼 사람의 거리가 가장 짧은 동네다',()=>{
  const m=make('b');m.set({a:{sd:'가도',sg:'1'},b:{sd:'가도',sg:'3'}});
  A.deepEqual(m.mwSpot('mid'),{sd:'가도',sg:'2'});A.deepEqual(m.mwSpot('me'),{sd:'가도',sg:'1'});A.deepEqual(m.mwSpot('peer'),{sd:'가도',sg:'3'});
  m.set({a:{sd:'가도',sg:'1'},b:{sd:'가도',sg:'1'}});A.deepEqual(m.mwSpot('mid'),{sd:'가도',sg:'1'});
});
test('비슷하게 가까우면 이름난 동네를 먼저 고르고, 멀면 고르지 않는다',()=>{
  const S={a:{sd:'가도',sg:'1'},b:{sd:'가도',sg:'3'}};
  let m=make('b',[['호수길','가도','가운데구',[37.5,127.01]]]);m.set(S);A.equal(m.mwSpot('mid').n,'호수길');
  m=make('b',[['먼길','나도','먼시',[35.2,129]]]);m.set(S);A.equal(m.mwSpot('mid').n,undefined);
});
test('한 사람만 골랐거나 짝이 없으면 중간을 만들지 않는다',()=>{
  let m=make('b');m.set({a:{sd:'가도',sg:'1'}});A.equal(m.mwSpot('mid'),null);A.ok(!m.mwSpot('peer'));
  m.set({a:{sd:'없는도',sg:'9'},b:{sd:'가도',sg:'3'}});A.equal(m.mwSpot('mid'),null);
  m=make('');m.set({a:{sd:'가도',sg:'1'}});A.equal(m.mwSpot('mid'),null);
});
test('상대가 직접 고르면 내가 대신 고른 동네보다 앞선다',()=>{
  const f=new Function('NAT','RH','DTOWNS','me','pairOn',src+';return {mwSpot,set:(v,w)=>{DFROM=v;DPEER=w}}')(NAT,RH,[],'a',()=>'b'),g={u:'b',sd:'가도',sg:'3'};
  f.set({a:{sd:'가도',sg:'1'}},g);A.deepEqual(f.mwSpot('mid'),{sd:'가도',sg:'2'});
  f.set({a:{sd:'가도',sg:'1'}},{...g,u:'c'});A.equal(f.mwSpot('mid'),null);
  f.set({a:{sd:'가도',sg:'1'},b:{sd:'가도',sg:'1'}},g);A.deepEqual(f.mwSpot('mid'),{sd:'가도',sg:'1'});
});
test('보내는 값은 고른 동네와 물어본 때뿐이고, 위치와 직장과 사는 곳을 읽지 않는다',()=>{
  A.deepEqual([...src.matchAll(/await put\((\{[^}]*\})\)/g)].map(x=>x[1]).sort(),['{ask:Date.now()}','{sd,sg}']);
  // 상대 대신 골라 본 동네는 이 휴대전화에만 둔다.
  A.ok(src.includes("DPEER={u:p,sd,...at};store.set('hc-dpeer',DPEER)"));A.ok(src.includes("DFINE=at.ll?{u:me,sd,...at}:null;store.set('hc-dfine',DFINE)"));
  for(const w of ['geolocation','getCurrentPosition','workOf','seenPoint','seeW','pickedSpot','mapSpot','homeOf'])A.ok(!src.includes(w),w);
});
test('개인정보 안내에 적혀 있고, 탈퇴할 때 함께 지운다',()=>{
  for(const t of [html,read('privacy.html')])A.ok(t.includes('데이트 출발 동네(고르면 연결한 상대에게도 보여요)'));
  A.match(html,/for\(const k of \['routine','picks','datefrom','meal'\]\)tx\.delete/);
});
test('역으로 고르면 그 역에서 재고, 상대에게는 시군구만 간다',()=>{
  const T={sd:'가도',sg:'1',n:'서구',ll:[37.5,126.8]},V={sd:'가도',sg:'1',n:'서쪽역',ll:[37.52,126.83]};
  A.deepEqual(RH.finer(T,V),{...T,n:'서쪽역',ll:[37.52,126.83]});
  A.equal(RH.finer(T,{...V,sg:'2'}),T);A.equal(RH.finer(T,null),T);A.equal(RH.finer(T,{...V,ll:[0,0]}),T);
  const f=new Function('NAT','RH','DTOWNS','me','pairOn',src+';return {mwOf,set:(v,p,m)=>{DFROM=v;DPEER=p;DFINE=m}}')(NAT,RH,[],'a',()=>'b');
  f.set({a:{sd:'가도',sg:'1'}},{u:'b',sd:'가도',sg:'3',n:'동쪽역',ll:[37.51,127.21]},{u:'a',...V});
  A.equal(f.mwOf('a').n,'서쪽역');A.equal(f.mwOf('b').n,'동쪽역');
  // 다른 계정의 역은 쓰지 않고, 상대가 직접 고르면 내가 대신 고른 역은 물러난다.
  f.set({a:{sd:'가도',sg:'1'},b:{sd:'가도',sg:'3'}},{u:'b',sd:'가도',sg:'3',n:'동쪽역',ll:[37.51,127.21]},{u:'c',...V});
  A.equal(f.mwOf('a').n,'서구');A.equal(f.mwOf('b').n,'동구');
});
