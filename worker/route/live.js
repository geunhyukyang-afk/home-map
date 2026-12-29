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
async function get(url,ms=8000){
  const r=await fetch(url,{signal:AbortSignal.timeout(ms)}),t=await r.text()
  if(/NOT_REGISTERED|등록되지 않은|NO_OPENAPI_SERVICE|ACCESS_DENIED|INFO-100|유효하지 않은/.test(t)||r.status===401||r.status===403)throw new Off('off')
  if(!r.ok)throw Error('busy'+r.status);if(/LIMITED_NUMBER|ERROR-337/.test(t))throw Error('limit')
  return t
}
const json=async(u,ms)=>{const t=await get(u,ms);try{return JSON.parse(t)}catch{throw Error('shape')}}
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
  const J=await json(DATA+`1613000/BusSttnInfo/GetCrdntPrxmtSttnList?_type=json&numOfRows=60&gpsLati=${at[0]}&gpsLong=${at[1]}&serviceKey=${k}`)
  const S=list(J?.response?.body?.items?.item).map(s=>({id:s.nodeid,c:s.citycode,n:s.nodenm,no:s.nodeno,d:near(at,[+s.gpslati,+s.gpslong])})).sort((a,b)=>a.d-b.d)[0]
  if(!S||S.d>60)return null
  const A=list((await json(DATA+`1613000/ArvlInfo/GetSttnAcctoArvlPrearngeInfoList?_type=json&numOfRows=100&cityCode=${encodeURIComponent(S.c)}&nodeId=${encodeURIComponent(S.id)}&serviceKey=${k}`))?.response?.body?.items?.item)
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
// 주차장(한국교통안전공단), 미세먼지 예보(에어코리아), 관광지 붐빔 예보(한국관광공사). 사람의 위치는 묻지 않고 시군구 번호나 날짜로만 묻는다.
// 답 안의 첫 목록을 찾고, 이름의 크고 작은 글자는 가리지 않는다. 자리를 알아볼 수 없으면 k에 항목 이름만 적어 돌려준다.
const deep=v=>{if(Array.isArray(v))return v;if(v&&typeof v==='object')for(const x of Object.values(v)){const a=deep(x);if(a)return a}return null}
const low=r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k.toLowerCase(),v]))
const pick=(r,re)=>{for(const k in r)if(re.test(k)&&r[k]!==''&&r[k]!=null)return r[k];return null}
const PARK='B553881/Parking_v1/'
// 주차장이 많은 시군구는 첫 장에서 모두 몇 줄인지 보고 나머지 장을 한꺼번에 묻는다. 차례로 물으면 너무 늦다.
const find=(v,re)=>{if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){if(re.test(k)&&num(x)!=null)return num(x);if(!Array.isArray(x)){const n=find(x,re);if(n!=null)return n}}return null}
async function parkRows(op,g,k,max=5){
  const page=async n=>{const J=await json(DATA+PARK+`${op}?pageNo=${n}&numOfRows=1000&format=2&sidoCd=${g.slice(0,2)}&sigunguCd=${g}&serviceKey=${k}`,15000);return {L:(deep(J)||[]).map(low),t:find(J,/^totalcount$/i)}}
  const one=await page(1),more=one.L.length<1000?0:Math.min(max,Math.ceil((one.t||1000)/1000))-1
  return [one.L,...await Promise.all(Array.from({length:Math.max(0,more)},(_,i)=>page(i+2).then(p=>p.L).catch(()=>[])))].flat()
}
async function park(g,env){
  const k=enc(env.DATA_GO_KR_KEY),soft=p=>p.catch(()=>[])
  // 자리, 요금, 빈자리를 함께 묻는다. 요금이나 빈자리가 늦으면 그것만 빼고 보여 준다.
  const [base,now]=await Promise.all([keep('pk'+g,21600,async()=>{const [S,O]=await Promise.all([parkRows('PrkSttusInfo_v1',g,k),soft(parkRows('PrkOprInfo_v1',g,k))]),fee=new Map(O.map(o=>[o.prk_center_id,o]));
    const L=S.map(s=>{const o=fee.get(s.prk_center_id)||{},w=(a,b)=>{const m=num(pick(o,a)),c=num(pick(o,b));return m&&c!=null?[m,c]:null};
      return {id:s.prk_center_id,n:s.prk_plce_nm||'',a:s.prk_plce_adres||s.prk_plce_adres_sido||'',ll:[num(pick(s,/entrc_la$/)),num(pick(s,/entrc_lo$/))],c:num(pick(s,/cmprt_co/)),f:w(/bs_time$/,/bs_chrge?$/),x:w(/adit_unit_time$/,/adit_unit_chrge?$/),day:num(pick(o,/one_day_chrge?$/)),free:num(pick(o,/free_time$/))}}).filter(p=>p.n&&p.ll[0]>32&&p.ll[1]>124);
    return {L,fee:O.length,k:L.length||!S.length?null:Object.keys(S[0])}}),
   keep('pr'+g,60,async()=>({at:Date.now(),m:new Map((await soft(parkRows('PrkRealtimeInfo_v1',g,k))).map(r=>[r.prk_center_id,num(pick(r,/available/))]))}))])
  return {by:'한국교통안전공단',at:now.at,live:now.m.size,all:base.L.length,fee:base.fee,list:base.L.map(({id,...p})=>{const v=now.m.get(id);return v==null||v<0?p:{...p,v}}),...(base.k?{k:base.k}:{})}
}
// 예보 글은 '서울 : 좋음,제주 : 보통'처럼 온다. 등급은 받은 글자 그대로 넘긴다(출처 표시, 바꾸지 않는 조건).
const grade=t=>Object.fromEntries((t||'').split(',').map(s=>s.split(':').map(x=>x.trim())).filter(x=>x.length===2&&x[1]))
async function air(env){
  return keep('air',1800,async()=>{
    const day=new Date(Date.now()+324e5).toISOString().slice(0,10),k=enc(env.DATA_GO_KR_KEY),yes=new Date(Date.now()+324e5-864e5).toISOString().slice(0,10)
    const ask=async(c,d)=>(deep((await json(DATA+`B552584/ArpltnInforInqireSvc/getMinuDustFrcstDspth?returnType=json&numOfRows=100&pageNo=1&searchDate=${d}&InformCode=${c}&serviceKey=${k}`))?.response?.body)||[]).filter(r=>r.informData===day&&r.informCode===c)
    // 새벽에는 오늘 발표가 아직 없어 어제 저녁에 낸 오늘 예보를 쓴다.
    const last=async c=>{const L=await ask(c,day),A=L.length?L:await ask(c,yes);return A.sort((a,b)=>String(b.dataTime).localeCompare(String(a.dataTime)))[0]}
    const [a,b]=await Promise.all([last('PM10'),last('PM25')]);return {by:'한국환경공단 에어코리아',day,at:(b||a)?.dataTime||'',pm10:grade(a?.informGrade),pm25:grade(b?.informGrade)}
  })
}
// 그 시군구 관광지의 30일 붐빔 예보. 100은 그곳이 그 30일 가운데 가장 붐비는 날이다. 이름마다 날짜 차례로 한 줄로 묶는다.
async function crowd(g,env){
  return keep('cr'+g,21600,async()=>{
    const k=enc(env.DATA_GO_KR_KEY),L=[];
    for(let n=1;n<=6;n++){const J=await json(DATA+`B551011/TatsCnctrRateService/tatsCnctrRatedList?MobileOS=WEB&MobileApp=gaboni&_type=json&pageNo=${n}&numOfRows=1000&areaCd=${g.slice(0,2)}&signguCd=${g}&serviceKey=${k}`),a=deep(J?.response?.body||J)||list(J?.response?.body?.items?.item);L.push(...a);if(a.length<1000)break}
    const by=new Map();for(const r of L){const n=r.tAtsNm,v=num(r.cnctrRate),d=String(r.baseYmd||'').replace(/\D/g,'');if(!n||v==null||d.length!==8)continue;if(!by.has(n))by.set(n,[]);by.get(n).push([d,Math.round(v)])}
    return {by:'한국관광공사',list:[...by].map(([n,D])=>({n,d:D.sort((a,b)=>a[0].localeCompare(b[0]))})),...(L.length&&!by.size?{k:Object.keys(L[0])}:{})}
  })
}
// 어떤 자료가 열려 있는지. 이용 신청을 마치면 다시 올리지 않아도 저절로 켜진다.
async function on(env){
  const yes=(k,f)=>keep('on'+k,1800,async()=>{try{await f();return true}catch(e){if(e instanceof Off)return false;throw e}}).catch(()=>false),K=!!env.DATA_GO_KR_KEY,k=enc(env.DATA_GO_KR_KEY)
  const one=(n,f)=>K?yes(n,f):false
  const [town,stop,seoul,e,p,pk,ar,cr]=await Promise.all([one('t',()=>get(DATA+`1613000/ArvlInfo/GetCtyCodeList?_type=json&serviceKey=${k}`)),one('n',()=>get(DATA+`1613000/BusSttnInfo/GetCtyCodeList?_type=json&serviceKey=${k}`)),one('s',()=>get(SEOUL+`getStationByPos?resultType=json&tmX=127.0561&tmY=37.5444&radius=50&ServiceKey=${k}`)),one('e',()=>get(DATA+MED+`ErmctInfoInqireService/getEmrrmRltmUsefulSckbdInfoInqire?numOfRows=1&STAGE1=${encodeURIComponent('서울특별시')}&STAGE2=${encodeURIComponent('강남구')}&serviceKey=${k}`)),one('p',()=>get(DATA+MED+`ErmctInsttInfoInqireService/getParmacyListInfoInqire?numOfRows=1&Q0=${encodeURIComponent('서울특별시')}&serviceKey=${k}`)),one('k',()=>get(DATA+PARK+`PrkSttusInfo_v1?pageNo=1&numOfRows=1&format=2&sidoCd=41&sigunguCd=41360&serviceKey=${k}`)),one('a',()=>air(env)),one('c',()=>get(DATA+`B551011/TatsCnctrRateService/tatsCnctrRatedList?MobileOS=WEB&MobileApp=gaboni&_type=json&pageNo=1&numOfRows=1&areaCd=41&signguCd=41360&serviceKey=${k}`))])
  return {bus:!!(town&&stop||seoul),town:!!(town&&stop),seoul:!!seoul,sub:!!env.SEOUL_SUBWAY_KEY,er:!!e,ph:!!p,pk:!!pk,air:!!ar,cr:!!cr}
}
const spot=u=>{const m=/^(\d{2}\.\d{1,8}),(\d{3}\.\d{1,8})$/.exec(u.searchParams.get('at')||'');return m&&+m[1]>32&&+m[1]<39.5&&+m[2]>124&&+m[2]<132?[+m[1],+m[2]]:null}
const code=u=>/^\d{5}$/.test(u.searchParams.get('g')||'')?u.searchParams.get('g'):null
export const LIVE={
  on:(u,env)=>on(env),
  bus:(u,env)=>{const at=spot(u);return at&&env.DATA_GO_KR_KEY?bus(at,env):null},
  sub:(u,env)=>{const n=u.searchParams.get('n')||'';return /^[가-힣A-Za-z0-9.()]{1,20}$/.test(n)&&env.SEOUL_SUBWAY_KEY?sub(n,env):null},
  er:(u,env)=>{const at=spot(u);return at&&env.DATA_GO_KR_KEY?er(at,env):null},
  ph:(u,env)=>{const at=spot(u);return at&&env.DATA_GO_KR_KEY?pharm(at,env):null},
  bed:(u,env)=>{const id=u.searchParams.get('id')||'',a=u.searchParams.get('a')||'';return /^[A-Z]\d{7}$/.test(id)&&/^[가-힣 ]{4,30}$/.test(a)&&env.DATA_GO_KR_KEY?bed(id,a,env):null},
  pk:(u,env)=>{const g=code(u);return g&&env.DATA_GO_KR_KEY?park(g,env):null},
  cr:(u,env)=>{const g=code(u);return g&&env.DATA_GO_KR_KEY?crowd(g,env):null},
  air:(u,env)=>env.DATA_GO_KR_KEY?air(env):null,
}
// 왜 못 받았는지 짧은 말로만 알린다. 주소와 열쇠는 담지 않는다.
export const why=e=>e?.name==='TimeoutError'?'late':/^(busy\d*|shape|limit)$/.test(e?.message)?e.message:'x'
export const isOff=e=>e instanceof Off
