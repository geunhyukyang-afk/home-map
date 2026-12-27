// 105.653 검색 결과와 단지 창: 같은 넓이의 최근 전세와 월세를 매매 값과 나란히 보인다.
const {test}=require('node:test'),A=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),guide=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const pairFn=db=>{const w={};new Function('window','TYPE','pick',cut(guide,'window.X_rentPair=','\n};')+'\n};')(w,{},async(k,t,c,ref,ar)=>db[k]||null);return w.X_rentPair};
const a={sg:'11680',identity:'0123456789abcdef00',ty:'아파트'};
test('같은 넓이의 계약만 짝으로 준다',async()=>{
 const f=pairFn({jeon:{ar:84.9,last:['26.12.01',3,60000]},wol:{ar:59.9,last:['26.12.02',5,10000,80]}});
 A.deepEqual(await f(a,84.43),{jeon:{at:'26.12.01',P:60000},wol:null});
});
test('자료를 못 받으면 없다고 하지 않고 오류로 알린다',async()=>{const w={};new Function('window','pick',cut(guide,'window.X_rentPair=','\n};')+'\n};')(w,async()=>{throw 0});await A.rejects(w.X_rentPair(a,84))});
const view=new Function('kr','day4','esc',cut(html,'const pairWol=v=>','function pairOf(')+';return {pairRow,pairBox}')(n=>n+'만',d=>d,s=>s);
test('없는 것과 못 받은 것을 다르게 적는다',()=>{
 A.equal(view.pairRow({st:'ok'}),'최근 전월세 신고 없음');A.equal(view.pairRow({st:'fail'}),'전월세 자료를 받지 못했어요');
 A.match(view.pairBox({st:'ok',jeon:{at:'26.12.01',P:60000}},'k'),/전세<\/span><b>60000만<\/b><small>26\.12\.01 계약.*신고 없음/);
});
test('단지 값은 화면에서 가장 큰 글자다',()=>A.match(html,/\.dealWon>b[^{]*\{font-size:28px!important/));
