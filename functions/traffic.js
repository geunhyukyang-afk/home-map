// Only forecast responses queried for the proposed departure may produce a plan.
const minute=60000, day=1440*minute
const korea=t=>new Date(t+9*3600000).toISOString().slice(0,16)
const point=p=>{
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||
    !(p[0]>32&&p[0]<39&&p[1]>124&&p[1]<132))throw Error('point')
  return p[1].toFixed(6)+','+p[0].toFixed(6)
}
const minutes=(v,unit)=>{
  if(!Number.isFinite(v)||v<=0||v>1440*unit)throw Error('duration')
  return Math.ceil(v/unit)
}
export function configured(env){
  return {kakao:!!env.KAKAO_MOBILITY_KEY?.trim(),naver:!!(env.NAVER_MAPS_ID?.trim()&&env.NAVER_MAPS_SECRET?.trim())}
}
export function parseTrip(body,now){
  const {from,to,margin,arrive}=body||{}
  const start=point(from),goal=point(to)
  if(start===goal||!Number.isInteger(margin)||margin<0||margin>180||
     typeof arrive!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(arrive))throw Error('trip')
  const at=Date.parse(arrive+':00+09:00')
  if(!(now<at&&at<=now+7*day)||korea(at)!==arrive)throw Error('time')
  return {start,goal,target:at-margin*minute,now}
}
async function forecast(target,now,route){
  let depart=Math.max(Math.floor(now/minute)*minute+2*minute,target-30*minute),best=null
  for(let i=0;i<5 && depart>now+minute && depart<target;i++){
    const duration=await route(depart), next=target-duration*minute
    if(next>=depart){
      if(!best||depart>best.time)best={time:depart,duration}
      if(next-depart<=2*minute)break
    }
    if(next===depart||(best&&next<=best.time))break
    depart=next
  }
  return best&&{depart:new Date(best.time).toISOString(),duration:best.duration}
}
async function read(base,args,headers){
  const res=await fetch(base+'?'+new URLSearchParams(args),{headers,redirect:'error',signal:AbortSignal.timeout(4000)})
  if(!res.ok)throw Error('provider')
  return res.json()
}
export async function lookup({start,goal,target,now},env,get=read){
  const services=configured(env),out={checked:new Date(now).toISOString()}
  async function kakao(depart){
    const args={origin:start,destination:goal,priority:'RECOMMEND',summary:'true'}
    if(depart)args.departure_time=korea(depart).replace(/\D/g,'')
    const data=await get('https://apis-navi.kakaomobility.com/v1/'+(depart?'future/':'')+'directions',args,
      {Authorization:'KakaoAK '+env.KAKAO_MOBILITY_KEY})
    const route=data.routes[0]
    if(route.result_code!==0)throw Error('route')
    return minutes(route.summary.duration,60)
  }
  async function naver(){
    const data=await get('https://maps.apigw.ntruss.com/map-direction/v1/driving',{start,goal,option:'trafast'},
      {'x-ncp-apigw-api-key-id':env.NAVER_MAPS_ID,'x-ncp-apigw-api-key':env.NAVER_MAPS_SECRET})
    if(data.code!==0)throw Error('route')
    return minutes(data.route.trafast[0].summary.duration,60000)
  }
  const pending=[]
  function collect(key,request){
    pending.push(request.then(value=>{out[key]=value},()=>{out[key]=null}))
  }
  if(services.kakao){
    collect('forecast',forecast(target,now,kakao))
    collect('kakao',kakao())
  }
  if(services.naver)collect('naver',naver())
  await Promise.all(pending)
  return out
}
