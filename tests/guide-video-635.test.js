const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),S=require('../app/share-in.js');
test('할 일에 붙인 영상은 재생되는 주소이고 올린 곳, 길이, 날짜가 있다',()=>{
  const t=fs.readFileSync('app/rent-guide.js','utf8')+fs.readFileSync('app/deal.js','utf8');
  const L=[...t.matchAll(/\[('https:\/\/www\.youtube\.com\/[^\]]*)\]/g)].map(m=>eval('['+m[1]+']'));
  A.equal(L.length,5);for(const v of L){A.equal(v.length,5);A.ok(S.playerUrl(S.readLink(v[0])),v[0]);A.match(v[2],/국토교통부|주택도시보증공사|한국주택금융공사/);A.match(v[4],/^20\d\d\.\d{1,2}\.\d{1,2}$/)}
});
