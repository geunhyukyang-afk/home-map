// 단지 창 첫 화면: 필요한 내 돈은 가정, 참고용, 셈에 쓴 대출과 함께만 보인다. 거래가 적으면 그림을 그리지 않는다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a);assert.ok(i>=0,a);return s.slice(i,s.indexOf(b,i)+b.length)};
const make=(o,x,v)=>new Function('bankView','needIn','needAt','maxGuess','ansOf','ifPrice','ansSay','kr','won','myM','PM','payName','return '+cut('(a,c)=>{\n if(c.q?.best?.bank)return','\n}').replace(/;$/,''))(0,()=>v,()=>x,()=>o.g,()=>o,()=>'가정',()=>'답',n=>n+'만',n=>n+'만',()=>'내 돈',()=>'매달',()=>'월 상환액')({},{q:{}});
test('대출을 안 골라도 금액 옆에 가정과 참고용과 대출이 함께 있다',()=>{
 const h=make({st:'ok',g:true,need:13156},{loan:28700,pay:161},{P:41000,K:41000});
 for(const t of ['가정','참고용','13156만','대출 28700만 (집값 70%) 기준','월 161만 상환','대출 고르기'])assert.ok(h.includes(t),t);
});
test('대출 조건을 모르면 금액을 적지 않는다',()=>{
 const h=make({st:'ask',g:true,need:13156},{loan:28700,pay:161},{P:41000,K:41000});
 assert.ok(!h.includes('13156'));assert.ok(!h.includes('70%'));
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
