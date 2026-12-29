// firebase-admin 없이 REST로 쓰는 최소한의 인증·Firestore. functions/links.js가 쓰는 부분만 있습니다.
const text=new TextEncoder()
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
const RSA={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'}
const TOOLKIT='https://identitytoolkit.googleapis.com/'
const CERTS='https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
const failure=code=>Object.assign(new Error(code),{code})
const seconds=()=>Math.floor(Date.now()/1000)

export function google(env){
  const project=env.PROJECT
  let access
  const send=(url,init={})=>fetch(url,{...init,signal:AbortSignal.timeout(8000)})
  async function sign(claims){
    const pem=env.SA_KEY.replace(/\\n/g,'\n').replace(/-----[^-]+-----/g,'').replace(/\s+/g,'')
    const key=await crypto.subtle.importKey('pkcs8',unb64(pem),RSA,false,['sign'])
    const body=[{alg:'RS256',typ:'JWT'},claims].map(x=>b64(text.encode(JSON.stringify(x)))).join('.')
    return body+'.'+b64(await crypto.subtle.sign(RSA.name,key,text.encode(body)))
  }
  function bearer(){
    return access??=(async()=>{
      const iat=seconds()
      const assertion=await sign({iss:env.SA_EMAIL,aud:'https://oauth2.googleapis.com/token',iat,exp:iat+3600,
        scope:'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit'})
      const r=await send('https://oauth2.googleapis.com/token',{method:'POST',
        body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})})
      if(!r.ok)throw failure('google/token-'+r.status)
      return (await r.json()).access_token
    })()
  }
  async function api(url,body,method=body?'POST':'GET'){
    return send(url,{method,headers:{authorization:'Bearer '+await bearer(),'content-type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{})})
  }

  async function lookup(uid){
    const r=await api(TOOLKIT+'v1/projects/'+project+'/accounts:lookup',{localId:[uid]})
    if(!r.ok)throw failure('google/lookup-'+r.status)
    const user=(await r.json()).users?.[0]
    if(!user)throw failure('auth/user-not-found')
    return user
  }
  const auth={
    async getUser(uid){
      const user=await lookup(uid)
      return {disabled:!!user.disabled,providerData:user.providerUserInfo||[]}
    },
    // 서명, 발급처, 대상, 시간과 로그아웃(폐기) 여부까지 확인
    async verifyIdToken(token){
      const parts=token.split('.')
      if(parts.length!==3)throw failure('auth/argument-error')
      let head,claims,signature
      try{
        [head,claims]=parts.slice(0,2).map(x=>JSON.parse(new TextDecoder().decode(unb64(x))))
        signature=unb64(parts[2])
      }catch{throw failure('auth/argument-error')}
      const certs=await send(CERTS)
      if(!certs.ok)throw failure('google/certs-'+certs.status)
      const jwk=(await certs.json()).keys.find(k=>k.kid===head.kid)
      if(head.alg!=='RS256'||!jwk)throw failure('auth/argument-error')
      const key=await crypto.subtle.importKey('jwk',jwk,RSA,false,['verify'])
      const now=seconds()
      if(!await crypto.subtle.verify(RSA.name,key,signature,text.encode(parts[0]+'.'+parts[1]))||
        claims.aud!==project||claims.iss!=='https://securetoken.google.com/'+project||
        typeof claims.sub!=='string'||!claims.sub||claims.sub.length>128||
        !(claims.exp>now)||!(claims.iat<=now+60)||!(claims.auth_time<=now+60))throw failure('auth/argument-error')
      const user=await lookup(claims.sub)
      if(user.disabled)throw failure('auth/user-disabled')
      if(claims.auth_time<Number(user.validSince||0))throw failure('auth/id-token-revoked')
      return {...claims,uid:claims.sub}
    },
    createCustomToken(uid){
      const iat=seconds()
      return sign({iss:env.SA_EMAIL,sub:env.SA_EMAIL,iat,exp:iat+3600,uid,
        aud:TOOLKIT+'google.identity.identitytoolkit.v1.IdentityToolkit'})
    }
  }

  // 저장하는 값은 모두 문자열
  const root='projects/'+project+'/databases/(default)/documents'
  const store='https://firestore.googleapis.com/v1/'+root
  async function read(path,transaction){
    const r=await api(store+'/'+path+(transaction?'?transaction='+encodeURIComponent(transaction):''))
    if(r.status===404)return {data:()=>undefined}
    if(!r.ok)throw failure('firestore/'+r.status)
    const fields=(await r.json()).fields||{}
    return {data:()=>Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.stringValue]))}
  }
  const db={
    collection:c=>({doc:d=>({path:c+'/'+d,get:()=>read(c+'/'+d)})}),
    async runTransaction(work){
      for(let attempt=1;;attempt++){
        const begun=await api(store+':beginTransaction',{})
        if(!begun.ok)throw failure('firestore/'+begun.status)
        const {transaction}=await begun.json(),writes=[]
        let result
        try{
          result=await work({
            get:ref=>read(ref.path,transaction),
            set:(ref,value,options)=>writes.push({
              update:{name:root+'/'+ref.path,fields:Object.fromEntries(Object.entries(value).map(([k,v])=>[k,{stringValue:v}]))},
              ...(options?.merge?{updateMask:{fieldPaths:Object.keys(value)}}:{})
            }),
            delete:ref=>writes.push({delete:root+'/'+ref.path})
          })
        }catch(e){
          await api(store+':rollback',{transaction}).catch(()=>{})
          throw e
        }
        const done=await api(store+':commit',{transaction,writes})
        if(done.ok)return result
        if(done.status!==409||attempt===3)throw failure('firestore/'+done.status)
      }
    }
  }
  return {auth,db,api,store}
}
