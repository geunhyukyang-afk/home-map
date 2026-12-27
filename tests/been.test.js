// 사진과 짜 둔 코스로 다녀온 곳 맞히기.
const {test}=require('node:test'),A=require('node:assert/strict');
const B=require('../app/been.js'),RH=require('../app/record-hub.js');
const at=s=>Date.parse(s+'+09:00'),P=[37.5444,127.0374],off=(m,e=0)=>[P[0]+m/111195,P[1]+e/88200];
// 사진 머리글을 손으로 짠다. le: 작은 자리 먼저, heic: 아이폰 원본 모양.
function photo({when='2026:12:26 13:10:00',zone='',ll=null,le=true,heic=false}={}){
 const b=Buffer.alloc(700),w16=(v,o)=>le?b.writeUInt16LE(v,o):b.writeUInt16BE(v,o),w32=(v,o)=>le?b.writeUInt32LE(v,o):b.writeUInt32BE(v,o);
 b.write(le?'II':'MM',0);w16(42,2);w32(8,4);
 const ent=(o,t,k,n,v)=>{w16(t,o);w16(k,o+2);w32(n,o+4);w32(v,o+8)};
 w16(2,8);ent(10,0x8769,4,1,60);ent(22,0x8825,4,1,120);
 w16(zone?2:1,60);ent(62,0x9003,2,20,300);b.write(when,300);if(zone){ent(74,0x9011,2,7,330);b.write(zone,330)}
 if(ll){w16(4,120);const R=(o,x)=>{x=Math.abs(x);const d=Math.floor(x),m=Math.floor((x-d)*60),s=Math.round(((x-d)*60-m)*60*1e4);[[d,1],[m,1],[s,1e4]].forEach(([n,q],i)=>{w32(n,o+i*8);w32(q,o+i*8+4)})};
  ent(122,1,2,2,0);b.write(ll[0]<0?'S':'N',130);ent(134,2,5,3,400);R(400,ll[0]);ent(146,3,2,2,0);b.write(ll[1]<0?'W':'E',154);ent(158,4,5,3,440);R(440,ll[1])}
 const body=Buffer.concat([Buffer.from('Exif\0\0'),b]);let out;
 if(heic)out=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypheic'),Buffer.alloc(90),body]);
 else{const h=Buffer.from([0xFF,0xD8,0xFF,0xE0,0,4,0,0,0xFF,0xE1,0,0]);h.writeUInt16BE(body.length+2,10);out=Buffer.concat([h,body,Buffer.from([0xFF,0xD9])])}
 return new Uint8Array(out).buffer
}
test('사진에서 찍은 때와 자리를 읽는다',()=>{
 for(const o of [{},{le:false},{heic:true}]){const r=B.readExif(photo({...o,ll:P}));A.equal(r.at,at('2026-12-26T13:10:00'));A.ok(B.meters(r.ll,P)<1)}
 A.equal(B.readExif(photo({zone:'+00:00'})).at,Date.parse('2026-12-26T13:10:00Z'));
 A.ok(B.readExif(photo({ll:[-33.9,-70.6]})).ll.every(x=>x<0));
});
test('자리가 가려졌거나 망가진 사진에서 지어내지 않는다',()=>{
 A.equal(B.readExif(photo()).ll,null);A.equal(B.readExif(photo({ll:[0,0]})).ll,null);
 A.deepEqual(B.readExif(photo({when:'0000:00:00 00:00:00'})),{at:null,ll:null});
 const whole=new Uint8Array(photo({ll:P}));for(let n=0;n<whole.length;n+=7)B.readExif(whole.slice(0,n).buffer);
 A.deepEqual(B.readExif(new ArrayBuffer(0)),{at:null,ll:null});
});
test('원본 파일에서 읽고, 못 읽은 사진도 빼지 않는다',async()=>{
 const L=await B.readShots([new Blob([photo({ll:P})]),new Blob(['글'])]);
 A.equal(L.length,2);A.ok(L[0].at&&L[0].ll);A.deepEqual(L[1],{i:1,at:null,ll:null});
});
const S=(i,t,ll=null)=>({i,at:at('2026-12-26T'+t+':00'),ll});
test('자리가 있으면 자리로, 없으면 때로 들른 곳을 나눈다',()=>{
 A.deepEqual(B.groupStops([S(2,'15:00',off(800)),S(0,'12:00',P),S(1,'14:30',off(20))]).map(x=>x.shots),[[0,1],[2]]);
 A.deepEqual(B.groupStops([S(0,'12:00'),S(1,'12:30'),S(2,'14:00')]).map(x=>x.shots),[[0,1],[2]]);
});
test('자정을 넘긴 데이트는 하루로 보고, 때를 모르는 사진은 따로 둔다',()=>{
 const r=B.groupDays([S(0,'23:00'),{i:1,at:at('2026-12-27T01:00:00'),ll:null},{i:2,at:at('2026-12-27T12:00:00'),ll:null},{i:3,at:null,ll:null}]);
 A.deepEqual(r.days.map(x=>x.day),['2026-12-26','2026-12-27']);A.deepEqual(r.loose,[3]);
});
const near=(id,m,group='food',e=0)=>{const [lat,lng]=off(m,e);return {id:String(id),name:'가게'+id,lat,lng,group}},stop={from:at('2026-12-26T12:30:00'),to:0,ll:P,shots:[0]};
test('하나가 뚜렷할 때만 하나로 묻고, 비슷하면 고르게 한다',()=>{
 A.equal(B.guess(stop,{near:[near(101,10),near(102,80)]}).how,'sure');
 const p=B.guess(stop,{near:[near(101,10),near(102,14),near(103,18),near(104,22)]});A.equal(p.how,'pick');A.equal(p.list.length,3);
 A.equal(B.guess(stop,{near:[near(101,90)]}).how,'pick');A.equal(B.guess(stop,{near:[near(101,400)]}).how,'open');
 A.equal(B.guess(stop,{near:[near(101,10),near(102,14)],known:['102']}).list[0].id,'102');
});
test('숙소, 집과 직장 둘레, 깊은 밤, 나라 밖은 묻지 않는다',()=>{
 A.equal(B.guess(stop,{near:[near(101,5,'stay'),near(102,5,'etc')]}).how,'open');
 A.equal(B.mayLook(stop,[off(200)]),false);A.equal(B.mayLook(stop,[off(500)]),true);
 A.equal(B.mayLook({...stop,from:at('2026-12-26T02:00:00')}),false);A.equal(B.mayLook({...stop,ll:[48.8,2.3]}),false);A.equal(B.mayLook({...stop,ll:null}),false);
});
test('카카오에 가는 자리는 뭉개고, 그래도 둘레의 가게를 놓치지 않는다',()=>{
 for(let i=0;i<200;i++){const p=[37.4+i*.00137,126.9+i*.00091],s=B.sendPoint(p);A.ok(s.every(x=>/^\d+(\.\d{1,4})?$/.test(String(x))));A.ok(B.meters(p,s)<=40)}
 A.ok(B.RADIUS>=160);
});
const plan=[{c:'food',id:'201',name:'밥집',tm:'12:00'},{c:'cafe',id:'202',name:'찻집',tm:'14:00'},{c:'date',id:'203',name:'숲',tm:'16:00'}];
test('자리가 없는 사진은 코스의 시각과 차례로 맞춘다',()=>{
 A.deepEqual(B.matchPlan(plan,B.groupStops([S(0,'12:20'),S(1,'16:10')])),[0,2]);
 const bare=plan.map(({tm,...p})=>p);A.deepEqual(B.matchPlan(bare,B.groupStops([S(0,'12:00'),S(1,'14:00'),S(2,'16:00')])),[0,1,2]);
 A.deepEqual(B.matchPlan(bare,B.groupStops([S(0,'12:00'),S(1,'14:00')])),[-1,-1]);
});
test('자리가 있으면 코스보다 자리를 믿는다',()=>{
 const L=plan.map((p,i)=>({...p,lat:off(i*1000)[0],lng:P[1]}));
 A.deepEqual(B.matchPlan(L,B.groupStops([S(0,'12:00',off(1010)),S(1,'14:00',off(5000))])),[1,-1]);
});
test('코스는 모두 남고, 코스에 없던 곳은 시간 차례에 끼운다',()=>{
 const R=B.planRows(plan,B.groupStops([S(0,'12:00'),S(1,'20:30')]));
 A.deepEqual(R.map(r=>[r.step?.id||'',r.stop?.shots[0]??'']),[['201',0],['202',''],['203',''],['',1]]);
 const bare=plan.map(({tm,...p})=>p);A.deepEqual(B.planRows(bare,B.groupStops([S(0,'12:00')])).map(r=>r.step?.id||''),['201','202','203','']);
});
test('남기는 값에 이름, 주소, 사진 속 자리, 때가 없다',()=>{
 const rows=[{ok:{c:'food',id:'101',name:'가게',lat:1,lng:2,addr:'주소',loc:true},shots:[0]},{ok:{c:'own',w:' 강변 '},shots:[]},{ok:null,shots:[1]},{ok:null,shots:[]}];
 const on=B.toStops(rows);A.deepEqual(on.stops,[{k:'food',p:'101',n:'',t:'',g:[0],h:true},{k:'own',p:'',n:'강변',t:'',g:[]},{k:'own',p:'',n:'',t:'',g:[1]}]);A.deepEqual(on.mine,[]);
 A.equal(RH.stopsOf(on).length,3);
});
test('사진 속 자리로 찾은 곳은 share를 끄면 상대에게 갈 값에 없다',()=>{
 const r=B.toStops([{ok:{c:'food',id:'101',loc:true},shots:[0]},{ok:{c:'cafe',id:'202'},shots:[1]}],{share:false});
 A.ok(!JSON.stringify(r.stops).includes('101'));A.deepEqual(r.mine,[{i:0,k:'food',p:'101'}]);A.equal(r.stops[1].p,'202');
});
test('사진 속에 때가 없으면 파일 이름의 날짜를 쓰고, 아닌 숫자는 날짜로 보지 않는다',async()=>{
 const N=Date.parse('2026-12-27T12:00:00+09:00'),day=n=>{const t=B.nameTime(n,N);return t&&new Date(t+9*3600000).toISOString().slice(0,16)};
 for(const [n,v] of [['20231225_131000.jpg','2023-12-25T13:10'],['IMG_20231225_131000.jpg','2023-12-25T13:10'],['KakaoTalk_20231225_131000123.jpg','2023-12-25T13:10'],['KakaoTalk_20231225_131000123_01.jpg','2023-12-25T13:10'],['Screenshot_20231225-131000.png','2023-12-25T13:10'],['KakaoTalk_Photo_2023-12-25-13-10-00 001.jpeg','2023-12-25T13:10'],['IMG-20231225-WA0001.jpg','2023-12-25T12:00'],['1703477400000.jpg','2023-12-25T13:10'],['IMG_1234.JPG',null],['1000012345.jpg',null],['20231345.jpg',null],['20230231.jpg',null],['20991225.jpg',null],['image.jpg',null]])A.equal(day(n),v,n);
 const [x]=await B.readShots([Object.assign(new Blob(['글']),{name:'20231225_131000.jpg'})]);A.equal(x.by,'name');A.ok(x.at);
});
test('지난 사진 천 장을 날마다 묶고, 다닌 곳과 몇 해 전 오늘을 센다',async()=>{
 const T=at('2026-12-26T12:00:00'),L=Array.from({length:1000},(_,i)=>({i,at:T-Math.floor(i/4)*3*86400000,ll:i%2?null:off((i%40)*500)}));L.push({i:1000,at:null,ll:null},{i:1001,at:at('2023-12-27T12:00:00'),ll:P});
 const t=performance.now(),r=B.past(L,{today:'2026-12-27'});A.ok(performance.now()-t<1000);
 A.equal(r.photos,1002);A.equal(r.days.length,251);A.ok(r.days[0].day>r.days[1].day);A.equal(r.spots.length,20);A.deepEqual(r.loose,[1000]);A.deepEqual(r.ago,{day:'2024-12-27',years:2});
 A.equal(B.past(L,{avoid:[P]}).spots.length,19);
 let n=0;await B.readShots(Array.from({length:30},()=>new Blob(['글'])),{tick:x=>n=x});A.equal(n,30);
});
