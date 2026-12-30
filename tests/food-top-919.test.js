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
  const k={id:'kor',L:[1,2,3].map(shop)},m=make(new Map());A.ok(!/위 ·|점</.test(m.fkCards(h,k,[])));A.match(m.fkSay(h,[k]),/확인하고 있어요/);A.match(m.fkSay(h,[{...k,no:1}]),/확인하지 못했어요/);
  A.match(make(new Map([[K,{ids}]])).fkSay(h,[k]),/점수가 높은 집부터/);
});
test('첫 화면에서 매긴 열 곳은 목록에서도 앞에 오고, 음식 이름에는 순위를 붙이지 않는다',()=>{
  A.deepEqual(make(new Map()).fkFront([4,1,2].map(shop),['s1','s2']).map(x=>x.id),['s1','s2','s4']);A.ok(cut('function fkSet(','const FKFORK=').includes('fkFront('));
  const f=cut('function fkMainHTML(','function fkTopHTML(');A.ok(!f.includes("'위</i>")&&!f.includes('대표 음식</h2>'));
});
test('한 번에 다 묻지 않고, 막히면 풀린 뒤에 다시 묻는다',()=>{const f=cut('function fkRank(','const fkSaid=');A.match(f,/FKT\.length>=4/);A.match(f,/ShopRate\.rest\(\)/);A.match(f,/again\(rest\)/)});
