const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const at=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),js=at('core.js');
test('걷기와 대중교통 시간이 거치는 서버를 개인정보 안내 두 곳에 똑같이 적는다',()=>{
 const L=/걷는 시간과 대중교통 시간은 Cloudflare, Inc\.\(미국\)의 서버에 둔[^<`]*?같은 회사의 서버를 거칩니다\./g,a=at('privacy.html').match(L),b=js.match(L);
 A.equal(a.length,1);A.deepEqual(a,b)});
test('동의 화면의 바뀐 점은 지난번에 동의한 뒤에 바뀐 것만 보인다',()=>{
 const O=JSON.parse(js.match(/AGOLD=(\[[^\]]+\])/)[1].replace(/'/g,'"')),e=js.match(/'<b>바뀐 점<\/b>[\s\S]*?찜 목록은 운영자가 볼 수 없어요\.'\)/)[0],say=v=>new Function('prior','AGOLD','return '+e)({ver:v},O);
 A.deepEqual([...O,'옛것'].map(v=>say(v).split('<br>').length),[1,2,3,4,5,6])});
