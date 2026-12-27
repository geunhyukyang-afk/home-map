import test from 'node:test'
import assert from 'node:assert/strict'
import route from './index.js'
const env={ORIGIN:'https://a.test',KAKAO_REST_KEY:'k'},ask=(path,origin='https://a.test',method='GET')=>route.fetch(new Request('https://r.test'+path,{method,headers:{origin}}),env)
const Q='?from=127.111192,37.394771&to=127.126288,37.41993'
test('다른 곳에서 온 물음과 이상한 위치는 받지 않는다',async()=>{
  assert.equal((await ask('/walk'+Q,'https://b.test')).status,403)
  assert.equal((await ask('/drive'+Q)).status,404)
  assert.equal((await ask('/walk'+Q,undefined,'POST')).status,405)
  for(const q of ['','?from=127.1,37.3','?from=1.2,3.4&to=127.1,37.3','?from=127.1,37.3&to=127.1,37.3%26x=1','?from=127.1,37.3&to=140.1,37.3'])assert.equal((await ask('/walk'+q)).status,400)
})
test('위치만 카카오에 묻고 답을 저장하지 않게 돌려준다',async t=>{
  const seen=[];t.mock.method(globalThis,'fetch',async(u,o)=>{seen.push([u,o.headers.authorization]);return Response.json({status:'OK'})})
  const r=await ask('/transit'+Q);assert.deepEqual(await r.json(),{status:'OK'})
  assert.deepEqual(seen,[['https://dapi.kakao.com/v2/routing/publictraffic?start_x=127.111192&start_y=37.394771&end_x=127.126288&end_y=37.41993','KakaoAK k']])
  assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('access-control-allow-origin'),'https://a.test')
})
test('카카오가 거절하면 까닭만 구분한다',async t=>{
  let n=429;t.mock.method(globalThis,'fetch',async()=>{if(!n)throw Error('x');return new Response('{"msg":"secret"}',{status:n})})
  const r=await ask('/walk'+Q);assert.equal(r.status,429);assert.equal(await r.text(),'');n=403;assert.equal((await ask('/walk'+Q)).status,502);n=0;assert.equal((await ask('/walk'+Q)).status,502)
})
test('한 곳에서 1분에 너무 많이 물으면 막는다',async t=>{
  let n=0;t.mock.method(globalThis,'fetch',async()=>{n++;return Response.json({status:'OK'})})
  const one=ip=>route.fetch(new Request('https://r.test/walk'+Q,{headers:{origin:'https://a.test','cf-connecting-ip':ip}}),env)
  for(let i=0;i<40;i++)assert.equal((await one('1.1.1.1')).status,200)
  assert.equal((await one('1.1.1.1')).status,429);assert.equal((await one('2.2.2.2')).status,200);assert.equal(n,41)
})
