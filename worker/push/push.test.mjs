import test from 'node:test'
import A from 'node:assert/strict'
import {b64,un,lock,signed,okSub,publicKey} from './webpush.js'
import worker from './index.js'
const S=crypto.subtle,EC={name:'ECDH',namedCurve:'P-256'}
test('RFC 8291 부록의 보기와 한 글자도 다르지 않다',async()=>{
  const pub=un('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8'),jwk={kty:'EC',crv:'P-256',x:b64(pub.slice(1,33)),y:b64(pub.slice(33)),d:'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'}
  const pair={privateKey:await S.importKey('jwk',jwk,EC,false,['deriveBits']),publicKey:await S.importKey('raw',pub,EC,true,[])}
  const out=await lock('When I grow up, I want to be a watermelon',{p256dh:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',auth:'BTBZMqHH6r4Tts7J_aSIgg'},pair,un('DGv6ra1nlYgDCS1FRnbzlw'))
  A.equal(b64(out),'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN')
})
const make=async()=>{const k=await S.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);return {k,s:JSON.stringify(await S.exportKey('jwk',k.privateKey))}}
test('보내는 사람 표시는 공개 열쇠로 확인된다',async()=>{
  const {k,s}=await make(),v=await signed('https://fcm.googleapis.com/fcm/send/x',s,'https://a.test/'),t=v.match(/t=([^,]+), k=(.+)$/),[h,p,g]=t[1].split('.')
  A.equal(t[2],publicKey(s));A.equal(JSON.parse(atob(p)).aud,'https://fcm.googleapis.com');A.ok(await S.verify({name:'ECDSA',hash:'SHA-256'},k.publicKey,un(g),new TextEncoder().encode(h+'.'+p)))
})
const keys={p256dh:'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',auth:'BTBZMqHH6r4Tts7J_aSIgg'}
test('알려진 알림 서버로만 보낸다',()=>{for(const [e,ok] of [['https://fcm.googleapis.com/fcm/send/a',1],['http://fcm.googleapis.com/a',0],['https://fcm.googleapis.com.evil.test/a',0],['https://evil.test/a',0],['https://web.push.apple.com/a',1],['https://x@fcm.googleapis.com/a',0]])A.equal(okSub({endpoint:e,keys}),!!ok,e);A.equal(okSub({endpoint:'https://fcm.googleapis.com/a',keys:{p256dh:'aa',auth:'bb'}}),false);A.equal(okSub(null),false)})
test('대표 관리자 본인만 자기 휴대전화로 보낼 수 있다',async()=>{
  const {s}=await make(),env={ORIGIN:'https://a.test',PROJECT:'p',VAPID_KEY:s,WAIT:0},tok=u=>'h.'+btoa(JSON.stringify({user_id:u})).replace(/=/g,'')+'.signature-part-here',was=globalThis.fetch;let sent=0,rows=['boss','second'],ok=true,jobs=[]
  globalThis.fetch=async(u,o)=>{if(String(u).includes('firestore'))return new Response(JSON.stringify({fields:{uids:{arrayValue:{values:rows.map(v=>({stringValue:v}))}}}}),{status:ok?200:403});sent++;A.match(o.headers.authorization,/^vapid t=/);return new Response(null,{status:201})}
  const go=async(u,o={})=>{jobs=[];const r=await worker.fetch(new Request('https://w.test/test',{method:'POST',headers:{origin:o.origin||'https://a.test','content-type':'application/json',...(u?{authorization:'Bearer '+tok(u)}:{})},body:JSON.stringify({sub:o.sub||{endpoint:'https://fcm.googleapis.com/fcm/send/a',keys}})}),env,{waitUntil:p=>jobs.push(p)});await Promise.all(jobs);return r.status}
  try{
    A.equal(await go('boss'),202);A.equal(sent,1);A.equal(await go('second'),403);A.equal(await go('other'),403);A.equal(await go(''),401);A.equal(await go('boss',{origin:'https://b.test'}),403);A.equal(await go('boss',{sub:{endpoint:'https://evil.test/',keys}}),400);ok=false;A.equal(await go('boss'),403);A.equal(sent,1)
  }finally{globalThis.fetch=was}
  const r=await worker.fetch(new Request('https://w.test/key',{headers:{origin:'https://a.test'}}),env,{});A.equal((await r.json()).key,publicKey(s));A.ok(!JSON.stringify(await (await worker.fetch(new Request('https://w.test/key',{headers:{origin:'https://a.test'}}),env,{})).json()).includes(JSON.parse(s).d))
})
