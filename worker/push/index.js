// 휴대전화 알림 서버 (Cloudflare Workers 무료 요금제). 지금은 시험용이라 대표 관리자가 자기 휴대전화로만 보낼 수 있다.
// 받을 휴대전화의 주소는 보낼 때 한 번 쓰고 어디에도 저장하지 않는다.
import {publicKey,send,okSub} from './webpush.js'
const WAIT=10000
// 로그인 표를 저장소에 그대로 내밀어 본다. 관리자 명단이 열리고 그 맨 앞이 본인이면 대표 관리자다. 가짜 표는 저장소가 거절한다.
async function top(bearer,env){
  const uid=(()=>{try{return JSON.parse(atob(bearer.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).user_id}catch{return ''}})()
  if(!uid)return ''
  const r=await fetch(`https://firestore.googleapis.com/v1/projects/${env.PROJECT}/databases/(default)/documents/config/admins`,{headers:{authorization:'Bearer '+bearer},signal:AbortSignal.timeout(8000)})
  if(!r.ok)return ''
  return (await r.json()).fields?.uids?.arrayValue?.values?.[0]?.stringValue===uid?uid:''
}
export default {
  async fetch(request,env,ctx){
    if(request.headers.get('origin')!==env.ORIGIN)return new Response(null,{status:403})
    const headers={'cache-control':'no-store','access-control-allow-origin':env.ORIGIN,vary:'Origin','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'Content-Type, Authorization'}
    const say=(status,body)=>body?Response.json(body,{status,headers}):new Response(null,{status,headers}),path=new URL(request.url).pathname
    if(request.method==='OPTIONS')return say(204)
    if(path==='/key'&&request.method==='GET')return env.VAPID_KEY?say(200,{key:publicKey(env.VAPID_KEY)}):say(404)
    if(path!=='/test')return say(404)
    if(request.method!=='POST')return say(405)
    const bearer=request.headers.get('authorization')?.match(/^Bearer (\S{20,4096})$/)?.[1]
    if(!bearer)return say(401)
    const sub=(await request.json().catch(()=>null))?.sub
    if(!okSub(sub))return say(400)
    let uid='';try{uid=await top(bearer,env)}catch{return say(502)}
    if(!uid)return say(403)
    if(env.LIMIT&&!(await env.LIMIT.limit({key:uid})).success)return say(429)
    // 앱을 닫을 틈을 주려고 10초 뒤에 보낸다.
    ctx.waitUntil(new Promise(z=>setTimeout(z,env.WAIT??WAIT)).then(()=>send(sub,{t:'가보니',b:'시험 알림이 잘 도착했어요'},env)).then(s=>console.log('push',s),e=>console.log('push',e.name)))
    return say(202,{wait:WAIT/1000})
  }
}
