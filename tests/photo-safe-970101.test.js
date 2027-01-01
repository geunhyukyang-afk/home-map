// 블로그 사진을 쓰지 않기: 어느 화면에도, 중계 서버의 답에도 없다. 빈 자리는 회원 사진과 음식 그림이 채운다(2027-01-01)
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const R=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),S=require('../app/shop-photos.js'),css=R('app/big.css'),core=R('app/priv/core.js');
const D=(n,url)=>({title:n+' 다녀온 솔직 후기',text:'성수동 '+n,url,by:'블로그'});
const P={name:'하늘국수',addr:'서울 성동구 성수동1가 685'};

test('블로그 사진은 화면에도 중계 서버의 답에도 없다',()=>{
  for(const f of ['app/shop-photos.js','app/priv/core.js','worker/photos/index.js','worker/photos-google/Code.gs'])A.doesNotMatch(R(f).replace(/^\s*\/\/.*$/gm,''),/x\.thumbnail|"spPic"|photosHTML|ev\??\.pics|esc\(p\.img\)/,f);
  A.ok(!('pick' in S)&&!('find' in S));
});
test('사진이 없는 가게는 음식 그림을 두고, 회원 사진은 모두에게 공개한 글에서만 읽는다',()=>{
  const cut=(a,b)=>core.slice(core.indexOf(a),core.indexOf(b,core.indexOf(a)));
  for(const [a,b] of [['const fkCard=','\n'],['const fkBigRow=','\n'],['const fkRow=','\n']])A.ok(cut(a,b).includes('fkArt('),a);
  for(const [a,b] of [['function dPics(','\n}'],['function rkRow(','\n}'],['const akPic=','\n']])A.ok(cut(a,b).includes('DART('),a);
  A.match(cut('const fkMb=','\n'),/openV\(\)\?.*\.mark\(x\.id\)/);A.match(R('app/open-feed.js'),/T\.rows\.find\(p=>p\.pics\?\.length\)/);
});
test('맨 위 큰 사진은 우리 사진과 관광공사 사진만 쓴다',()=>{
  A.ok(core.includes("o.big?o.ph?' big':' top':''"));
  A.ok(core.includes("ph:x.pic?DateMedia.photo(x.pic):''"));
});
test('사진도 점수도 기기나 서버에 저장하지 않는다',()=>{
  for(const f of ['app/shop-photos.js','app/shop-rate.js','worker/photos/index.js'])A.doesNotMatch(R(f).replace(/^\s*\/\/.*$/gm,''),/localStorage|sessionStorage|indexedDB|caches\.|\.put\(|store\.set|\.doc\(/,f);
  A.ok(R('app/sw.js').includes('!r.url.startsWith(scope)'));
});
test('내려 달라고 한 글과 블로그는 글 제목에서도 빠진다',()=>{
  const L=[D('하늘국수','https://blog.naver.com/kim/1'),D('하늘국수','https://m.blog.naver.com/lee/22')];
  L[1].title+=' 둘';A.equal(S.titles(L,P,3).length,2);
  S.HIDE.push('https://blog.naver.com/lee');
  try{A.deepEqual(S.titles(L,P,3).map(x=>x.url),['https://blog.naver.com/kim/1']);A.ok(!S.hidden('https://blog.naver.com/leesun/1'))}finally{S.HIDE.length=0}
});
