// 블로그 사진을 안전하게 쓰기: 받은 크기보다 키우지 않기, 누르면 원래 글, 저장하지 않기, 내려 달라는 길(2027-01-01)
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const R=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),S=require('../app/shop-photos.js'),css=R('app/big.css'),core=R('app/priv/core.js');
const D=(n,url)=>({title:n+' 다녀왔어요',text:'성수동 '+n,url,by:'블로그',img:'https://search1.kakaocdn.net/argon/130x130_85_c/x'+url.length});
const P={name:'하늘국수',addr:'서울 성동구 성수동1가 685'};

test('블로그 사진은 받은 크기 130보다 크게 그리지 않는다',()=>{
  A.match(S.CSS,/\.spPic img\{display:block;width:130px;height:130px/);
  A.ok(css.includes('.fkX{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,130px))'));
  A.ok(css.includes('width:min(41%,130px)'));A.ok(css.includes('.rkEPh a{max-width:130px}'));
  A.doesNotMatch(css,/\.spPic img\{[^}]*(width:100%;height:180px)/);
});
test('맨 위 큰 사진은 우리 사진과 관광공사 사진만 쓴다',()=>{
  A.ok(core.includes("o.big?o.ph?' big':' top':''"));
  A.ok(core.includes("ph:x.pic?DateMedia.photo(x.pic):''"));
});
test('가게 화면의 블로그 사진은 원래 글로 가는 링크다',()=>{
  const h=S.photosHTML([{img:'https://search1.kakaocdn.net/a',url:'https://blog.naver.com/a/1',title:'글'}]);
  A.match(h,/^<a class="spPic" href="https:\/\/blog\.naver\.com\/a\/1" target="_blank" rel="noopener noreferrer"/);
});
test('사진도 점수도 기기나 서버에 저장하지 않는다',()=>{
  for(const f of ['app/shop-photos.js','app/shop-rate.js','worker/photos/index.js'])A.doesNotMatch(R(f).replace(/^\s*\/\/.*$/gm,''),/localStorage|sessionStorage|indexedDB|caches\.|\.put\(|store\.set|\.doc\(/,f);
  A.ok(R('app/sw.js').includes('!r.url.startsWith(scope)'));
});
test('내려 달라고 한 글과 블로그는 사진에서도 글 제목에서도 빠진다',()=>{
  const L=[D('하늘국수','https://blog.naver.com/kim/1'),D('하늘국수','https://m.blog.naver.com/lee/22')];
  A.equal(S.pick(L,P).length,2);
  S.HIDE.push('https://blog.naver.com/lee');
  try{A.deepEqual(S.pick(L,P).map(x=>x.url),['https://blog.naver.com/kim/1']);A.ok(!S.titles(L,P,3).some(x=>/lee/.test(x.url)));A.ok(!S.hidden('https://blog.naver.com/leesun/1'))}finally{S.HIDE.length=0}
});
test('사진 아래에 내려 달라는 메일 길이 있고, 관광공사 사진만 있으면 없다',()=>{
  const h=S.byHTML([{url:'https://blog.naver.com/kim/1',by:'김'}],'하늘국수'),m=decodeURIComponent(h.match(/href="(mailto:[^"]+)"/)[1].replace(/&#38;/g,'&'));
  A.ok(m.includes('가게: 하늘국수')&&m.includes('https://blog.naver.com/kim/1'));
  A.ok(!S.byHTML([S.KTO],'하늘국수').includes('mailto:'));
});
