import test from 'node:test'
import assert from 'node:assert/strict'
import route from './index.js'
import {rows,wait,forget} from './live.js'
const env={ORIGIN:'https://a.test',KAKAO_REST_KEY:'k',DATA_GO_KR_KEY:'a%2Bb%3D',SEOUL_SUBWAY_KEY:'s'};let ip=0
const ask=(path,e=env)=>route.fetch(new Request('https://r.test'+path,{headers:{origin:'https://a.test','cf-connecting-ip':'9.9.9.'+ip++}}),e)
const net=(t,table)=>{const seen=[];forget();t.mock.method(globalThis,'fetch',async u=>{seen.push(u);for(const [k,v] of table)if(u.includes(k))return typeof v==='function'?v():new Response(typeof v==='string'?v:JSON.stringify(v));throw Error('x')});return seen}
const OFF=()=>new Response('{"errMsg":"SERVICE_KEY_IS_NOT_REGISTERED_ERROR"}',{status:403})
test('이용 신청 전이면 모두 꺼진 것으로 알리고 열쇠를 드러내지 않는다',async t=>{
  net(t,[['',OFF]]);const r=await ask('/on',{...env,SEOUL_SUBWAY_KEY:''});assert.deepEqual(await r.json(),{bus:false,town:false,seoul:false,sub:false,er:false,ph:false,pk:false,air:false,cr:false})
  const b=await ask('/bus?at=37.64933,127.23573');assert.equal(b.status,404);assert.equal(await b.text(),'')
})
test('신청이 끝난 것만 켜진다',async t=>{
  net(t,[['ErmctInfo','<item></item>'],['ArvlInfo','{}'],['BusSttn','{}'],['',OFF]]);assert.deepEqual(await (await ask('/on')).json(),{bus:true,town:true,seoul:false,sub:true,er:true,ph:false,pk:false,air:false,cr:false})
})
test('누른 자리에서 가장 가까운 정류장의 도착만 노선별로 묶는다',async t=>{
  const seen=net(t,[['GetCrdntPrxmtSttnList',{response:{body:{items:{item:[{citycode:31130,nodeid:'G1',nodenm:'평내역',nodeno:25001,gpslati:37.6495,gpslong:127.236},{citycode:31130,nodeid:'G2',nodenm:'평내역',nodeno:25002,gpslati:37.64934,gpslong:127.23573}]}}}}],
    ['GetSttnAcctoArvl',{response:{body:{items:{item:[{routeno:64,arrtime:700,arrprevstationcnt:9},{routeno:'55',arrtime:130,arrprevstationcnt:2},{routeno:64,arrtime:200,arrprevstationcnt:3},{routeno:64,arrtime:2000,arrprevstationcnt:20}]}}}}]])
  const v=await (await ask('/bus?at=37.64933,127.23573')).json()
  assert.deepEqual(v,{at:'평내역',no:'25002',by:'국토교통부',list:[{r:'55',to:'',w:[{m:2,s:2}]},{r:'64',to:'',w:[{m:3,s:3},{m:11,s:9}]}]})
  assert.ok(seen[1].includes('nodeId=G2')&&seen[1].includes('cityCode=31130')&&seen[1].endsWith('serviceKey=a%2Bb%3D'));await ask('/bus?at=37.64933,127.23573');assert.equal(seen.length,2)
})
test('서울에서는 서울 자료를 함께 보고, 한쪽이 막혀도 다른 쪽으로 보여 준다',async t=>{
  net(t,[['getStationByPos',{msgBody:{itemList:[{arsId:'4123',stationNm:'성수역',gpsX:'127.05611',gpsY:'37.54441'}]}}],['getStationByUid',{msgBody:{itemList:[{rtNm:'2413',adirection:'강남',arrmsg1:'3분12초후[2번째 전]',arrmsg2:'곧 도착'},{rtNm:'N1',arrmsg1:'운행종료',arrmsg2:'운행종료'}]}}],['',OFF]])
  assert.deepEqual(await (await ask('/bus?at=37.5444,127.0561')).json(),{at:'성수역',no:'04123',by:'서울특별시',list:[{r:'2413',to:'강남',w:[{m:3,s:2},{m:0}]},{r:'N1',to:'',w:[],end:1}]})
  assert.equal(wait('출발대기'),null)
})
test('지하철은 자료가 만들어진 때와의 차이만큼 당기고 막차를 알린다',async t=>{
  const at=new Date(Date.now()+9*3600e3-60e3).toISOString().slice(0,19).replace('T',' ')
  net(t,[['realtimeStationArrival',{realtimeArrivalList:[{subwayId:'1067',updnLine:'상행',trainLineNm:'청량리행 - 금곡방면',barvlDt:'300',arvlMsg2:'5분 후',recptnDt:at,btrainSttus:'급행',lstcarAt:'1',arvlCd:'99'}]}]])
  const [r]=(await (await ask('/sub?n='+encodeURIComponent('평내호평'))).json()).list;assert.deepEqual(r,{l:'경춘선',to:'청량리행',way:'상행',m:r.m,say:'5분 후',x:'급행',last:1});assert.ok(r.m===3||r.m===4)
  assert.equal((await ask('/sub?n=a/b')).status,404)
})
test('응급실과 약국은 넓게 뭉친 자리로 묻고, 빈자리 음수는 0으로 본다',async t=>{
  const seen=net(t,[['getEgytLcinfo','<item><dutyName>가 &amp; 병원</dutyName><dutyAddr>경기도 남양주시 봉현로 1</dutyAddr><hpid>A1100001</hpid><latitude>37.65</latitude><longitude>127.24</longitude></item>'],['getEmrrm','<item><hpid>A1100001</hpid><hvec>-3</hvec><dutyTel3>031-1</dutyTel3><hvidate>20261229220000</hvidate></item>']])
  const v=await (await ask('/er?at=37.64933,127.23573')).json();assert.equal(v.list[0].n,'가 & 병원');assert.ok(seen[0].includes('WGS84_LAT=37.65&WGS84_LON=127.24'))
  assert.deepEqual(await (await ask('/bed?id=A1100001&a='+encodeURIComponent('경기도 남양주시'))).json(),{n:0,t:'031-1',at:'20261229220000'})
  assert.equal(rows('<item><a><![CDATA[x]]></a></item>')[0].a,'x')
})
test('하루 횟수를 넘기면 429, 이상한 자리는 묻지 않는다',async t=>{
  net(t,[['',()=>new Response('LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR')]]);assert.equal((await ask('/ph?at=37.65,127.24')).status,429);assert.equal((await ask('/ph?at=1,2')).status,404)
})
test('주차장은 요금과 빈자리를 묶고, 빈자리를 안 주는 곳에는 적지 않는다',async t=>{
  net(t,[['PrkSttusInfo',{PrkSttusInfo:[{prk_center_id:'1',prk_plce_nm:'가 주차장',prk_plce_adres:'경기도 남양주시 1',prk_plce_entrc_la:'37.6',prk_plce_entrc_lo:'127.2',prk_cmprt_co:'50'},{prk_center_id:'2',prk_plce_nm:'자리 모름',prk_plce_entrc_la:'0',prk_plce_entrc_lo:'0'},{prk_center_id:'3',prk_plce_nm:'나',prk_plce_entrc_la:'37.61',prk_plce_entrc_lo:'127.21',prk_cmprt_co:'9'}]}],['PrkOprInfo',{PrkOprInfo:[{prk_center_id:'1',parking_chrge_bs_time:'30',parking_chrge_bs_chrg:'1000',parking_chrge_adit_unit_time:'10',parking_chrge_adit_unit_chrge:'300',parking_chrge_one_day_chrge:'9000'}]}],['PrkRealtime',{PrkRealtimeInfo:[{prk_center_id:'1',pkfc_ParkingLots_total:'50',pkfc_Available_ParkingLots_total:'7'}]}]])
  const v=await (await ask('/pk?g=41360')).json();assert.equal(v.list.length,2);assert.deepEqual(v.list[0],{n:'가 주차장',a:'경기도 남양주시 1',ll:[37.6,127.2],c:50,f:[30,1000],x:[10,300],day:9000,free:null,v:7});assert.ok(!('v' in v.list[1]));assert.equal((await ask('/pk?g=4136')).status,404)
})
test('미세먼지 등급은 받은 글자 그대로, 붐빔은 곳마다 날짜 차례로 묶는다',async t=>{
  const day=new Date(Date.now()+324e5).toISOString().slice(0,10),row=(c,at,g)=>({informCode:c,informData:day,dataTime:at,informGrade:g})
  net(t,[['InformCode=PM10',{response:{body:{items:[row('PM10',day+' 05시 발표','서울 : 보통'),row('PM10',day+' 17시 발표','서울 : 좋음,경기북부 : 나쁨')]}}}],['InformCode=PM25',{response:{body:{items:[row('PM25',day+' 17시 발표','서울 : 매우나쁨')]}}}],['tatsCnctr',{response:{body:{items:{item:[{tAtsNm:'공원',baseYmd:'20261231',cnctrRate:'40.4'},{tAtsNm:'공원',baseYmd:'20261230',cnctrRate:'99.6'}]}}}}]])
  const a=await (await ask('/air')).json();assert.deepEqual([a.pm10,a.pm25,a.at],[{서울:'좋음',경기북부:'나쁨'},{서울:'매우나쁨'},day+' 17시 발표'])
  assert.deepEqual((await (await ask('/cr?g=41360')).json()).list,[{n:'공원',d:[['20261230',100],['20261231',40]]}])
})
