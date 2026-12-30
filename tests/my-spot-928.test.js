require('./_page');
// 나만의 맛집: 승인 전에는 남에게 나가지 않는지, 저장하면 안 되는 값이 없는지 본다. 서버 규칙은 tools/rules-sim/run.js가 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const M=require('../app/my-spot.js'),R=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),core=R('app/priv/core.js');
const v={n:' 달빛  포차 ',k:'술집',s:'골목 안쪽이에요',ll:[37.544612345,127.056],moved:true};
test('켜고 끄는 자리는 하나이고, 끄거나 로그인 전이면 아무것도 부르지 않는다',()=>{
 A.equal(typeof M.ON,'boolean');A.match(core,/const msOn=\(\)=>!!window\.MySpot\?\.ON&&!!me&&!window\.hcGuest\?\.\(\)/);A.match(core,/msRow=\(\)=>msV\(\)\?\.row\(\)\|\|''/);A.match(core,/msAdd=\(\)=>msOn\(\)\?/);
 A.ok(R('app/index.html').includes('src="my-spot.js"')&&R('app/sw.js').includes("'my-spot.js'")&&R('app/admin/index.html').includes('../my-spot.js'));
});
test('담는 것은 적은 이름, 종류, 한마디, 찍은 자리뿐이다',()=>{
 A.deepEqual(M.clean({...v,addr:'서울',id:'123',phone:'02'}),{n:'달빛 포차',k:'술집',s:'골목 안쪽이에요',ll:[37.54461,127.056]});
 for(const o of [{n:'가'},{k:'없는 종류'},{ll:[35.6,139.7]},{ll:null},{ll:['x',1]}])A.equal(M.clean({...v,...o}),null);
});
test('모자란 칸을 차례로 알려 준다',()=>{
 A.equal(M.wrong(v),null);for(const [o,k] of [[{n:''},'n'],[{n:'가게 010-1234-5678'},'n'],[{moved:false},'ll'],[{ll:[35.6,139.7]},'ll'],[{k:''},'k'],[{s:'https://a.kr'},'s'],[{s:'인스타 @abc'},'s']])A.equal(M.wrong({...v,...o})?.[0],k)
});
test('승인된 것만 둘레와 이름으로 찾고, 올린 사람은 실리지 않는다',async()=>{
 let n=0;const L={a:{...M.clean(v),at:1},b:{...M.clean({...v,n:'먼 카페',k:'카페',ll:[37.6,127.056]})},bad:{n:'x'}},r=M.reader(async p=>{n++;A.equal(p,'pub/myspots');return{L}}),N=await r.near([37.5446,127.056],1000);
 A.deepEqual(N.map(x=>[x.id,x.name,x.group,x.cat,x.base,x.spot]),[['sa','달빛 포차','food','음식점 > 술집',true,true]]);A.equal((await r.near([37.5446,127.056],9000,'cafe'))[0].name,'먼 카페');
 A.equal((await r.find('달빛포차',[37.5,127])).length,1);A.equal((await r.find('달',[37.5,127])).length,0);A.equal(n,1,'앱을 연 동안 한 번만 받는다');
 A.deepEqual(await M.reader(async()=>{throw Error('x')}).near([37,127],1000),[],'못 받으면 빈 줄');
});
test('올릴 때는 늘 기다리는 상태이고, 상태 말이 맞다',async()=>{
 const set=[],fdb={doc:p=>({set:async x=>set.push([p,x])}),collection:()=>{const q={where:()=>q,get:async()=>({docs:[]})};return q}};await M.member(fdb,()=>({uid:'u'})).send(v);
 A.match(set[0][0],/^reports\//);A.deepEqual(Object.keys(set[0][1]).sort(),['at','kind','spot','st','uid']);A.equal(set[0][1].st,'wait');A.ok(!('text' in set[0][1]),'문의 목록에 섞이지 않는다');
 A.equal(M.state({id:'a',st:'wait'}),'wait');A.equal(M.state({id:'a',st:'wait',ok:1}),'wait','스스로 적은 값은 보지 않는다');A.equal(M.state({id:'a',st:'done',no:true}),'no');A.equal(M.state({id:'a',st:'done'}),'ok');A.equal(M.state({id:'a',st:'done'},new Set(['a'])),'off');
 await A.rejects(M.member(fdb,()=>null).send(v),/session/);
});
test('화면은 회원 등록이라고 밝히고, 공공 자료 출처와 섞지 않는다',()=>{
 A.ok(core.includes('맛집 전체 순위</button></div>\'+msRow()+'),'맛집 첫 화면에서 바로 보인다');
 A.ok(core.includes("x.spot?'회원 등록'")&&core.includes("x.spot?msV()?.note(x)")&&core.includes('x.base&&!x.spot'));A.ok(core.includes('ShopBase.fresh(B0,M)'));
});
test('켜져 있으면 개인정보 안내 두 곳에 적혀 있고, 바뀐 안내에 동의한 사람만 새로 올린다',()=>{
 const js=R('app/core.js'),L='나만의 맛집을 등록하는 경우: 가게 이름, 핀으로 맞춘 가게 위치, 음식 종류, 한마디. 승인 전에는 본인과 관리자만 보고';
 if(M.ON)for(const s of [js,R('app/privacy.html')])A.equal(s.split(L).length,2);
 const [,now,old]=js.match(/const AGV='([^']+)',AGOLD=(\[[^\]]+\])/),O=JSON.parse(old.replace(/'/g,'"'));A.ok(now>='2026-12-30-1'&&!O.includes(now)&&O.includes('2026-12-29-2'));
 A.ok(js.includes('agreed:()=>!!ME&&answers?.uid===ME.uid&&answers.a.ver===AGV'));A.match(R('app/my-spot.js'),/'msnew' in D\)\{[\s\S]{0,120}if\(sv\.agreed\?\.\(\)===false\)/);
});
