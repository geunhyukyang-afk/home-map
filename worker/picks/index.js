// 자주 가는 맛집 순위: 하루 한 번, 맛집을 열어 준 사람의 방문만 사람 수로 바꿔 pickrank/{시군구}에 적는다.
// 아직 올리지 않았다. 근혁 님의 허락을 받고 규칙을 게시한 뒤에 올린다(README.md).
import {google} from '../google.js'
export const FEW=5,TOP=20
// 간 횟수를 한 사람에 세 번까지만 더해 차례를 매기고, 보이는 수는 다녀온 사람 수다. 누가 언제 갔는지는 결과에 없다.
// 열어 둔(on=1) 가게만 세고, 다섯 사람이 안 되는 가게는 싣지 않는다. 한두 사람만 있으면 누구인지 짐작할 수 있어서다.
export function rank(picks,vis,day){
  const A=new Map()
  for(const p of picks){
    if(p.on!==1||!p.uid||!p.k||!p.ar||!['food','cafe'].includes(p.c))continue
    const a=A.get(p.ar)||{who:new Set(),S:new Map()};A.set(p.ar,a);a.who.add(p.uid)
    const v=Math.min(3,Math.floor(+vis[p.uid]?.[p.k]||0));if(v<1)continue
    const s=a.S.get(p.k)||{n:p.n,c:p.c,t:p.t||'',who:new Set(),v:0};if(!s.who.has(p.uid)){s.who.add(p.uid);s.v+=v}a.S.set(p.k,s)
  }
  return Object.fromEntries([...A].map(([ar,a])=>[ar,{day,of:a.who.size,L:[...a.S.values()].filter(s=>s.who.size>=FEW).sort((x,y)=>y.v-x.v||y.who.size-x.who.size||x.n.localeCompare(y.n,'ko')).slice(0,TOP).map(s=>({n:s.n,c:s.c,t:s.t,p:s.who.size}))}]))
}
// 지울 것: 날이 지난 하루 추천 수, 탈퇴한 사람(별명이 없는 사람)의 가려진 가게 표시.
export const stale=(days,holds,people,day)=>[...days.filter(([,d])=>!d.at||d.at.slice(0,10)<day).map(([u])=>'pickday/'+u),...holds.filter(([id])=>!people.has(id.split('_')[0])).map(([id])=>'pickhold/'+id)]
const plain=v=>v==null?null:'stringValue'in v?v.stringValue:'integerValue'in v?+v.integerValue:'timestampValue'in v?new Date(Date.parse(v.timestampValue)+9*36e5).toISOString():'mapValue'in v?Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,plain(x)])):null
export async function run(g,day){
  const all=async c=>{const L=[];let t='';do{const r=await g.api(g.store+'/'+c+'?pageSize=300'+(t?'&pageToken='+encodeURIComponent(t):''));if(!r.ok)throw Error('firestore/'+r.status);const j=await r.json();for(const d of j.documents||[])L.push([decodeURIComponent(d.name.split('/').pop()),plain({mapValue:{fields:d.fields}})]);t=j.nextPageToken||''}while(t);return L}
  const [P,V,old,days,holds]=await Promise.all(['picks','pickvis','pickrank','pickday','pickhold'].map(all)),R=rank(P.map(x=>x[1]),Object.fromEntries(V.map(([u,d])=>[u,d.v||{}])),day)
  for(const [ar,r] of Object.entries(R)){const x=await g.api(g.store+'/pickrank/'+encodeURIComponent(ar),{fields:{day:{stringValue:r.day},of:{integerValue:String(r.of)},j:{stringValue:JSON.stringify(r.L)}}},'PATCH');if(!x.ok)throw Error('firestore/'+x.status)}
  // 모두 닫은 동네의 옛 순위는 지운다.
  for(const [ar] of old)if(!R[ar]){const x=await g.api(g.store+'/pickrank/'+encodeURIComponent(ar),null,'DELETE');if(!x.ok)throw Error('firestore/'+x.status)}
  const people=new Set();for(const u of new Set(holds.map(([id])=>id.split('_')[0]))){const x=await g.api(g.store+'/people/'+encodeURIComponent(u));if(x.ok)people.add(u);else if(x.status!==404)throw Error('firestore/'+x.status)}
  for(const p of stale(days,holds,people,day)){const [c,...id]=p.split('/'),x=await g.api(g.store+'/'+c+'/'+encodeURIComponent(id.join('/')),null,'DELETE');if(!x.ok)throw Error('firestore/'+x.status)}
  return Object.keys(R).length
}
export default {
  scheduled(e,env,ctx){ctx.waitUntil(run(google(env),new Date(e.scheduledTime+9*36e5).toISOString().slice(0,10)))},
  fetch:()=>new Response('',{status:404})
}
