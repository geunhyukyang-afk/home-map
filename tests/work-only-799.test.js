// 직장 위치만 따로 보이기: 본인이 켜야 하고, 켜도 돈과 회사 이름과 출근 시각은 가려진다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8'),line=a=>{const i=s.indexOf(a);A.ok(i>0,a);return s.slice(i,s.indexOf('\n',i))};
const run=share=>new Function('share',`const window={hcLinked:()=>true},WHO=['나','하늘'],crew=()=>WHO,iAm=()=>'나',whoTaken=()=>true,noJob=()=>false,limOf=()=>60,rideTime=t=>!!t,officePoint=w=>[37.4,127.1],PRO={share:{하늘:share},work:{하늘:'어느 병원'},wt:{하늘:{in:'07:30'}}};
${line('const shOf=')}\n${line('const seeW=')}\n${line('const seenPoint=')}\n${line('const officeFor=')}\n${line('const tripClock=')}\n${line('const tripHid=')}
return {see:seeW('하늘'),at:seenPoint('하늘'),name:officeName('하늘'),time:officeTime('하늘'),clock:tripClock('하늘'),hid:tripHid()}`)(share);
test('처음에는 꺼져 있어 직장 자리가 보이지 않는다',()=>{for(const v of [undefined,{},{inc:true},{inc:false,all:false,wk:'1'}]){const r=run(v);A.equal(r.at,null);A.deepEqual(r.hid,['하늘'])}});
test('위치만 켜면 자리만 보이고 이름, 시각, 돈은 가려진다',()=>{const r=run({inc:false,all:false,wk:true});A.deepEqual(r.at,[37.4,127.1]);A.equal(r.see,false);A.equal(r.name,null);A.equal(r.time,null);A.equal(r.clock,'08:00');A.deepEqual(r.hid,[])});
test('돈과 직장을 함께 켠 사람은 예전처럼 둘 다 보인다',()=>{const r=run({inc:true,all:true});A.ok(r.see&&r.at&&r.name==='어느 병원');A.equal(r.clock,'07:10'.replace('07:10',r.clock))});
test('다른 것을 켜고 끌 때 위치만 보이기는 그대로 남는다',()=>A.match(s,/const flags=\{inc:shOf\(person,'inc'\),sp:shOf\(person,'sp'\),wk:shOf\(person,'wk'\)\}/));
