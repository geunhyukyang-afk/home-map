// 가게 이름으로 다음 블로그 글과 동영상을 찾아 주는 중계 서버 (Cloudflare Workers 무료 요금제).
// 카카오 키를 앱에 적지 않으려고 대신 묻는다. 물은 말도 답도 저장하거나 기록하지 않는다.
// 다음 검색은 종류마다 하루 30,000번까지 무료이고 넘으면 답이 오지 않는다.
import {score} from './rate.js'
const WAY={blog:'blog?size=15&query=',video:'vclip?size=15&query=',rate:'blog?size=50&query='}
const KEEP={blog:x=>({title:x.title,text:x.contents,url:x.url,by:x.blogname,img:x.thumbnail}),video:x=>({title:x.title,url:x.url,by:x.author})}
// Cloudflare의 막는 장치는 실제 서버에서 1분에 60번을 넘겨도 막지 않은 적이 있어(2026-12-27), 서버가 켜져 있는 동안 스스로도 센다. 1분마다 비운다.
const MAX=60;let seen=new Map(),since=0
const over=ip=>{const now=Date.now();if(now-since>=60000){seen=new Map();since=now}const n=(seen.get(ip)||0)+1;seen.set(ip,n);return n>MAX}
export default {
  async fetch(request,env){
    if(request.headers.get('origin')!==env.ORIGIN)return new Response(null,{status:403})
    const headers={'cache-control':'no-store','access-control-allow-origin':env.ORIGIN,vary:'Origin'}
    const url=new URL(request.url),way=url.pathname.slice(1),part=(k,n)=>(url.searchParams.get(k)||'').trim().slice(0,n),q=(url.searchParams.get('q')||'').trim()
    if(!Object.hasOwn(WAY,way))return new Response(null,{status:404,headers})
    if(request.method!=='GET')return new Response(null,{status:405,headers})
    if(q.length<2||q.length>80||!/[가-힣A-Za-z0-9]/.test(q)||/[\u0000-\u001f<>]|https?:/i.test(q))return new Response(null,{status:400,headers})
    // 부른 곳 이름은 꾸밀 수 있어, 한 곳에서 하루 횟수를 다 써 버리지 못하게 1분 횟수를 막는다. 주소는 세는 데만 쓰고 남기지 않는다.
    // 한 곳이 막히면 429, 하루 횟수가 끝나면 503으로 나눠 앱이 쉬는 시간을 다르게 한다.
    const ip=request.headers.get('cf-connecting-ip')||'?'
    if(over(ip)||(env.LIMIT&&!(await env.LIMIT.limit({key:ip})).success))return new Response(null,{status:429,headers})
    try{
      const r=await fetch('https://dapi.kakao.com/v2/search/'+WAY[way]+encodeURIComponent(q),{headers:{authorization:'KakaoAK '+env.KAKAO_REST_KEY},signal:AbortSignal.timeout(7000)})
      if(!r.ok)return new Response(null,{status:r.status===429?503:502,headers})
      const L=(await r.json()).documents||[]
      // 점수는 글을 보내지 않고 센 수만 보낸다.
      return Response.json(way==='rate'?{...score(L,part('n',40),part('a',60).split(',')),full:L.length>=50}:L.map(KEEP[way]),{headers})
    }catch{return new Response(null,{status:502,headers})}
  }
}
