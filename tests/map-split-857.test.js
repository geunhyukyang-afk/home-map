// 지도마다 나와도 되는 것. 부동산 지도에는 집과 생활 시설만, 데이트 지도에는 다닐 곳만 둔다. 섞이면 여기서 걸린다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),core=R('priv/core.js'),RH=require('../app/record-hub.js');
const cut=(a,b)=>{const i=core.indexOf(a);A.ok(i>=0,a);const j=core.indexOf(b,i+a.length);A.ok(j>i,b);return core.slice(i,j)};
const FOOD=/맛집|카페|음식|술집|디저트|놀 곳|가볼 곳|숙소|헤어/,HOME=/아파트|오피스텔|중개|매물|빌라(?!.*풀)/;
const poi=vm.runInNewContext(cut('const POI={',';\n').replace('const POI=','(')+')');
test('부동산 지도의 단추와 주변 시설에는 맛집과 카페가 없다',()=>{
  const pick=cut('const mapPick=','\n};'),box=cut('const mapBox=','rhMapNoteHTML()+'),names=Object.values(poi).map(x=>x[0]);
  for(const s of [pick,box])A.ok(!FOOD.test(s)&&!s.includes('data-rhntab="near"')&&!s.includes('data-rhncat'));
  A.deepEqual(names,['지하철','버스','학교','마트','병원','공원','편의점','중개사','개발']);A.ok(!FOOD.test(names.join()))});
test('부동산 지도의 하트는 집을 본 기록뿐이다',()=>{
  const c={comments:[],RHCUSTOM:[],RH,rhOf:()=>[{id:'a',fd:'food',ll:[1,2]},{id:'b',fd:'cafe',ll:[1,2]},{id:'c',fd:'apt',ll:[1,2]},{id:'d',fd:'apt'}],rhCoords:x=>x.ll||null,rhIsHome:x=>RH.kindOfFolder(RH.bucketOf(x,[]),[])==='home'};
  vm.createContext(c);vm.runInContext(cut('const homeRecs=','function RHMAPPINS_ON')+';this.L=homeRecs().map(x=>x.id)',c);A.deepEqual([...c.L],['c']);
  A.ok(cut('const drawRecs=','const covers=').includes('of homeRecs()'));A.ok(cut("if(t.dataset.rhmap!=null)","RHFOCUS=c.id").includes('if(!rhIsHome(c)){recSee(c);return}'))});
test('데이트 지도의 갈래와 하트에는 집과 중개사가 없다',()=>{
  const all=[...RH.NEAR_CATS,...RH.NEAR_MORE];for(const x of all)if(x.id!=='pool')A.ok(!HOME.test(x.name)&&x.code!=='AG2',x.name);
  A.ok(cut('const recItems=','return RECC.v};').includes('if(rhIsHome(c)'))});
test('지도 보기에서 켠 것은 두 지도가 따로 기억한다',()=>{A.ok(/KEEP\[side\]=\{\.\.\.S\}/.test(R('map-more.js')))});
