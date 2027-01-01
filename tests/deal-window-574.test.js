require('./_clock')('2026-12-30T12:00:00+09:00');
// 단지 창 첫 화면: 필요한 내 돈은 가정, 참고용, 셈에 쓴 대출과 함께만 보인다. 거래가 적으면 그림을 그리지 않는다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const s=require('./_full.js')();
const cut=(a,b)=>{const i=s.indexOf(a);assert.ok(i>=0,a);return s.slice(i,s.indexOf(b,i)+b.length)};
const make=(o,x,v)=>{const two=cut('const moneyTwo=','\n').trim()+cut('const pctOf=','\n').trim(),row=cut("const mnHTML=","</div></div>';");
 return new Function('bankView','needIn','needAt','maxGuess','ansOf','kr','won','myM','PM','payName',two+row+'const f='+cut('(a,c)=>{\n if(c.q?.best?.bank)return','\n}')+';return (a,c)=>mnHTML("moneyLine",f(a,c),"")')(0,()=>v,()=>x,()=>o.g,()=>o,n=>n+'만',n=>n+'만',()=>'내 돈',()=>'매달',()=>'월 상환액')({},{q:{}})};
test('대출을 안 골라도 금액 옆에 참고용과 대출과 상환액이 함께 있다',()=>{
 const h=make({st:'ok',t:'예산 내',need:13156,pay:161,g:true},{loan:28700,pay:161},{P:41000,K:41000});
 for(const t of ['참고용','13156만','대출 28700만','70%','월 161만','세금·복비 포함','예산 내','대출 선택'])assert.ok(h.includes(t),t);
});
test('돈이 모자라면 얼마가 모자란지 접지 않고 적는다',()=>{
 assert.ok(make({st:'no',t:'4200만 부족',need:13156,pay:161},{loan:28700,pay:161},{P:41000,K:41000}).includes('4200만 부족'));
});
test('대출이 없으면 오른쪽 상환액 칸을 만들지 않는다',()=>{
 const h=make({st:'ok',t:'대출 없이 예산 내',need:42000,pay:0},{loan:0},{P:41000,K:41000});
 assert.ok(!h.includes('갚을 돈'));assert.ok(h.includes('대출 없이'));
});
test('대출 조건을 모르면 금액을 적지 않고 확인 필요를 적는다',()=>{
 const h=make({st:'ask',t:'대출 조건 확인 필요',g:true,need:13156},{loan:28700,pay:161},{P:41000,K:41000});
 assert.ok(!h.includes('13156'));assert.ok(!h.includes('70%'));assert.ok(h.includes('확인 필요'));
});
// 넣은 호가와 KB시세의 근거: 금액과 넣은 날은 늘 보이고, 30일이 지난 호가와 날짜를 모르는 값에만 확인 필요
const basis=(v,at,d,loan=1)=>{const day=n=>n==null?undefined:new Date(Date.UTC(2026,11,27)-n*864e5).toISOString().slice(0,10);
 return new Function('planToday','priceSlot','fairSaved','askCur','kr','priceSource','needAt','needIn',cut('const inDays=','\n')+cut('function basisHTML','\n}')+';return basisHTML')(()=>'2026-12-27',()=>'k',()=>({at:{kb:at==null?undefined:day(at).slice(2).replace(/-/g,'.')}}),()=>d==null?null:{d:day(d)},n=>n+'만',()=>({hi:41000}),()=>0,()=>0)({},{P:v.p||41000,name:'호가',...v},{loan}).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()};
test('셈의 근거에 넣은 값과 날짜를 적고, 오래된 호가만 확인하라고 한다',()=>{
 assert.strictEqual(basis({p:0,k:0}),'실거래 기준 계산');
 assert.strictEqual(basis({p:42000,k:40000},0,0),'호가 42000만 기준 · 12월 27일 입력 KB시세 40000만 기준 · 12월 27일 입력');
 assert.ok(!basis({p:42000,k:40000},30,30).includes('확인 필요'));
 assert.ok(basis({p:42000,k:0},null,60).startsWith('호가 42000만 기준 · 10월 28일 입력 · 확인 필요'));
 assert.ok(basis({p:42000,k:0},null,0).endsWith('KB시세는 실거래 기준'));
 assert.ok(basis({p:0,k:40000},60).startsWith('호가는 실거래 기준'));
 assert.ok(!basis({p:0,k:40000},60).includes('확인 필요'));
 assert.ok(basis({p:0,k:40000},null).includes('입력한 날 모름 · 확인 필요'));
 assert.ok(!basis({p:42000,k:0},null,0,0).includes('KB시세'),'대출이 없으면 KB시세는 셈에 안 들어간다');
});
const T=n=>Array.from({length:n},(_,i)=>{const d=new Date(Date.now()-(n-i)*864e5*5);return [String(d.getUTCFullYear()).slice(2)+'.'+String(d.getUTCMonth()+1).padStart(2,'0')+'.'+String(d.getUTCDate()).padStart(2,'0'),5,40000+i*100]});
const mini=tr=>{const w={X_floorPick:()=>({})};new Function('window','kr','histDay',cut('window.X_mini=','\n};'))(w,n=>n+'만',d=>{const [y,m,x]=d.split('.').map(Number);return Date.UTC(2000+y,m-1,x)});return w.X_mini({tr},59)};
test('거래가 한 건이면 비우고, 여섯 건보다 적으면 글만, 여섯 건부터 그림을 그린다',()=>{
 assert.strictEqual(mini(T(1)),'');assert.ok(!mini(T(3)).includes('<svg'));assert.ok(mini(T(3)).includes('부터 3건'));assert.ok(mini(T(6)).includes('<svg'));
 assert.strictEqual(mini(T(3).map(t=>[...t,1])),'','직거래는 뺀다');
});
// KB시세와 견준 까닭은 자료에서 찾은 것만 적고, 10% 넘게 벌어질 때만 조심할 점에 올린다.
const kbw=(P,K,tr,v=null,W={up:[],down:[]},typed=1)=>{const pick=require('../app/pick.js');return new Function('kbIn','typedP','trS','HMPick','now','kr','day4',cut('const KBFAR=.1','\n}')+';return kbWhy')(()=>K,()=>typed?P:0,()=>tr,pick,new Date(),n=>n+'만',d=>d)({},P,v,W)};
const flat=(...V)=>V.map((x,i)=>{const t=T(V.length*20)[i*20+19];return [t[0],8,x,0]});
test('호가 줄은 KB시세와의 차이와 까닭 하나를 적고, 비슷해도 차액을 숨기지 않는다',()=>{
 const say=(...x)=>kbw(...x)?.t;
 assert.strictEqual(kbw(42000,0,[]),null);
 assert.strictEqual(say(42500,40500,flat(42400)),'KB시세보다 2000만 높아요 · 이 단지 실거래도 높아요');
 assert.strictEqual(say(39000,41000,flat(41000)),'KB시세보다 2000만 낮아요 · 이 단지 실거래보다 낮아요');
 assert.strictEqual(say(39000,41000,flat(39000)),'KB시세보다 2000만 낮아요 · 이 단지 실거래도 낮아요');
 assert.strictEqual(say(48000,41000,flat(46500)),'KB시세보다 7000만 높아요 · 이 단지 실거래도 높아요','차이의 대부분이 실거래에서 온다');
 assert.strictEqual(say(34000,41000,flat(35500)),'KB시세보다 7000만 낮아요 · 이 단지 실거래도 낮아요');
 assert.ok(kbw(48000,41000,flat(46500)).d.some(x=>x.includes('5500만 높아요')&&x.includes('1500만 높아요')));
 assert.strictEqual(say(41500,41000,flat(41000)),'KB시세와 비슷해요 (+500만) · 이 단지 실거래도 비슷해요');
 assert.strictEqual(say(41000,41000,flat(39000)),'KB시세와 같아요 · 이 단지 실거래보다 높아요');
 assert.strictEqual(say(41000,41000,[]),'KB시세와 같아요 · 최근 실거래 없음');
 assert.strictEqual(kbw(44000,41000,flat(44000),null,undefined,0).name,'실거래');
});
test('10% 넘게 벌어지면 알리고, 주변 집과 호재는 까닭 줄에 쓰지 않는다',()=>{
 const x=kbw(48000,41000,flat(41000),{k:'cheap',n:4,over:4,under:0,L:[]},{up:[{t:'철도 공사 중'}],down:[]});
 assert.ok(x.far&&x.up);assert.strictEqual(x.why,'이 단지 실거래보다 높아요');assert.strictEqual(x.pct,'17%');
 assert.ok(x.d.some(t=>t.includes('4곳은 더 비싸게 거래'))&&x.d.some(t=>t.includes('알 수 없어요')));
 assert.ok(!kbw(44000,41000,flat(41000)).far);
});
