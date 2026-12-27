const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('기록 화면의 제목과 단추는 늘 쓰는 말로 적는다',()=>{
 A.ok(html.includes("back('data-rhcancel','수정')")&&html.includes("back('data-rhcomp','새 기록')"));
 A.ok(html.includes("(d.busy||'완료')")&&html.includes('<small>사진 추가</small>'));
 for(const w of ['기록 고치기','더 고르기','오늘 어떤 일이 있었나요'])A.ok(!html.includes(w),w);
});
test('초대로 들어갈 때 쓴 번호를 함께 적는다',()=>{
 A.ok(html.includes("u.displayName||'',via:code}"));
 A.ok(fs.readFileSync(__dirname+'/../app/carry.js','utf8').includes("name||'',via:code}"));
});
