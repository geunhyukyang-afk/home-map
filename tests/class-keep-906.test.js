// 부동산 셈: 화면만 오갈 때는 하던 셈으로 바로 보이고, 뒤에서 다시 셈해 달라졌을 때만 다시 그린다. 그 밖에는 새로 셈한다.
const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const s=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);A.ok(i>0&&j>i,a);return s.slice(i,j)};
const wait=ms=>new Promise(z=>setTimeout(z,ms));
const make=()=>{const c=vm.createContext({window:{},setTimeout:(f,t)=>setTimeout(f,Math.min(t,5)),performance,PRO:{},me:'u',planToday:()=>'2026-12-30',tab:'apt',onDate:()=>false,MERGED:0,n:0,draws:0,rate:1,Map,JSON,batch:f=>f(),hcStill:()=>Promise.resolve(),APT:Array.from({length:40},(_,i)=>({id:'a'+i,v:i})),Object,Array});
 vm.runInContext('const rqDraw=()=>{draws++};const aClass=a=>{n++;return {p:a.v*rate}};'+cut('let ACM=new Map()','// 새로 온 단지가 많으면')+cut('let AKEEP=null,NAVR=0','// 역까지 걷는 시간처럼')+';this.go=(f)=>f({aAll,akStale,akDrop,nav:x=>{NAVR+=x},stale:()=>ACMS})',c);return c};
test('화면을 오갈 때는 하던 셈을 쓰고, 달라진 것이 없으면 다시 그리지 않는다',async()=>{
 const c=make();c.go(x=>{x.aAll(c.APT)});A.equal(c.n,40);c.go(x=>{x.akStale();x.nav(1);x.aAll(c.APT);x.nav(-1)});A.equal(c.n,40);await wait(80);A.equal(c.n,80);A.equal(c.draws,0);c.go(x=>A.equal(x.stale(),0))});
test('그사이 조건이 달라졌으면 뒤에서 새로 셈해 다시 그린다',async()=>{
 const c=make();c.go(x=>x.aAll(c.APT));c.rate=2;let first;c.go(x=>{x.akStale();x.nav(1);first=x.aAll(c.APT)[3].c.p;x.nav(-1)});A.equal(first,3);await wait(80);A.equal(c.draws,1);c.go(x=>{x.nav(1);A.equal(x.aAll(c.APT)[3].c.p,6);x.nav(-1)})});
test('화면을 오가는 것이 아니면 그 자리에서 새로 셈한다',()=>{
 const c=make();c.go(x=>x.aAll(c.APT));c.rate=2;c.go(x=>{x.akStale();A.equal(x.aAll(c.APT)[3].c.p,6)})});
test('적은 값이 바뀌면 전처럼 셈을 모두 버린다',()=>A.match(s,/for\(const n of \['input','change','submit'\]\)document\.addEventListener\(n,akDrop,true\)/));
test('조건에 맞는 집을 셀 때 내 돈과 빚은 한 번만 구한다',()=>A.match(s,/const filterResult=d=>batch\(\(\)=>filterCount\(d\)\)/));
