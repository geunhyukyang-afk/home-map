// 실제 함수(unified)를 가짜 카카오·파이어베이스로 실행해 연결과 로그인 흐름을 확인합니다.
import {test,before,beforeEach,mock} from 'node:test'
import assert from 'node:assert/strict'

const APP='https://geunhyukyang-afk.github.io/home-map/app/',ORIGIN=new URL(APP).origin
const STATE='a'.repeat(64)
Object.assign(process.env,{APP_CALLBACK:APP,KAKAO_REST_KEY:'rest-key',KAKAO_CLIENT_SECRET:'shh'})
delete process.env.NAVER_CLIENT_ID

const docs=new Map()
let tokenProvider,authAge,kakaoUser,sent
const ref=path=>({path,get:async()=>({data:()=>docs.get(path)})})
const db={
  collection:c=>({doc:d=>ref(c+'/'+d)}),
  runTransaction:f=>f({
    get:r=>r.get(),
    set:(r,v,o)=>docs.set(r.path,o?.merge?{...docs.get(r.path),...v}:v),
    delete:r=>docs.delete(r.path)
  })
}
const auth={
  verifyIdToken:async t=>({uid:t,auth_time:Math.floor(Date.now()/1000)-authAge,firebase:{sign_in_provider:tokenProvider}}),
  getUser:async uid=>{
    if(!uid.startsWith('google-'))throw Object.assign(Error(),{code:'auth/user-not-found'})
    return {disabled:false,providerData:[{providerId:'google.com'}]}
  },
  createCustomToken:async uid=>'custom:'+uid
}
let unified
before(async()=>{
  mock.module('firebase-admin/app',{namedExports:{initializeApp(){}}})
  mock.module('firebase-admin/auth',{namedExports:{getAuth:()=>auth}})
  mock.module('firebase-admin/firestore',{namedExports:{getFirestore:()=>db}})
  ;({unified}=await import('./index.js'))
  mock.method(globalThis,'fetch',async(url,init)=>{
    sent.push({url,init})
    return Response.json(url.includes('/oauth/token')?{access_token:'kakao-token'}:{id:kakaoUser})
  })
})
beforeEach(()=>{docs.clear();tokenProvider='google.com';authAge=10;kakaoUser=777;sent=[]})

async function call(body,{user,origin=ORIGIN,method='POST'}={}){
  const headers={origin,'content-type':'application/json',...(user?{authorization:'Bearer '+user}:{})}
  const get=k=>headers[k.toLowerCase()]
  let status=200
  return new Promise(resolve=>{
    const done=value=>resolve({status,body:value})
    const res={
      set(){return res},setHeader(){},getHeader(){},on(){return res},status(s){status=s;return res},
      json:done,end:()=>done(),send:done,sendStatus(s){status=s;done()}
    }
    unified({method,headers,body,get,header:get,is:()=>true,on(){}},res)
  })
}
const code={provider:'kakao',code:'abc',state:STATE}

test('구글 계정에 연결한 카카오로 같은 계정에 로그인',async()=>{
  assert.deepEqual((await call({action:'link',...code},{user:'google-1'})).body,{ok:true})
  assert.deepEqual((await call({action:'status'},{user:'google-1'})).body,{kakao:true,naver:false})
  assert.deepEqual((await call({action:'login',...code})).body,{token:'custom:google-1'})
  const form=sent[0].init.body
  assert.equal(form.get('redirect_uri'),APP)
  assert.equal(form.get('client_id'),'rest-key')
  assert.equal(form.get('client_secret'),'shh')
})
test('연결하지 않은 카카오는 새 계정을 만들지 않음',async()=>{
  assert.deepEqual(await call({action:'login',...code}),{status:400,body:{reason:'unlinked'}})
})
test('다른 사람이 연결한 카카오는 가져올 수 없음',async()=>{
  await call({action:'link',...code},{user:'google-1'})
  assert.equal((await call({action:'link',...code},{user:'google-2'})).body.reason,'conflict')
})
test('연결은 방금 구글로 확인한 사람만 가능',async()=>{
  authAge=600
  assert.equal((await call({action:'link',...code},{user:'google-1'})).body.reason,'reauth')
  authAge=10;tokenProvider='custom'
  assert.equal((await call({action:'link',...code},{user:'google-1'})).body.reason,'reauth')
  assert.equal(sent.length,0)
})
test('연결을 해제하면 카카오로 로그인할 수 없음',async()=>{
  await call({action:'link',...code},{user:'google-1'})
  await call({action:'unlink',provider:'kakao'},{user:'google-1'})
  assert.equal((await call({action:'login',...code})).body.reason,'unlinked')
  assert.equal(docs.size,0)
})
test('다른 사이트의 요청은 거절',async()=>{
  assert.equal((await call({action:'login',...code},{origin:'https://example.com'})).status,403)
})
test('네이버를 설정하지 않았으면 네이버 비밀값 없이 배포되고 요청은 거절',async()=>{
  assert.deepEqual(unified.__endpoint.secretEnvironmentVariables,[{key:'KAKAO_CLIENT_SECRET'}])
  assert.equal((await call({action:'login',...code,provider:'naver'})).body.reason,'configuration')
})
