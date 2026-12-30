import test from 'node:test'
import assert from 'node:assert/strict'
import photos from './index.js'
const env={ORIGIN:'https://a.test',KAKAO_REST_KEY:'k'},ask=(path,origin='https://a.test',method='GET')=>photos.fetch(new Request('https://r.test'+path,{method,headers:{origin}}),env)
test('다른 곳에서 온 물음과 이상한 말은 받지 않는다',async()=>{
  assert.equal((await ask('/blog?q=가게','https://b.test')).status,403);assert.equal((await ask('/web?q=가게')).status,404);assert.equal((await ask('/constructor?q=가게')).status,404)
  assert.equal((await ask('/blog?q=가게',undefined,'POST')).status,405);for(const q of ['','가','https://a.b','!!!','가'.repeat(81)])assert.equal((await ask('/blog?q='+encodeURIComponent(q))).status,400)
})
test('필요한 것만 돌려주고 저장하지 않게 한다',async t=>{
  let seen;t.mock.method(globalThis,'fetch',async(u,o)=>{seen=[u,o.headers.authorization];return Response.json({documents:[{title:'t',contents:'c',url:'u',blogname:'b',thumbnail:'i',datetime:'d'}]})})
  const r=await ask('/blog?q='+encodeURIComponent('성수 가게&size=50'));assert.deepEqual(await r.json(),[{title:'t',text:'c',url:'u',by:'b',img:'i'}])
  assert.deepEqual(seen,['https://dapi.kakao.com/v2/search/blog?size=15&query='+encodeURIComponent('성수 가게&size=50'),'KakaoAK k']);assert.equal(r.headers.get('cache-control'),'no-store')
})
test('카카오가 거절하면 까닭만 구분한다',async t=>{
  let n=429;t.mock.method(globalThis,'fetch',async()=>new Response('secret',{status:n}));const r=await ask('/blog?q=가게');assert.equal(r.status,503);assert.equal(await r.text(),'');n=401;assert.equal((await ask('/blog?q=가게')).status,502)
})
test('한 곳에서 너무 많이 물으면 카카오에 묻지 않고 429로 막는다',async t=>{
  let asked=0,key;t.mock.method(globalThis,'fetch',async()=>{asked++;return Response.json({documents:[]})})
  const go=ok=>photos.fetch(new Request('https://r.test/blog?q=가게',{headers:{origin:'https://a.test','cf-connecting-ip':'1.2.3.4'}}),{...env,LIMIT:{limit:async o=>{key=o.key;return {success:ok}}}})
  assert.equal((await go(false)).status,429);assert.equal(asked,0);assert.equal(key,'1.2.3.4');assert.equal((await go(true)).status,200)
})
test('Cloudflare가 막지 않아도 한 곳에서 1분에 60번까지만 받고, 다른 곳은 그대로 받는다',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.now()+120000});t.mock.method(globalThis,'fetch',async()=>Response.json({documents:[]}))
  const go=ip=>photos.fetch(new Request('https://r.test/blog?q=가게',{headers:{origin:'https://a.test','cf-connecting-ip':ip}}),env)
  for(let i=0;i<60;i++)assert.equal((await go('5.5.5.5')).status,200);assert.equal((await go('5.5.5.5')).status,429);assert.equal((await go('6.6.6.6')).status,200)
  t.mock.timers.tick(60000);assert.equal((await go('5.5.5.5')).status,200)
})

import {score} from './rate.js'
const D=(k,t,c)=>Array.from({length:k},(_,i)=>({title:t,contents:c,url:t+c+i}))
test('가게 이름과 동네가 맞는 글만 세고 협찬 글은 뺀다',()=>{
  const r=score([...D(12,'성수 온도 후기','성수동 정말 맛있어요'),...D(3,'성수 온도','체험단으로 제공받아 맛있'),...D(4,'성수 다른집','맛있어요'),...D(5,'온도 이야기','날씨')],'온도',['성수'])
  assert.deepEqual([r.n,r.ad,r.good,r.bad,r.rate],[15,3,12,0,4.5])
})
test('글이 적거나 반응이 없으면 점수를 내지 않는다',()=>{
  assert.equal(score(D(9,'성수 온도','성수 맛있어요'),'온도',['성수']).rate,null);assert.equal(score(D(20,'성수 온도','성수 다녀옴'),'온도',['성수']).rate,null);assert.equal(score(D(20,'온','성수'),'온',['성수']).n,0)
})
test('아쉽다는 글이 많으면 점수가 내려간다',()=>{
  const r=score([...D(10,'성수 온도','성수 맛있어요'),...D(10,'성수 온도','성수 별로 실망')],'온도',['성수']);assert.equal(r.rate,3);assert.equal(score(D(15,'성수 온도','성수 최악이에요'),'온도',['성수']).rate<2,true)
})
test('많이 나온 말은 글 수로만 센다',()=>{
  const r=score([...D(4,'성수 온도','성수 맛있고 정말 맛있고 푸짐해요'),...D(2,'성수 온도','성수 불친절하고 별로'),...D(3,'성수 온도','협찬 받아 맛있')],'온도',['성수'])
  assert.deepEqual(r.say,{taste:4,much:4,sorry:2});for(const v of Object.values(r.say))assert.equal(typeof v,'number')
})
test('점수 길은 글을 돌려주지 않는다',async t=>{
  let u;t.mock.method(globalThis,'fetch',async x=>{u=x;return Response.json({documents:D(12,'성수 온도','성수 맛있어요')})})
  const r=await(await ask('/rate?q='+encodeURIComponent('성수 온도')+'&n='+encodeURIComponent('온도')+'&a='+encodeURIComponent('성수,성동구'))).json();assert.match(u,/blog\?size=50&/);assert.deepEqual(Object.keys(r).sort(),['ad','bad','full','go','good','last','n','only','rate','say','sit'])
})
test('앉아서 먹은 글과 배달·포장 글을 따로 센다',()=>{
  const r=score([...D(3,'성수 온도','성수 웨이팅 하고 테이블에 앉음'),...D(2,'성수 온도','성수 배달 시켜 먹음'),...D(1,'성수 온도','성수 포장 전문이라 가져옴'),...D(1,'성수 온도','성수 먹고 갈 수 있는 곳'),{title:'성수 온도',contents:'성수',url:'x',datetime:'2026-11-03T10:00:00.000+09:00'}],'온도',['성수'])
  assert.deepEqual([r.sit,r.go,r.only,r.last],[3,2,1,'2026-11'])
})
const many=L=>'/rates?'+L.map(([q,n,a])=>'q='+encodeURIComponent(q)+'&n='+encodeURIComponent(n)+'&a='+encodeURIComponent(a)).join('&'),SH=(n,k)=>[k+' 온도'+n,'온도'+n,k]
test('여러 가게를 한 번에 물으면 하나씩 물은 것과 같은 수를 차례대로 준다',async t=>{
  t.mock.method(globalThis,'fetch',async u=>{const q=decodeURIComponent(String(u).split('query=')[1]);if(q.includes('온도2'))return new Response(null,{status:500});return Response.json({documents:Array.from({length:q.includes('온도1')?12:3},(_,i)=>({title:q+' 후기',contents:'맛있어요',url:q+i}))})})
  const R=await(await ask(many([SH(1,'성수'),SH(2,'성수'),SH(3,'성수')]))).json(),one=await(await ask('/rate?q='+encodeURIComponent('성수 온도1')+'&n='+encodeURIComponent('온도1')+'&a='+encodeURIComponent('성수'))).json()
  assert.equal(R.length,3);assert.deepEqual(R[0],one);assert.equal(R[0].n,12);assert.equal(R[1],null);assert.equal(R[2].n,3)
})
test('한 번에 다섯 곳까지, 한 곳에서 1분에 이백마흔 곳까지만 받는다',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.now()+360000});let asked=0;t.mock.method(globalThis,'fetch',async()=>{asked++;return Response.json({documents:[]})})
  const L=n=>Array.from({length:n},(_,i)=>SH(i,'성수')),go=p=>photos.fetch(new Request('https://r.test'+p,{headers:{origin:'https://a.test','cf-connecting-ip':'7.7.7.7'}}),env)
  assert.equal((await go(many(L(6)))).status,400);assert.equal((await go('/rates')).status,400);assert.equal((await go('/rates?q=가게가게&q=가게가게&n=a&a=b')).status,400);assert.equal((await go(many([['<b>가게','가게','성수']]))).status,400);assert.equal(asked,0)
  for(let i=0;i<48;i++)assert.equal((await go(many(L(5)))).status,200);assert.equal((await go(many(L(5)))).status,429);assert.equal(asked,240);assert.equal((await go('/blog?q=가게')).status,200)
})
test('사진을 많이 물어 한도에 걸려도 순위는 따로 받는다',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.now()+480000});t.mock.method(globalThis,'fetch',async()=>Response.json({documents:[]}));const keys=[]
  const go=p=>photos.fetch(new Request('https://r.test'+p,{headers:{origin:'https://a.test','cf-connecting-ip':'6.6.6.6'}}),{...env,LIMIT:{limit:async o=>{keys.push(o.key);return {success:true}}}})
  for(let i=0;i<60;i++)assert.equal((await go('/blog?q=가게')).status,200);assert.equal((await go('/blog?q=가게')).status,429)
  assert.equal((await go(many([SH(1,'성수')]))).status,200);assert.notEqual(keys.at(-1),keys[0])
})
test('하루 횟수가 끝나면 여러 가게를 물어도 503으로 알린다',async t=>{t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:429}));assert.equal((await ask(many([SH(1,'성수')]))).status,503)})
