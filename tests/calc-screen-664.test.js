// 계산기: 필요한 내 돈과 매달 갚을 돈을 나란히 크게. 혜택: 묶음 이름과 같은 '확인 필요'를 줄마다 되풀이하지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
test('계산 답에 두 값과 금리, 총 이자, 부족한 돈이 모두 있다',()=>{
  const q=new Function('kr','esc','myM','noBorrowing','incSum','payTest',cut('function qHTML(','let MP=')+'return qHTML')(n=>n+'만',x=>x,()=>'내 돈',()=>false,()=>1,()=>'')
  ,o={need:20000,ok:true,gap:0,amt:36000,pay:197,int:35093,r:5.2,bs:'30년 고정',n:'보금자리론'},h=q({best:o,others:[],no:[],lab:['매달 갚을 돈','총 이자 30년'],cash:20000},'',true);
  for(const t of ['20000만','197만','보금자리론','연 5.2%','30년 고정','총 이자 30년 35093만','부족한 만큼만 빌려요'])A.ok(h.includes(t),t);
  A.match(q({best:{...o,ok:false,gap:-500},others:[],no:[],lab:['',''],cash:19500},'',true),/class="hot">500만 부족해요/);
});
test('혜택 줄',()=>{A.ok(html.includes("+asked(a2)"));A.equal((html.match(/class="benAsk"/g)||[]).length,2)});
