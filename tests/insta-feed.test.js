// 피드: 보기 좋은 사진부터, 남의 피드, 좋은 소식, 사진 사이의 집 이야기
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const O=require('../app/open-feed.js'),read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=require('./_full.js')(),js=read('open-feed.js');
const W=80,H=100,paint=f=>{const d=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4,[r,g,b]=f(x,y);d[k]=r;d[k+1]=g;d[k+2]=b;d[k+3]=255}return O.look(d,W,H)};
test('밝고 선명하고 색이 고운 사진이 어둡거나 흐리거나 글자뿐인 사진보다 앞선다',()=>{
  const nice=paint((x,y)=>(x>>3)+(y>>3)&1?[225,120,60]:[50,130,170]),dark=paint((x,y)=>(x>>3)+(y>>3)&1?[14,10,8]:[4,6,9]),soft=paint((x,y)=>[120+x/4,118+y/5,120]),page=paint((x,y)=>y%9<2&&x%5<3?[40,40,40]:[246,246,244]);
  for(const [n,v] of Object.entries({dark,soft,page}))A.ok(nice>v+30,n+' '+nice+' '+v);
  A.equal(O.look([],0,0),50);
});
test('같은 사람의 글이 이어 나오지 않고, 좋은 소식과 새 글은 조금 앞선다',()=>{
  const now=1e12,p=(id,uid,x={})=>({id,uid,on:now-9e9,pics:['x'],...x}),S={a:80,b:78,c:70,d:50,e:50},sc=q=>S[q.id];
  A.deepEqual(O.rank([p('a','u'),p('b','u'),p('c','v')],sc,now).map(q=>q.id),['a','c','b']);
  A.deepEqual(O.rank([p('a','u'),p('b','u'),p('c','v')],sc,now,false).map(q=>q.id),['a','b','c'],'한 사람의 피드에서는 섞지 않는다');
  A.equal(O.rank([p('d','u'),p('e','v',{cat:'nw:car'})],sc,now)[0].id,'e');A.equal(O.rank([p('d','u'),p('e','v',{on:now})],sc,now)[0].id,'e');
});
test('아쉬운 사진은 지우지 않고 맨 끝에 둔다',()=>{
  const L=[{id:'a'},{id:'b'},{id:'c'}],sc=q=>({a:10,b:90,c:60})[q.id];
  A.deepEqual(O.line2(L,sc,false).map(q=>q.id),['b','c']);A.deepEqual(O.line2(L,sc,true).map(q=>q.id),['b','c','a']);A.equal(O.line2([L[0]],sc,false).length,1,'그것뿐이면 보인다');
});
test('좋은 소식은 정한 말만 공개 글에 실리고, 집 계약과 이사는 붙인 장소를 숨긴다',()=>{
  const c={item:'us',ps:'kakao',place:'12345',alias:'우리 동네',pics:['picaaa1']};
  A.equal(O.postOf({...c,nw:'car'},'a',1).cat,'nw:car');A.equal(O.postOf({...c,nw:'car'},'a',1).pid,'12345');
  for(const nw of ['home','move']){const p=O.postOf({...c,nw},'a',1);A.deepEqual([p.place,p.pid,p.pk],['','',''])}
  A.equal(O.newsOf({cat:'nw:home'}),'집 계약했어요');for(const bad of [{cat:'nw:<b>'},{nw:'constructor'},{cat:'food'},{}])A.equal(O.newsOf(bad),'');
  for(const k of Object.keys(O.NEWS))A.ok(('nw:'+k).length<=20,'서버 규칙의 길이 안');
});
test('사진을 밖으로 보내 평가하지 않는다',()=>{A.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(js))});
test('화면: 기록 창의 좋은 소식, 사진 사이 실거래에는 출처, 사람을 누르면 그 사람 피드',()=>{
  A.ok(html.includes('data-usnw="')&&html.includes("...(d.nw?{nw:d.nw}:{})"));
  const f=html.slice(html.indexOf('function feedSales(){'),html.indexOf('function rankHTML(size){'));A.ok(f.includes('실거래 · 국토교통부')&&f.includes(' 계약'));
  A.ok(js.includes('data-of="who"')&&js.includes("map(i=>sv.of(i))"),'map이 순서를 개수로 넘기지 않게');
});
