const assert=require('assert'),fs=require('fs'),T=require('../app/town.js');
const d=JSON.parse(fs.readFileSync(__dirname+'/../app/nat/index.json')).d,g=JSON.parse(fs.readFileSync(__dirname+'/../app/facts/dong.json'));
const f=(t,D=g)=>{const r=T.find(t,d,D);return r.L.length?r.L.map(x=>x.name).join('|'):r.ask.length?'?'+r.ask.length:r.need?'need':''};
// 구까지 적은 글, "구"를 빼고 적은 글, 붙여 쓴 글
assert.strictEqual(f('성남 수정구 신흥동'),'성남시 수정구');
assert.strictEqual(f('경기도 성남시 분당구 정자동'),'성남시 분당구');
assert.strictEqual(f('분당'),'성남시 분당구');assert.strictEqual(f('성남 분당'),'성남시 분당구');
assert.strictEqual(f('성남시수정구신흥동'),'성남시 수정구');assert.strictEqual(f('경기도성남시분당구정자동'),'성남시 분당구');
assert.strictEqual(f('부산강서구'),'강서구');assert.strictEqual(f('서울강남구역삼동'),'강남구');
assert.strictEqual(f('광주 북구'),'북구');assert.strictEqual(f('경기 광주시 초월읍'),'광주시');
// 시만 적으면 그 시의 구를 모두 본다
assert.strictEqual(f('성남').split('|').length,3);
// 동만 적은 글: 한 곳뿐이면 그곳, 여러 곳이면 고르지 않고 후보만 준다
assert.strictEqual(f('역삼동').startsWith('?')||f('역삼동')==='강남구',true);
assert.ok(f('신흥동').startsWith('?'));assert.strictEqual(f('성남 신흥동'),'성남시 수정구');assert.strictEqual(f('경기 신흥동'),'?2');
assert.strictEqual(f('신흥1동'),f('신흥동'));assert.strictEqual(f('초월읍'),'광주시');
// 이름이 같은 구는 고르지 않는다
assert.ok(f('중구').startsWith('?'));
// 동 자료가 아직 없으면 알리고, 없는 이름은 만들지 않는다
assert.strictEqual(f('신흥동',null),'need');assert.strictEqual(f('없는이름동'),'');assert.strictEqual(f(''),'');
assert.strictEqual(f('광주'),'?6');assert.strictEqual(f('일산').split('|').length,2);
