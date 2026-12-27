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
  let n=429;t.mock.method(globalThis,'fetch',async()=>new Response('secret',{status:n}));const r=await ask('/blog?q=가게');assert.equal(r.status,429);assert.equal(await r.text(),'');n=401;assert.equal((await ask('/blog?q=가게')).status,502)
})
