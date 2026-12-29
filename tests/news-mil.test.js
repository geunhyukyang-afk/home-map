// 군 복무: 나이에서 6년까지만 빼고, 5년은 처음 감면받은 날부터 세며, 나만 보는 자리에 둔다.
const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const N=require('../app/news.js'),core=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8');
const T='2026-12-29',me=o=>({age:N.ageAt(o.birth||'1991-05-10',T),birth:'1991-05-10',join:'2026-12-02',hire:N.ageAt(o.birth||'1991-05-10',o.join||'2026-12-02'),today:T,inc:4800,noHome:true,first:true,...o});
const sme=o=>N.judge(N.byId('sme'),me(o)),mil=(a,b)=>({a,b});
test('나이에서 복무 기간을 빼되 6년까지만 뺀다',()=>{
 assert.equal(N.shift('1991-05-10',mil('2012-01-01','2013-12-31'),6),'1993-05-10');
 assert.equal(N.shift('1991-05-10',mil('2010-01-01','2019-12-31'),6),'1997-05-10');
 assert.equal(sme({}).ask,'mil');assert.equal(sme({mil:{no:1}}).v,'no');
 assert.equal(sme({mil:mil('2012-01-01','2013-12-31')}).ask,'prev');
 // 8년을 복무해도 6년만: 만 40세까지는 되고 만 41세는 안 된다
 const long=mil('2008-01-01','2015-12-31');assert.equal(sme({birth:'1986-05-10',mil:long}).ask,'prev');assert.equal(sme({birth:'1985-05-10',mil:long}).v,'no');
 // 경계: 두 해를 빼면 꼭 만 34세
 assert.equal(sme({birth:'1990-05-10',mil:mil('2012-01-01','2013-12-31')}).ask,'prev');assert.equal(sme({birth:'1989-05-10',mil:mil('2012-01-01','2013-12-31')}).v,'no');
});
test('5년은 처음 감면받은 회사에 들어간 날부터 세고, 옮겨도 다시 시작하지 않는다',()=>{
 const o={birth:'1993-05-10'};assert.match(sme({...o,prev:'n'}).why,/2031년 12월까지 받아요/);assert.match(sme({...o,prev:'2023-03-02'}).why,/2028년 3월까지 받아요.*감면 업종/);
 const x=sme({...o,prev:'2021-03-02'});assert.equal(x.v,'no');assert.match(x.why,/2026년 3월에 끝났어요/);
 assert.equal(sme({...o,prev:'2021-12-20'}).v,'check');assert.equal(sme(o).ask,'prev');
});
test('다른 청년 혜택은 저마다의 한도로 빼고, 없는 혜택에는 빼지 않는다',()=>{
 for(const id of ['dream','future']){const j=o=>N.judge(N.byId(id),me(o));assert.equal(j({}).ask,'mil',id);assert.notEqual(j({mil:mil('2012-01-01','2013-12-31')}).v,'no',id);assert.equal(j({mil:{no:1}}).v,'no',id)}
 for(const id of ['youth-rent','youth-buy'])assert.ok(!N.byId(id).need.some(c=>c.mil),id);
});
test('제대군인 지원은 5년 넘게 간부로 복무한 사람에게만 보이고, 기한이 지난 것은 된다고 하지 않는다',()=>{
 const has=v=>{const G=N.gains(me({vet:v}),{},T);return [...G.on,...G.no].some(r=>r.x.id==='vet')};assert.deepEqual([undefined,0,4,5,7].map(has),[false,false,false,true,true]);
 const x=N.byId('vet');assert.match(x.care.join(),/전직지원금은 전역하고 6개월 안/);assert.doesNotMatch(x.gain(),/전직지원금|150만/);assert.equal(N.judge(x,me({vet:7})).v,'check');
});
test('군 복무는 나만 보는 자리에 두고, 상대의 판정에는 쓰지 않는다',()=>{
 assert.match(core,/w===nwW\(\)\?\{mil:milGet\(\)/);assert.match(core,/o\.mil=v;else delete o\.mil;store\.set\('hc-news',o\)/);assert.doesNotMatch(core,/saveLife\(\{mil/);
 assert.match(core,/row\('shield','군 복무',milLabel\(\),'data-mil'\)/);
});
