// 맛집 첫 화면: 순위는 음식이 아니라 가게에 붙고, 점수 높은 집부터 보인다. 목록의 순위와 어긋나지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv','core.js'),'utf8');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const h={ll:[37.5,127]},K='fk37.500,127.000|kor',shop=i=>({id:'s'+i,name:'가게'+i,dist:i});
const make=RKS=>new Function('RKS','window','esc','fkName','FKFORK','RH','DateMedia',cut('const fkSort=','function fkSet(')+cut('const fkCard=','// 맛집 첫 화면.')+';return {fkFront,fkRow10,fkCards,fkSay}')(RKS,{},String,()=>'한식','',{fmtDist:d=>d+'m'},{});
const ids=Object.assign(['s3','s1','s2'],{known:2,pt:{s3:65,s1:52}});
test('순위가 나오면 점수순으로 놓고 가게에 순위와 점수를 함께 적는다',()=>{
  const k={id:'kor',L:[1,2,3].map(shop)},t=make(new Map([[K,{ids}]])).fkCards(h,k,[]);
  A.deepEqual([...t.matchAll(/data-fkc="(\w+)"/g)].map(m=>m[1]),['s3','s1','s2']);A.deepEqual([...t.matchAll(/class="fkPt">([^<]*)</g)].map(m=>m[1]),['1위 · 65점','2위 · 52점','']);A.ok(t.includes('가게3, 1위 65점, 한식 목록에서 보기'));
});
test('점수를 매기기 전에는 순위도 점수순이라는 말도 적지 않는다',()=>{
  const k={id:'kor',L:[1,2,3].map(shop)},m=make(new Map());A.ok(!/위 ·|점<|가게/.test(m.fkCards(h,k,[])),'빈 칸만');A.match(m.fkSay(h,[k]),/확인하고 있어요/);A.match(m.fkSay(h,[{...k,late:1}]),/확인하지 못했어요/);
  A.match(make(new Map([[K,{ids}]])).fkSay(h,[k]),/점수가 높은 집부터/);
  A.match(make(new Map([[K,{ids}]])).fkSay(h,[k,{id:'meat',L:[],late:1}]),/^순위가 붙은 음식은/);
});
test('첫 화면에서 매긴 열 곳은 목록에서도 앞에 오고, 음식 이름에는 순위를 붙이지 않는다',()=>{
  A.deepEqual(make(new Map()).fkFront([4,1,2].map(shop),['s1','s2']).map(x=>x.id),['s1','s2','s4']);A.ok(cut('function fkSet(','const FKFORK=').includes('fkFront('));
  const f=cut('function fkMainHTML(','function fkTopHTML(');A.ok(!f.includes("'위</i>")&&!f.includes('대표 음식</h2>'));
});
test('순위가 늦으면 순위 없이 보이고, 뒤늦게 나와도 보는 동안 차례를 바꾸지 않는다',()=>{
  const k={id:'kor',L:[1,2,3].map(shop),ten:['s1','s2','s3'],late:1},m=make(new Map([[K,{ids}]])),at=t=>[...t.matchAll(/data-fkc="(\w+)"/g)].map(x=>x[1]);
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
