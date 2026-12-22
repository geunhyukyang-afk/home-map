// 실제 서버 코드를 가짜 구글·카카오 응답으로 실행합니다. 서명은 진짜 RSA 키로 확인합니다.
import {test,before,beforeEach,mock} from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync,createSign,createVerify} from 'node:crypto'
import worker from './index.js'

const APP='https://geunhyukyang-afk.github.io/home-map/app/',ORIGIN=new URL(APP).origin,PROJECT='geunhyuk-4271a'
const make=()=>generateKeyPairSync('rsa',{modulusLength:2048})
const google=make(),server=make(),stranger=make()
const env={PROJECT,APP_CALLBACK:APP,KAKAO_REST_KEY:'rest-key',KAKAO_CLIENT_SECRET:'shh',SA_EMAIL:'sa@test',
  SA_KEY:server.privateKey.export({type:'pkcs8',format:'pem'})}
const part=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
const now=()=>Math.floor(Date.now()/1000)
function idToken(uid,claims={},key=google.privateKey){
  const body=part({alg:'RS256',kid:'g1'})+'.'+part({aud:PROJECT,iss:'https://securetoken.google.com/'+PROJECT,sub:uid,
    iat:now()-5,exp:now()+3000,auth_time:now()-5,firebase:{sign_in_provider:'google.com'},...claims})
  return body+'.'+createSign('RSA-SHA256').update(body).sign(key,'base64url')
}
const docs=new Map()
let sent,conflicts,rolledBack,validSince,kakaoUser
const accounts=uid=>uid.startsWith('google-')?[{localId:uid,validSince:String(validSince),providerUserInfo:[{providerId:'google.com'}]}]:undefined
async function fake(url,init={}){
  const u=new URL(url),name=u.pathname.split('/documents')[1]
  const body=init.body instanceof URLSearchParams?init.body:init.body?JSON.parse(init.body):null
  sent.push({url,body})
  if(u.host==='oauth2.googleapis.com')return Response.json({access_token:'google-access'})
  if(u.pathname.includes('/jwk/'))return Response.json({keys:[{...google.publicKey.export({format:'jwk'}),kid:'g1',alg:'RS256'}]})
  if(u.host==='kauth.kakao.com')return Response.json({access_token:'kakao-access'})
  if(u.host==='kapi.kakao.com')return Response.json({id:kakaoUser})
  assert.equal(init.headers.authorization,'Bearer google-access')
  if(u.host==='identitytoolkit.googleapis.com')return Response.json({users:accounts(body.localId[0])})
  assert.equal(u.host,'firestore.googleapis.com')
  if(name===':beginTransaction')return Response.json({transaction:'a+/='})
  if(name===':rollback'){rolledBack++;return Response.json({})}
  if(name===':commit'){
    if(conflicts-->0)return Response.json({},{status:409})
    for(const w of body.writes){
      const path=(w.delete||w.update.name).split('/documents/')[1]
      if(w.delete)docs.delete(path)
      else docs.set(path,w.updateMask?{...docs.get(path),...w.update.fields}:w.update.fields)
    }
    return Response.json({})
  }
  if(u.search)assert.equal(u.searchParams.get('transaction'),'a+/=')
  const fields=docs.get(name.slice(1))
  return fields?Response.json({fields}):Response.json({},{status:404})
}
before(()=>mock.method(globalThis,'fetch',fake))
beforeEach(()=>{docs.clear();sent=[];conflicts=0;rolledBack=0;validSince=0;kakaoUser=777})

async function call(body,{token,origin=ORIGIN,path='/unified',method='POST'}={}){
  const r=await worker.fetch(new Request('https://couple-signin.x.workers.dev'+path,{method,
    headers:{origin,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
    ...(method==='POST'?{body:JSON.stringify(body)}:{})}),env)
  const raw=await r.text()
  return {status:r.status,body:raw?JSON.parse(raw):null,headers:r.headers}
}
const code={provider:'kakao',code:'abc',state:'a'.repeat(64)}
const link=uid=>call({action:'link',...code},{token:idToken(uid)})

test('구글 계정에 연결한 카카오로 같은 계정에 로그인',async()=>{
  assert.deepEqual((await link('google-1')).body,{ok:true})
  assert.deepEqual((await call({action:'status'},{token:idToken('google-1')})).body,{kakao:true,naver:false})
  const form=sent.find(x=>x.url.includes('kauth')).body
  assert.equal(form.get('redirect_uri'),APP)
  assert.equal(form.get('client_secret'),'shh')
  const {token}=(await call({action:'login',...code})).body
  const [h,p,s]=token.split('.')
  assert.ok(createVerify('RSA-SHA256').update(h+'.'+p).verify(server.publicKey,s,'base64url'))
  const claims=JSON.parse(Buffer.from(p,'base64url'))
  assert.equal(claims.uid,'google-1');assert.equal(claims.iss,'sa@test');assert.equal(claims.sub,'sa@test')
})
test('연결하지 않은 카카오는 새 계정을 만들지 않음',async()=>{
  assert.deepEqual((await call({action:'login',...code})).body,{reason:'unlinked'})
  assert.equal(rolledBack,1)
})
test('다른 사람이 연결한 카카오는 가져올 수 없음',async()=>{
  await link('google-1')
  assert.equal((await link('google-2')).body.reason,'conflict')
})
test('위조, 만료, 다른 프로젝트, 로그아웃된 표는 거절',async()=>{
  for(const token of [idToken('google-1',{},stranger.privateKey),idToken('google-1',{exp:now()-1}),
    idToken('google-1',{aud:'other'}),idToken('google-1',{iss:'https://evil'}),'a.b.c','x'])
    assert.equal((await call({action:'status'},{token})).status,400)
  validSince=now()
  assert.equal((await call({action:'status'},{token:idToken('google-1')})).status,400)
})
test('연결은 방금 구글로 확인한 사람만 가능',async()=>{
  for(const claims of [{auth_time:now()-600},{firebase:{sign_in_provider:'custom'}}])
    assert.equal((await call({action:'link',...code},{token:idToken('google-1',claims)})).body.reason,'reauth')
  assert.ok(!sent.some(x=>x.url.includes('kakao')))
})
test('연결을 해제하면 카카오로 로그인할 수 없음',async()=>{
  await link('google-1')
  assert.deepEqual((await call({action:'unlink',provider:'kakao'},{token:idToken('google-1')})).body,{ok:true})
  assert.equal(docs.size,0)
  assert.equal((await call({action:'login',...code})).body.reason,'unlinked')
})
test('동시에 바뀌면 다시 시도하고 계속 막히면 실패',async()=>{
  conflicts=1
  assert.deepEqual((await link('google-1')).body,{ok:true})
  docs.clear();conflicts=5
  assert.equal((await link('google-1')).status,400)
})
test('다른 사이트, 다른 주소, 로그인 없는 요청은 거절',async()=>{
  assert.equal((await call({action:'login',...code},{origin:'https://example.com'})).status,403)
  assert.equal((await call({},{path:'/'})).status,404)
  assert.equal((await call({action:'status'})).body.reason,'reauth')
  assert.equal((await call({action:'login',...code,provider:'naver'})).body.reason,'provider')
  const pre=await call(null,{method:'OPTIONS'})
  assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-origin'),ORIGIN)
})
