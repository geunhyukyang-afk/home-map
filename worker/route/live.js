// 버스와 지하철 도착, 응급실과 약국. 공공 자료를 대신 물어 화면에 쓸 것만 추려 돌려준다.
// 열쇠는 Cloudflare 비밀 값으로만 두고 답과 오류 글 어디에도 적지 않는다. 열쇠가 없거나 이용 신청 전이면 그 자료는 없는 것으로 알린다(/on).
const DATA='https://apis.data.go.kr/',SEOUL='http://ws.bus.go.kr/api/rest/stationinfo/',SUB='http://swopenapi.seoul.go.kr/api/subway/'
const list=v=>Array.isArray(v)?v:v?[v]:[]
const num=v=>v===''||v==null||!Number.isFinite(+v)?null:+v
const near=(a,b)=>{const r=Math.PI/180;return 6371000*Math.hypot((b[1]-a[1])*r*Math.cos(a[0]*r),(b[0]-a[0])*r)}
const untag=s=>s.replace(/^<!\[CDATA\[|\]\]>$/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&').trim()
export const rows=xml=>[...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m=>Object.fromEntries([...m[1].matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)].map(x=>[x[1],untag(x[2])])))
// 신청 전인 자료와 잠깐 막힌 자료를 구분한다. 까닭만 던지고 주소는 담지 않는다.
class Off extends Error{}
async function get(url){
  const r=await fetch(url,{signal:AbortSignal.timeout(8000)}),t=await r.text()
  if(/NOT_REGISTERED|등록되지 않은|NO_OPENAPI_SERVICE|ACCESS_DENIED|INFO-100|유효하지 않은/.test(t)||r.status===401||r.status===403)throw new Off('off')
  if(!r.ok)throw Error('busy');if(/LIMITED_NUMBER|ERROR-337/.test(t))throw Error('limit')
  return t
}
const json=async u=>{const t=await get(u);try{return JSON.parse(t)}catch{throw Error('shape')}}
const enc=k=>{k=(k||'').replace(/\s/g,'');try{k=decodeURIComponent(k)}catch{}return encodeURIComponent(k)}
// 같은 물음은 잠깐 외워 하루 횟수를 아낀다. 사람의 위치가 아니라 정류장과 역, 넓게 뭉친 자리만 외운다.
const kept=new Map()
async function keep(key,sec,make){
  const now=Date.now(),v=kept.get(key);if(v&&v.t>now)return v.v
  if(kept.size>500)kept.clear();const p=make();kept.set(key,{t:now+sec*1000,v:p})
  try{return await p}catch(e){kept.delete(key);throw e}
}
export const forget=()=>kept.clear()

const inSeoul=([y,x])=>y>37.42&&y<37.71&&x>126.76&&x<127.19
// 서울 도착 글: '3분12초후[2번째 전]', '곧 도착', '출발대기', '운행종료'
export function wait(t){
  t=t||'';const m=/(\d+)분/.exec(t),s=/\[(\d+)번째/.exec(t)
  return /곧 도착/.test(t)?{m:0}:m?{m:+m[1],...(s?{s:+s[1]}:{})}:/\d+초/.test(t)?{m:0}:null
}
async function seoulBus(at,k){
  const J=await json(SEOUL+`getStationByPos?resultType=json&tmX=${at[1]}&tmY=${at[0]}&radius=120&ServiceKey=${k}`)
  const S=list(J?.msgBody?.itemList).filter(s=>+s.arsId).map(s=>({id:String(s.arsId).padStart(5,'0'),n:s.stationNm,d:near(at,[+s.gpsY,+s.gpsX])})).sort((a,b)=>a.d-b.d)[0]
  if(!S||S.d>60)return null
  const A=list((await json(SEOUL+`getStationByUid?resultType=json&arsId=${S.id}&ServiceKey=${k}`))?.msgBody?.itemList)
  return {d:S.d,at:S.n,no:S.id,by:'서울특별시',list:A.map(b=>({r:b.rtNm,to:b.adirection||'',w:[wait(b.arrmsg1),wait(b.arrmsg2)].filter(Boolean),...(/운행종료/.test(b.arrmsg1||'')?{end:1}:{})}))}
}
async function townBus(at,k){
  const J=await json(DATA+`1613000/BusSttnInfoInqireService/getCrdntPrxmtSttnList?_type=json&numOfRows=60&gpsLati=${at[0]}&gpsLong=${at[1]}&serviceKey=${k}`)
  const S=list(J?.response?.body?.items?.item).map(s=>({id:s.nodeid,c:s.citycode,n:s.nodenm,no:s.nodeno,d:near(at,[+s.gpslati,+s.gpslong])})).sort((a,b)=>a.d-b.d)[0]
  if(!S||S.d>60)return null
  const A=list((await json(DATA+`1613000/ArvlInfoInqireService/getSttnAcctoArvlPrearngeInfoList?_type=json&numOfRows=100&cityCode=${encodeURIComponent(S.c)}&nodeId=${encodeURIComponent(S.id)}&serviceKey=${k}`))?.response?.body?.items?.item)
  const by=new Map();for(const b of A){const r=String(b.routeno);if(!by.has(r))by.set(r,{r,to:'',w:[]});by.get(r).w.push({m:Math.max(0,Math.floor(+b.arrtime/60)),s:+b.arrprevstationcnt})}
  for(const b of by.values()){b.w.sort((p,q)=>p.m-q.m);b.w.length=Math.min(2,b.w.length)}
  return {d:S.d,at:S.n,no:S.no?String(S.no):'',by:'국토교통부',list:[...by.values()]}
}
async function bus(at,env){
  const k=enc(env.DATA_GO_KR_KEY)
  return keep('bus'+at.map(v=>v.toFixed(5)),20,async()=>{
    // 서울 둘레는 두 곳에 함께 묻고 누른 자리에 더 가까운 정류장을 쓴다.
    const got=await Promise.allSettled([townBus(at,k),...(inSeoul(at)?[seoulBus(at,k)]:[])]),L=got.filter(g=>g.status==='fulfilled'&&g.value).map(g=>g.value).sort((a,b)=>(b.list.length>0)-(a.list.length>0)||a.d-b.d)
    if(!L.length){const bad=got.find(g=>g.status==='rejected');if(bad)throw bad.reason;return {at:'',list:[]}}
    const {d,...v}=L[0];v.list=v.list.sort((a,b)=>(a.w[0]?.m??999)-(b.w[0]?.m??999));return v
  })
}
const LINE={1001:'1호선',1002:'2호선',1003:'3호선',1004:'4호선',1005:'5호선',1006:'6호선',1007:'7호선',1008:'8호선',1009:'9호선',1032:'GTX-A',1061:'중앙선',1063:'경의중앙선',1065:'공항철도',1067:'경춘선',1075:'수인분당선',1077:'신분당선',1081:'경강선',1092:'우이신설선',1093:'서해선',1094:'신림선'}
async function sub(name,env){
  return keep('sub'+name,20,async()=>{
    const J=await json(SUB+enc(env.SEOUL_SUBWAY_KEY)+'/json/realtimeStationArrival/0/40/'+encodeURIComponent(name)),now=Date.now()
    return {at:name,by:'서울특별시',list:list(J.realtimeArrivalList).map(t=>{
      // 자료를 만든 때와 지금의 차이만큼 당긴다(서울시 안내).
      const late=Math.max(0,Math.round((now-Date.parse((t.recptnDt||'').replace(' ','T')+'+09:00'))/1000)||0),left=num(t.barvlDt)
      return {l:LINE[t.subwayId]||'',to:(t.trainLineNm||'').split(' - ')[0],way:t.updnLine||'',m:left?Math.max(0,Math.floor((left-late)/60)):null,say:t.arvlMsg2||'',...(t.btrainSttus&&t.btrainSttus!=='일반'?{x:t.btrainSttus}:{}),...(t.lstcarAt==='1'?{last:1}:{}),o:+t.arvlCd===1||+t.arvlCd===0?-1:left||9999}
    }).sort((a,b)=>a.l.localeCompare(b.l)||a.way.localeCompare(b.way)||a.o-b.o).map(({o,...v})=>v)}
  })
}
const MED='B552657/',time=v=>/^\d{4}$/.test(v||'')?v:''
const place=r=>({n:r.dutyName,a:r.dutyAddr||'',t:r.dutyTel1||'',ll:[num(r.latitude??r.wgs84Lat),num(r.longitude??r.wgs84Lon)],id:r.hpid,s:time(r.startTime),e:time(r.endTime)})
// 응급실과 약국은 넓게 뭉친 자리(약 1km)로 물어 한 번 받은 것을 여럿이 나눠 쓴다.
const wide=at=>at.map(v=>Math.round(v*100)/100)
async function er(at,env){const [y,x]=wide(at);return keep('er'+y+x,3600,async()=>({by:'국립중앙의료원',list:rows(await get(DATA+MED+`ErmctInfoInqireService/getEgytLcinfoInqire?numOfRows=20&WGS84_LAT=${y}&WGS84_LON=${x}&serviceKey=${enc(env.DATA_GO_KR_KEY)}`)).map(place).filter(p=>p.ll[0]&&p.ll[1])}))}
async function pharm(at,env){const [y,x]=wide(at);return keep('ph'+y+x,3600,async()=>({by:'국립중앙의료원',list:rows(await get(DATA+MED+`ErmctInsttInfoInqireService/getParmacyLcinfoInqire?numOfRows=60&WGS84_LAT=${y}&WGS84_LON=${x}&serviceKey=${enc(env.DATA_GO_KR_KEY)}`)).map(place).filter(p=>p.ll[0]&&p.ll[1])}))}
// 응급실 빈자리: 그 시군구의 응급실을 한 번에 받아 누른 곳만 돌려준다. 음수는 기다리는 사람 수라 0으로 본다.
async function bed(id,addr,env){
  const w=addr.split(/\s+/),ask=s2=>keep('bed'+w[0]+s2,60,async()=>rows(await get(DATA+MED+`ErmctInfoInqireService/getEmrrmRltmUsefulSckbdInfoInqire?numOfRows=100&STAGE1=${encodeURIComponent(w[0])}&STAGE2=${encodeURIComponent(s2)}&serviceKey=${enc(env.DATA_GO_KR_KEY)}`)))
  let r=(await ask(w[1]||'')).find(v=>v.hpid===id);if(!r&&/구$/.test(w[2]||''))r=(await ask(w[1]+' '+w[2])).find(v=>v.hpid===id)
  const n=num(r?.hvec);return r?{n:n==null?null:Math.max(0,n),t:r.dutyTel3||'',at:/^\d{14}$/.test(r.hvidate||'')?r.hvidate:''}:{n:null}
}
// 어떤 자료가 열려 있는지. 이용 신청을 마치면 다시 올리지 않아도 저절로 켜진다.
async function on(env){
  const yes=(k,f)=>keep('on'+k,1800,async()=>{try{await f();return true}catch(e){if(e instanceof Off)return false;throw e}}).catch(()=>false),K=!!env.DATA_GO_KR_KEY,k=enc(env.DATA_GO_KR_KEY)
  const one=(n,f)=>K?yes(n,f):false
  const [town,stop,seoul,e,p]=await Promise.all([one('t',()=>get(DATA+`1613000/ArvlInfoInqireService/getCtyCodeList?_type=json&serviceKey=${k}`)),one('n',()=>get(DATA+`1613000/BusSttnInfoInqireService/getCtyCodeList?_type=json&serviceKey=${k}`)),one('s',()=>get(SEOUL+`getStationByPos?resultType=json&tmX=127.0561&tmY=37.5444&radius=50&ServiceKey=${k}`)),one('e',()=>get(DATA+MED+`ErmctInfoInqireService/getEmrrmRltmUsefulSckbdInfoInqire?numOfRows=1&STAGE1=${encodeURIComponent('서울특별시')}&STAGE2=${encodeURIComponent('강남구')}&serviceKey=${k}`)),one('p',()=>get(DATA+MED+`ErmctInsttInfoInqireService/getParmacyListInfoInqire?numOfRows=1&Q0=${encodeURIComponent('서울특별시')}&serviceKey=${k}`))])
  return {bus:!!(town&&stop||seoul),town:!!(town&&stop),seoul:!!seoul,sub:!!env.SEOUL_SUBWAY_KEY,er:!!e,ph:!!p}
}
const spot=u=>{const m=/^(\d{2}\.\d{1,8}),(\d{3}\.\d{1,8})$/.exec(u.searchParams.get('at')||'');return m&&+m[1]>32&&+m[1]<39.5&&+m[2]>124&&+m[2]<132?[+m[1],+m[2]]:null}
export const LIVE={
  on:(u,env)=>on(env),
  bus:(u,env)=>{const at=spot(u);return at&&env.DATA_GO_KR_KEY?bus(at,env):null},
  sub:(u,env)=>{const n=u.searchParams.get('n')||'';return /^[가-힣A-Za-z0-9.()]{1,20}$/.test(n)&&env.SEOUL_SUBWAY_KEY?sub(n,env):null},
  er:(u,env)=>{const at=spot(u);return at&&env.DATA_GO_KR_KEY?er(at,env):null},
  ph:(u,env)=>{const at=spot(u);return at&&env.DATA_GO_KR_KEY?pharm(at,env):null},
  bed:(u,env)=>{const id=u.searchParams.get('id')||'',a=u.searchParams.get('a')||'';return /^[A-Z]\d{7}$/.test(id)&&/^[가-힣 ]{4,30}$/.test(a)&&env.DATA_GO_KR_KEY?bed(id,a,env):null},
  // 도로 영상: 국가교통정보센터가 이 서버의 물음을 받아 주는지만 본다(보기 열쇠 test). 받아 주면 자료를 잇고, 아니면 지운다.
  cam:async()=>{try{const r=await fetch('https://openapi.its.go.kr:9443/cctvInfo?apiKey=test&type=its&cctvType=4&minX=127.1&maxX=127.2&minY=37.5&maxY=37.6&getType=json',{signal:AbortSignal.timeout(9000)});return {status:r.status,len:(await r.text()).length}}catch(e){return {status:0,why:e.name}}}
}
export const isOff=e=>e instanceof Off
