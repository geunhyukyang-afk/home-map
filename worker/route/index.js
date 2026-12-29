// 도보와 대중교통 시간 중계 서버 (Cloudflare Workers 무료 요금제).
// 카카오는 이 두 길찾기를 화면에서 바로 부르지 못하게 해서, 두 곳의 위치만 받아 대신 묻고 답을 그대로 돌려준다.
// 위치도 답도 저장하거나 기록하지 않는다(카카오 이용 조건이기도 하다). 하루 1,000번씩 무료이고 넘으면 답이 오지 않는다.
import {LIVE,isOff,why} from './live.js'
const WAY={walk:'walk',transit:'publictraffic'}
const spot=v=>{
  const m=/^(\d{3}\.\d{1,8}),(\d{2}\.\d{1,8})$/.exec(v||'')
  return m&&m[1]>124&&m[1]<132&&m[2]>32&&m[2]<39.5?[m[1],m[2]]:null
}
// 부른 곳 이름은 꾸밀 수 있어, 한 곳에서 하루 횟수를 다 써 버리지 못하게 1분 횟수를 막는다. 주소는 세는 데만 쓰고 1분마다 비운다.
const MAX=40;let seen=new Map(),since=0
const over=ip=>{const now=Date.now();if(now-since>=60000){seen=new Map();since=now}const n=(seen.get(ip)||0)+1;seen.set(ip,n);return n>MAX}
export default {
  async fetch(request,env){
    if(request.headers.get('origin')!==env.ORIGIN)return new Response(null,{status:403})
    const headers={'cache-control':'no-store','access-control-allow-origin':env.ORIGIN,vary:'Origin'}
    const url=new URL(request.url),name=url.pathname.slice(1),way=WAY[name],live=Object.hasOwn(LIVE,name)?LIVE[name]:null
    if(!way&&!live)return new Response(null,{status:404,headers})
    if(request.method!=='GET')return new Response(null,{status:405,headers})
    const ip=request.headers.get('cf-connecting-ip')||'?',many=async()=>over(ip)||(env.LIMIT&&!(await env.LIMIT.limit({key:ip})).success)
    // 버스, 지하철, 응급실, 약국(live.js). 신청 전이거나 열쇠가 없으면 404, 잠깐 막히면 502로만 알린다.
    if(live){
      if(await many())return new Response(null,{status:429,headers})
      try{const got=await live(url,env);return got?Response.json(got,{headers}):new Response(null,{status:404,headers})}catch(e){return new Response(null,{status:isOff(e)?404:e.message==='limit'?429:502,headers:{...headers,'x-why':why(e)}})}
    }
    const a=spot(url.searchParams.get('from')),b=spot(url.searchParams.get('to'))
    if(!a||!b)return new Response(null,{status:400,headers})
    if(await many())return new Response(null,{status:429,headers})
    try{
      const r=await fetch(`https://dapi.kakao.com/v2/routing/${way}?start_x=${a[0]}&start_y=${a[1]}&end_x=${b[0]}&end_y=${b[1]}`,
        {headers:{authorization:'KakaoAK '+env.KAKAO_REST_KEY},signal:AbortSignal.timeout(9000)})
      return new Response(r.ok?r.body:null,{status:r.ok?200:r.status===429?429:502,headers:{...headers,'content-type':'application/json;charset=utf-8'}})
    }catch{return new Response(null,{status:502,headers})}
  }
}
