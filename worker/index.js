// 카카오 로그인 서버 (Cloudflare Workers 무료 요금제).
// 하는 일: 이미 구글로 가입한 계정에 카카오를 연결하고, 연결된 카카오로 같은 계정에 로그인
// 비밀값(KAKAO_CLIENT_SECRET, SA_EMAIL, SA_KEY)은 deploy.sh가 Cloudflare 비밀 저장소에만 넣습니다.
import {service,fail} from '../functions/links.js'
import {google} from './google.js'

async function kakao(env,code){
  const ask=async(url,init)=>{
    const r=await fetch(url,{...init,signal:AbortSignal.timeout(8000)})
    if(!r.ok)fail('provider')
    return r.json()
  }
  const token=await ask('https://kauth.kakao.com/oauth/token',{method:'POST',body:new URLSearchParams({
    grant_type:'authorization_code',client_id:env.KAKAO_REST_KEY,client_secret:env.KAKAO_CLIENT_SECRET,
    code,redirect_uri:env.APP_CALLBACK})})
  if(!token.access_token)fail('provider')
  const {id}=await ask('https://kapi.kakao.com/v2/user/me',{headers:{authorization:'Bearer '+token.access_token}})
  if(!(Number.isSafeInteger(id)&&id>0))fail('provider')
  return String(id)
}

async function answer(request,env){
  const {action,provider,code,state}=await request.json().catch(()=>null)||{}
  if(!['status','login','link','unlink','clear'].includes(action))fail('action')
  const {auth,db}=google(env),links=service(db,auth)
  const bearer=request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
  const uid=action==='login'?null:await links.owner(bearer,action!=='status')
  if(action==='status')return links.current(uid)
  if(action==='clear'){await links.remove(uid,'all');return {ok:true}}
  if(provider!=='kakao')fail('provider')
  if(action==='unlink'){await links.remove(uid,provider);return {ok:true}}
  if(typeof code!=='string'||!code||code.length>2048||typeof state!=='string'||!/^[a-f0-9]{64}$/.test(state))fail('callback')
  const id=await kakao(env,code)
  if(action==='login')return links.login(provider,id)
  await links.connect(uid,provider,id)
  return {ok:true}
}

export default {
  async fetch(request,env){
    const origin=new URL(env.APP_CALLBACK).origin
    if(request.headers.get('origin')!==origin)return new Response(null,{status:403})
    const headers={'cache-control':'no-store','access-control-allow-origin':origin,vary:'Origin',
      'access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'Content-Type, Authorization'}
    if(new URL(request.url).pathname!=='/unified')return new Response(null,{status:404,headers})
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
    if(request.method!=='POST'||!/^application\/json\b/i.test(request.headers.get('content-type')||''))
      return new Response(null,{status:405,headers})
    try{return Response.json(await answer(request,env),{headers})}
    catch(e){
      // 오류 코드만 남깁니다. 인증 코드, 표, 계정 번호는 남기지 않습니다.
      if(!e.reason)console.error('signin failed',e.code||e.name)
      return Response.json({reason:e.reason||'verify'},{status:400,headers})
    }
  }
}
