// 이름난 곳 둘레의 실제 가게로, 앱과 같은 기준에서 사진이 얼마나 나오는지 세어 본다. 결과를 저장하지 않는다.
import {createRequire} from 'node:module'
import fs from 'node:fs'
const need=createRequire(import.meta.url),S=need('../../app/shop-photos.js'),D=need('../../app/date-media.js')
const URL_=process.argv[2],ORIGIN='https://geunhyukyang-afk.github.io',KEY=process.env.KAKAO_REST_KEY.trim(),wait=ms=>new Promise(r=>setTimeout(r,ms))
const T={서울숲:[37.5444,127.0374],연남동:[37.5627,126.9256],광안리:[35.1532,129.1187],행궁동:[37.2825,127.0146],전주한옥마을:[35.815,127.153]}
const few=process.argv[3]==='few'
let shops=0,blog=0,three=0,tour=0,either=0,slow=[]
for(const [name,ll] of Object.entries(T)){
  const rows=D.cellsNear(ll).flatMap(c=>{try{return JSON.parse(fs.readFileSync(new URL(`../../app/facts/tour/${c}.json`,import.meta.url)))}catch{return []}}).map(D.toPlace).filter(Boolean)
  const near=await fetch(`https://dapi.kakao.com/v2/local/search/category.json?category_group_code=FD6&y=${ll[0]}&x=${ll[1]}&radius=3000&size=${few?1:10}`,{headers:{authorization:'KakaoAK '+KEY}}).then(r=>{if(!r.ok)throw Error('가게 찾기 '+r.status);return r.json()})
  for(const x of near.documents){
    const p={name:x.place_name,addr:x.road_address_name,jb:x.address_name,lat:+x.y,lng:+x.x},t=Date.now()
    const r=await fetch(URL_+'/blog?q='+encodeURIComponent(S.query(p)),{headers:{origin:ORIGIN}});slow.push(Date.now()-t)
    if(!r.ok)throw Error('중계 '+r.status)
    const L=S.pick(await r.json(),p,8),m=!!D.match(p,rows);shops++;blog+=!!L.length;three+=L.length>2;tour+=m;either+=m||!!L.length
    console.log(name,'|',p.name,'| 블로그',L.length,m?'| 관광공사':'',L[0]?'| '+L[0].title.slice(0,50):'');await wait(1100)
  }
}
slow.sort((a,b)=>a-b);console.log(`가게 ${shops}곳 · 블로그 사진 ${blog} · 세 장 이상 ${three} · 관광공사 ${tour} · 하나라도 ${either} · 답 가운데 ${slow[slow.length>>1]}ms, 가장 느림 ${slow.at(-1)}ms`)
// 막는 장치는 센 횟수를 조금 늦게 나눠 보아, 한순간보다 이어서 부를 때를 본다.
// 시험하는 곳의 주소가 여럿이면 막히지 않아 보일 수 있어 몇 개인지 먼저 센다(주소는 적지 않는다). 그다음 한 줄로 이어서 부른다.
const from=await Promise.all(Array.from({length:20},()=>fetch('https://www.cloudflare.com/cdn-cgi/trace').then(r=>r.text())))
console.log('시험하는 곳의 주소',new Set(from.map(t=>/^ip=(.*)/m.exec(t)?.[1])).size,'개 · 서버 자리',new Set(from.map(t=>/^colo=(.*)/m.exec(t)?.[1])).size,'곳')
await wait(61000);const n={};let first=0
for(let k=1;k<=160;k++){const c=(await fetch(URL_+'/video?q='+encodeURIComponent('성수 맛집'),{headers:{origin:ORIGIN}}).then(async r=>{await r.arrayBuffer();return r.status}));n[c]=(n[c]||0)+1;if(c===429)first||=k}
console.log('이어서 160번:',JSON.stringify(n),'· 처음 막힌 때',first||'없음','· 다른 곳 이름:',(await fetch(URL_+'/blog?q=ab',{headers:{origin:'https://b.test'}})).status)
