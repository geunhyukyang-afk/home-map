// 105.776 전세와 월세의 작은 지도: 비어 있지 않고 아래 목록과 같은 계약을 찍는다. 창 정리.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),S=require('./_full.js')(),R=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8');
const at=(s,a,b)=>{const i=s.indexOf(a);A.ok(i>=0,a);return s.slice(i,s.indexOf(b,i))};
test('목록에 보이는 수만큼, 누르면 같은 계약이 열리는 번호로 찍는다',()=>{const p=at(R,'window.X_rentPins=','\nwindow.X_rentHot=');A.ok(p.includes('HOT.all?12:4'));A.ok(p.includes("id:'hot:'+k+':'+at+':'+i+':'+HOT.t"));A.ok(R.includes("data-rentone=\"hot:'+k+':'+esc(at)+':'+i+':'+t+'\""))});
test('지역이나 집 종류를 바꾸면 지도도 다시 찍는다',()=>{A.ok(R.includes("hotLoad('apt',hotDrawAll)")&&R.includes('window.X_estSet?.(s.value);hotDrawAll();'));A.ok(S.includes('window.X_hMiniRe=()=>'))});
test('고른 지역이 없으면 보던 동네의 시도부터 보인다',()=>{const f=new Function('estArea','dCenter','NAT','crowKm',at(S,'const rentSd=','\n')+';return rentSd()'),N={d:{'서울':{sg:{a:['성동구',1,37.55,127.04]}},'부산':{sg:{b:['해운대구',1,35.16,129.16]}}}},km=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*100;A.equal(f(()=>'',()=>({ll:[37.5,127]}),N,km),'서울');A.equal(f(()=>'부산',()=>({ll:[37.5,127]}),N,km),'부산');A.equal(f(()=>'',()=>null,N,km),'')});
test('보낼 것이 없으면 무엇을 해야 하는지 말한다',()=>A.ok(S.includes("any?'':'<b>보낼 것을 켜 주세요.</b> '")));
