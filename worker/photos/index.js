// 가게 이름으로 다음 블로그 글과 동영상을 찾아 주는 중계 서버 (Cloudflare Workers 무료 요금제).
// 카카오 키를 앱에 적지 않으려고 대신 묻는다. 물은 말도 답도 저장하거나 기록하지 않는다.
// 다음 검색은 종류마다 하루 30,000번까지 무료이고 넘으면 답이 오지 않는다.
import {score} from './rate.js'
const WAY={blog:'blog?size=15&query=',video:'vclip?size=15&query=',rate:'blog?size=50&query='}
const KEEP={blog:x=>({title:x.title,text:x.contents,url:x.url,by:x.blogname,img:x.thumbnail}),video:x=>({title:x.title,url:x.url,by:x.author})}
// Cloudflare의 막는 장치는 실제 서버에서 1분에 60번을 넘겨도 막지 않은 적이 있어(2026-12-27), 서버가 켜져 있는 동안 스스로도 센다. 1분마다 비운다.
// 여러 가게를 한 번에 묻는 /rates는 가게 수로만 따로 센다. 사진을 묻는 수와 섞으면 사진이 많은 화면에서 순위가 막힌다(2026-12-30에 겪음). 한 곳에서 1분에 240곳까지다. 맛집 화면을 한 번 여는 데 60곳쯤이라, 1분 안에 네 번 열어도 순위가 나온다.
const MAX=60,SHOPS=240,MANY=5;let seen=new Map(),since=0
const over=(ip,n=1,max=MAX)=>{const now=Date.now();if(now-since>=60000){seen=new Map();since=now}const v=(seen.get(ip)||0)+n;seen.set(ip,v);return v>max}
const bad=q=>q.length<2||q.length>80||!/[가-힣A-Za-z0-9]/.test(q)||/[\u0000-\u001f<>]|https?:/i.test(q)
const ask=(way,q,env)=>fetch('https://dapi.kakao.com/v2/search/'+WAY[way]+encodeURIComponent(q),{headers:{authorization:'KakaoAK '+env.KAKAO_REST_KEY},signal:AbortSignal.timeout(7000)})
const count=(L,n,a)=>({...score(L,n,a.split(',')),full:L.length>=50})
export default {
  async fetch(request,env){
    if(request.headers.get('origin')!==env.ORIGIN)return new Response(null,{status:403})
    const headers={'cache-control':'no-store','access-control-allow-origin':env.ORIGIN,vary:'Origin'}
    const url=new URL(request.url),way=url.pathname.slice(1),part=(k,n)=>(url.searchParams.get(k)||'').trim().slice(0,n),q=(url.searchParams.get('q')||'').trim()
    if(way!=='rates'&&!Object.hasOwn(WAY,way))return new Response(null,{status:404,headers})
    if(request.method!=='GET')return new Response(null,{status:405,headers})
    const all=k=>url.searchParams.getAll(k).map(v=>v.trim()),Q=way==='rates'?all('q'):[q],N=all('n'),A=all('a')
    if(!Q.length||Q.length>(way==='rates'?MANY:1)||Q.some(bad)||way==='rates'&&(N.length!==Q.length||A.length!==Q.length))return new Response(null,{status:400,headers})
    // 부른 곳 이름은 꾸밀 수 있어, 한 곳에서 하루 횟수를 다 써 버리지 못하게 1분 횟수를 막는다. 주소는 세는 데만 쓰고 남기지 않는다.
    // 한 곳이 막히면 429, 하루 횟수가 끝나면 503으로 나눠 앱이 쉬는 시간을 다르게 한다.
    const ip=request.headers.get('cf-connecting-ip')||'?'
    const key=way==='rates'?ip+' 가게':ip
    if((way==='rates'?over(key,Q.length,SHOPS):over(key))||(env.LIMIT&&!(await env.LIMIT.limit({key})).success))return new Response(null,{status:429,headers})
    try{
      // 가게 다섯 곳까지 한꺼번에 센다. 한 곳이 안 되면 그 자리만 null이다. 하루 횟수가 끝났으면 모두 503이다.
      if(way==='rates'){
        const R=await Promise.all(Q.map(v=>ask('rate',v,env).catch(()=>null)))
        if(R.some(r=>r?.status===429))return new Response(null,{status:503,headers})
        return Response.json(await Promise.all(R.map(async(r,i)=>{try{return r?.ok?count((await r.json()).documents||[],N[i].slice(0,40),A[i].slice(0,60)):null}catch{return null}})),{headers})
      }
      const r=await ask(way,q,env)
      if(!r.ok)return new Response(null,{status:r.status===429?503:502,headers})
      const L=(await r.json()).documents||[]
      // 점수는 글을 보내지 않고 센 수만 보낸다.
      return Response.json(way==='rate'?count(L,part('n',40),part('a',60)):L.map(KEEP[way]),{headers})
    }catch{return new Response(null,{status:502,headers})}
  }
}
