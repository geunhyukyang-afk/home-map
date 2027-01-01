// 맛집 첫 화면: 순위는 음식이 아니라 가게에 붙고, 점수 높은 집부터 보인다. 목록의 순위와 어긋나지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv','core.js'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const h={ll:[37.5,127]},K='fk37.500,127.000|kor',shop=i=>({id:'s'+i,name:'가게'+i,dist:i,cat:'음식점 > 한식'});
const V={K:[]},OWN=cut('const FKN=','let FKP=')+cut('const FKFIT=','const fkPics=');
const make=RKS=>new Function('RKS','window','esc','fkName','FKFORK','RH','DateMedia','fkOf','fkPics','dKind','const fkArt=()=>"";'+OWN+cut('const fkSort=','function fkSet(')+cut('const fkSay1=','// ── 우리의 맛집 ──')+';return {fkFront,fkRow10,fkCards,fkSay}')(RKS,{},String,()=>'한식','',{fmtDist:d=>d+'m'},{},()=>V,()=>[],()=>'한식');
const put=(...K)=>{V.K=K;return K[0]};
const ids=Object.assign(['s3','s1','s2'],{known:2,pt:{s3:65,s1:52}});
test('순위가 나오면 점수순으로 놓고 가게에 순위와 점수를 함께 적는다',()=>{
  const k=put({id:'kor',L:[1,2,3].map(shop)}),t=make(new Map([[K,{ids}]])).fkCards(h,k,[]);
  A.deepEqual([...t.matchAll(/data-fkc="(\w+)"/g)].map(m=>m[1]),['s3','s1','s2']);A.deepEqual([...t.matchAll(/class="fkPt">([^<]*)</g)].map(m=>m[1]),['1위 · 65점','2위 · 52점','']);A.ok(t.includes('가게3, 1위 65점, 한식 목록에서 보기'));
});
test('점수를 매기기 전에는 순위도 점수순이라는 말도 적지 않는다',()=>{
  const k=put({id:'kor',L:[1,2,3].map(shop)}),m=make(new Map());A.ok(!/위 ·|점<|가게/.test(m.fkCards(h,k,[])),'빈 칸만');A.match(m.fkSay(h,[k]),/확인하고 있어요/);A.match(m.fkSay(h,[{...k,late:1}]),/확인하지 못했어요/);
  A.match(make(new Map([[K,{ids}]])).fkSay(h,[k]),/점수가 높은 집부터/);
  A.match(make(new Map([[K,{ids}]])).fkSay(h,[k,{id:'meat',L:[],late:1}]),/^순위가 붙은 음식은/);
});
test('첫 화면에서 매긴 열 곳은 목록에서도 앞에 오고, 음식 이름에는 순위를 붙이지 않는다',()=>{
  A.deepEqual(make(new Map()).fkFront([4,1,2].map(shop),['s1','s2']).map(x=>x.id),['s1','s2','s4']);A.ok(cut('function fkSet(','const FKFORK=').includes('fkFront('));
  const f=cut('function fkMainHTML(','function fkTopHTML(');A.ok(!f.includes("'위</i>")&&!f.includes('대표 음식</h2>'));
});
test('순위가 늦으면 순위 없이 보이고, 뒤늦게 나와도 보는 동안 차례를 바꾸지 않는다',()=>{
  const k=put({id:'kor',L:[1,2,3].map(shop),ten:['s1','s2','s3'],late:1}),m=make(new Map([[K,{ids}]])),at=t=>[...t.matchAll(/data-fkc="(\w+)"/g)].map(x=>x[1]);
  A.deepEqual(at(m.fkCards(h,k,[])),['s1','s2','s3']);A.ok(!/위 ·/.test(m.fkCards(h,k,[])));k.late=0;A.deepEqual(at(m.fkCards(h,k,[])),['s3','s1','s2']);
  const f=cut('function rkSort(','function dRankHTML(');A.match(f,/if\(ids&&v\.slow\)\{v\.late=ids;return\}/);
});
test('여러 가게는 다섯 곳씩 묶어 묻고, 옛 서버면 한 곳씩 묻고, 한도에 걸리면 쉰다',async()=>{
  const src=fs.readFileSync(path.join(__dirname,'..','app','shop-rate.js'),'utf8'),L=Array.from({length:10},(_,i)=>({id:'s'+i,name:'온도'+i,jb:'성수'})),v=i=>({n:20,ad:0,good:8,bad:0,rate:4+i/10,say:{}});
  const go=async mode=>{const U=[],root={ShopPhotos:{RELAY:'https://r.test',END:Infinity,areas:()=>['성수']},fetch:async u=>{U.push(u);const p=new URL(u);if(p.pathname==='/rates'){if(mode==='old')return {ok:false,status:404};if(mode==='full')return {ok:false,status:429};return {ok:true,json:async()=>p.searchParams.getAll('n').map(n=>v(+n.slice(2)))}}return {ok:true,json:async()=>v(+p.searchParams.get('n').slice(2))}}};
    const m={exports:{}};new Function('module','window','globalThis',src)(m,root,root);const S=root.ShopRate||m.exports;return {R:await S.rank(L),U,S}};
  const a=await go('new');A.equal(a.U.length,2);A.equal(a.R[0],'s9');A.equal(a.R.known,10);
  const b=await go('old');A.deepEqual([...b.R],[...a.R]);const c=await go('full');A.equal(c.R,null);A.ok(c.S.rest()>0);
});
test('서버 한도를 넘기지 않고, 받은 점수를 기기에 저장하지 않는다',()=>{const f=cut('function fkRank(','function fkPut(');A.match(f,/FKT\.length>=12/);A.match(f,/ShopRate\.rest\(\)/);A.ok(!/localStorage|indexedDB|setItem|hcSave/.test(f+cut('function fkLoad(','function fkDeep(')))});

test('첫 화면에서 한 가게는 가장 좁은 갈래의 음식 한 곳에만 나온다',()=>{
  const f=new Function('fkSort','fkPics',OWN+';return {fkBest,fkOwn,fkTop,fkTen,fkSix}')(L=>L,()=>[]),S=['kor','chicken','meat','west','jp','pub'],B=c=>f.fkBest(S,'음식점 > '+c);
  for(const [c,id] of [['한식 > 육류,고기 > 갈비','meat'],['한식','kor'],['한식 > 육류,고기 > 닭요리','meat'],['치킨','chicken'],['술집 > 일본식주점','pub'],['일식 > 돈까스,우동','jp'],['양식 > 피자','west'],['한식 > 국밥','kor']])A.equal(B(c),id,c);
  A.equal(f.fkBest([...S,'soup'],'음식점 > 한식 > 국밥'),'soup');A.equal(f.fkBest(['kor','chicken'],'음식점 > 한식 > 육류,고기 > 닭요리'),'kor');
  const x=(id,cat)=>({id,cat:'음식점 > '+cat}),G=x('갈비집','한식 > 육류,고기 > 갈비'),kor={id:'kor',L:[G,...'가나다라'.split('').map(c=>x(c,'한식'))],all:1},meat={id:'meat',L:[G,x('고기1','한식 > 육류,고기'),x('고기2','한식 > 육류,고기')],all:1},v={K:[kor,meat]};
  A.deepEqual(f.fkOwn(v,kor).map(x=>x.id),['가','나','다','라']);A.equal(f.fkOwn(v,meat).length,3);const T=f.fkTen({},v,kor);A.ok(!T.includes('갈비집'));A.equal(kor.L.length,5,'들어간 목록에는 그대로 있다');
  const thin={K:[{id:'kor',L:[G,x('가','한식')],all:1},meat]};A.deepEqual(f.fkTop(thin).map(k=>k.id),['meat'],'남은 곳이 적은 줄은 아래 단추로');
  A.ok(cut('function fkMainHTML(','function fkTopHTML(').includes('rest=K.filter(k=>!top.includes(k))'));
});
