const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8');
const oddRent=new Function(src.match(/const rentSum=[\s\S]*?\nfunction oddRent[\s\S]*?\n}/)[0]+';return oddRent')();
const R=(dep,mon,renew=0)=>['2026.11.01',5,dep,mon,renew];
test('같은 면적 계약보다 절반 넘게 싼 월세만 고른다',()=>{
 const rows=[R(2000,120),R(2000,130),R(1000,30)];
 assert.strictEqual(oddRent(rows,rows[2]),rows[1]);
 assert.strictEqual(oddRent(rows,rows[0]),0);
});
test('보증금이 커서 월세가 싼 계약은 고르지 않는다',()=>{
 const rows=[R(2000,120),R(2000,130),R(20000,30)];
 assert.strictEqual(oddRent(rows,rows[2]),0);
});
test('같은 계약을 묶은 줄은 건수만큼 센다',()=>{
 const many=[...R(1000,30),3],rows=[R(2000,120),R(2000,130),many];
 assert.strictEqual(oddRent(rows,many),0);
 const usual=[...R(2000,120),2];
 assert.strictEqual(oddRent([usual,R(1000,30)],R(1000,30)),usual);
});
test('새 계약이 셋보다 적으면 견주지 않고, 갱신 계약은 세지 않는다',()=>{
 assert.strictEqual(oddRent([R(2000,120),R(1000,30)],R(1000,30)),0);
 assert.strictEqual(oddRent([R(2000,120),R(2000,120,1),R(1000,30)],R(1000,30)),0);
});
