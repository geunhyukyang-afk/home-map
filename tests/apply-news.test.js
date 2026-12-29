// 데이트 첫 화면의 청약 소식 한 줄: 관심 공고의 접수일이 먼저, 다음은 찜한 집과 같은 시군구의 새 공고.
const {test}=require('node:test'),A=require('node:assert/strict'),html=require('./_full.js')();
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const src=cut('function dPickSg(){','const dAnnRow=');
const N=(id,o={})=>({id,t:id+' 공고',reg:'서울 중구',kind:'분양',sg:'11140',s:[['공고','2026-12-28'],['특별공급','2027-01-04'],['1순위','2027-01-05','2027-01-06']],...o});
const run=(D,{at='2026-12-29T12:00:00',marks={},homes=['h1'],peer='',seen=[],out=[],sgs={h1:'11140'},me='u1'}={})=>{
  const box={'hc-ann-seen':seen,'hc-pick-sg':sgs},now=Date.parse(at+'+09:00'),day=new Date(now+324e5).toISOString().slice(0,10);
  const D0=class extends Date{constructor(...a){a.length?super(...a):super(now)}static now(){return now}};
  const ended=e=>(e[2]||e[1])<day,entryEvent=k=>!/서류|발표|계약/.test(k)&&/접수|순위|특별공급|일반공급|사전청약/.test(k);
  return new Function('Date','D','me','store','peerOf','pickedIds','APT','mk','actionable','noticeClock','entryEvent','outC',src+'return dAnnNow()')(
    D0,D,me,{get:(k,d)=>box[k]??d,set:(k,v)=>{box[k]=v}},()=>peer,()=>homes,[],(u,id)=>marks[u]?.[id]||{},x=>x.s.some(e=>entryEvent(e[0])&&!ended(e)),()=>({ended}),entryEvent,x=>out.includes(x.id));
};
test('찜한 집과 같은 시군구의 새 공고만, 가장 새것 하나를 알린다',()=>{
  const r=run([N('a'),N('b',{s:[['공고','2026-12-29'],['1순위','2027-01-07']]}),N('c',{sg:'11110'})]);
  A.equal(r.id,'b');A.equal(r.kind,'ann');A.equal(r.b,'서울 중구 새 분양 공고');A.ok(r.s.startsWith('1월 7일부터 접수'));
  A.equal(run([N('a')],{homes:[]}),null,'찜한 집이 없으면 아무것도 띄우지 않는다');
  A.equal(run([N('a')],{sgs:{}}),null,'집의 지역을 모르면 짐작하지 않는다');
  A.equal(run([N('a')],{me:null}),null);
});
test('본 공고, 두 주 지난 공고, 자격이 안 맞는 공고, 이미 정한 공고는 띄우지 않는다',()=>{
  A.equal(run([N('a')],{seen:['a']}),null);A.equal(run([N('a')],{out:['a']}),null);
  A.equal(run([N('a',{s:[['공고','2026-12-10'],['1순위','2027-01-05']]})]),null);
  A.equal(run([N('a')],{marks:{u1:{a:{i:'no'}}}}),null);
  A.equal(run([N('a',{s:[['공고','2026-12-20'],['1순위','2026-12-28']]})]),null,'접수가 끝난 공고');
});
test('관심 공고는 단계 이름 그대로, 오늘과 내일만 알린다',()=>{
  const m={u1:{a:{i:'yes'}}},on=(at,o)=>run([N('a')],{at,marks:m,...o})?.b;
  A.equal(on('2027-01-02T12:00:00'),undefined);
  A.equal(on('2027-01-03T12:00:00'),'내일 특별공급 접수');
  A.equal(on('2027-01-04T12:00:00'),'오늘 특별공급 접수');
  A.equal(on('2027-01-04T12:00:00',{seen:['a|특별공급|2027-01-04']}),'내일 1순위 접수 시작');
  A.equal(on('2027-01-05T18:00:00'),'내일 1순위 접수 마지막 날');
  A.equal(on('2027-01-06T18:00:00'),undefined,'오후 5시가 지나면 오늘 접수한다고 말하지 않는다');
  A.equal(run([N('a')],{at:'2027-01-04T12:00:00',marks:{u1:{a:{i:'yes',a:1}}}}),null,'이미 신청한 공고');
  A.equal(run([N('a')],{at:'2027-01-04T12:00:00',marks:{u2:{a:{i:'yes'}}},peer:'u2'}).kind,'due','상대가 관심 표시한 공고도 알린다');
});
test('맨 위 차례: 물은 것, 관심 공고 접수일, 새 기록, 새 공고',()=>{
  const kind=(ask,n,news)=>new Function('mwAskRow','dAnnNow','dNews','rpNew','dMealRow','dMemRow',cut('const dTopKind=','\n')+';return dTopKind()')(()=>ask,()=>n&&{kind:n},()=>news?[1]:[],()=>[],()=>'x',()=>'x');
  A.equal(kind('q','due',1),'ask');A.equal(kind('','due',1),'due');A.equal(kind('','ann',1),'news');A.equal(kind('','ann',0),'ann');A.equal(kind('',null,0),'meal');
});
test('상대가 고른 음식 줄을 누르면 접힌 칸이 펴진다',()=>A.ok(html.includes("m=x?.closest('details');if(m)m.open=true")));
