// 끼니 고르기와 맨 위 한 줄: 같은 끼니에는 모두 같은 셋, 상대의 답은 나도 고른 뒤에, 맨 위에는 한 번에 하나만.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),M=require('../app/meal.js');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'../app/sw.js'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const kst=t=>Date.parse(t+'+09:00');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
test('점심은 10~14시, 저녁은 16~21시에만 나온다',()=>{
  for(const [t,v] of [['09:59',null],['10:00','점심'],['13:59','점심'],['14:00',null],['15:59',null],['16:00','저녁'],['20:59','저녁'],['21:00',null],['00:30',null]])A.equal(M.now(kst('2026-12-27T'+t+':00'))?.name??null,v,t);
});
test('같은 끼니에는 같은 셋, 서로 다른 셋이고 한 바퀴 안에서는 되풀이되지 않는다',()=>{
  A.deepEqual(M.now(kst('2026-12-27T10:01:00')),M.now(kst('2026-12-27T13:50:00')));
  for(let d=0;d<730;d++)for(const h of [4,9]){const m=M.now(kst('2026-01-01T00:00:00')+d*864e5+(h+7)*36e5+36e5);A.equal(new Set(m.foods).size,3);A.ok(m.foods.every(Boolean))}
  const L=M.listOf(12);A.equal(L.length%3,0);for(const n of [1,2,3,4,5,6,7,8,9,10,11,12]){A.equal(M.listOf(n).length%3,0);A.equal(new Set(M.listOf(n)).size,M.listOf(n).length)}
  A.ok(!L.includes('냉면')&&!M.listOf(7).includes('곰탕'));
});
const m=M.now(kst('2026-12-27T18:00:00')),[a,b]=m.foods,o=x=>({m,mine:'',peer:'',pair:true,name:'별이',set:false,here:true,esc,...x});
test('상대가 고른 것은 내가 고르기 전에는 화면 어디에도 없다',()=>{
  const h=M.html(o({peer:b}));A.ok(h.includes('별이 님은 골랐어요'));A.ok(!h.includes('별이 님은 '+b));A.ok(!h.includes('aria-pressed="true"'));
  A.ok(M.html(o({mine:a,peer:b})).includes('나는 '+a+', 별이 님은 '+b));
  A.ok(!M.text(o({mine:a}),'u').includes('나는 '+a),'보내는 글에도 내 답을 미리 적지 않는다');
});
test('같으면 둘 다, 다르면 두 화면에서 같은 답으로 정한다',()=>{
  A.ok(M.html(o({mine:a,peer:a})).includes('둘 다 '+a));
  A.equal(M.settle(m,a,b),M.settle(m,b,a));A.ok([a,b].includes(M.settle(m,a,b)));
  A.ok(M.html(o({mine:a,peer:b,set:true})).includes('오늘은 '+M.settle(m,a,b)));
});
test('혼자여도 끝까지 쓰고, 상대 이야기가 나오지 않는다',()=>{
  const h=M.html(o({pair:false,mine:a,peer:b,name:''}));A.ok(h.includes('근처 '+a)&&h.includes('같이 고르기'));A.ok(!/님|둘/.test(h));
});
test('지난 끼니나 목록에 없는 값은 치지 않는다',()=>{
  A.equal(M.pickOf(m,{k:'2026-12-26-2',f:a}),'');A.equal(M.pickOf(m,{k:m.k,f:'<b>'}),'');A.equal(M.pickOf(m,null),'');A.equal(M.pickOf(m,{k:m.k,f:a}),a);
});
test('맨 위에는 하나만 보이고 나머지는 아래 우리 기록에 남는다',()=>{
  const run=(ask,news,rep,mem,meal)=>new Function('mwAskRow','dNews','dNewsRow1','rpNew','rpNewRow','M','store','document','mealNow',
    "const planToday=()=>'d',rhOf=()=>[],RH={onThisDay:()=>M,picsOf:()=>[],dayLabel:()=>'',kstDate:()=>''},esc=String,rhBare=()=>false,rhTitle=()=>'',dShot=()=>'';"+cut('const dMemKey=','// ── 점심과 저녁에')+cut('function dNewsRow(){','function dNewsRow1(){')+'return [dTopKind(),dTop(),dNewsRow()]')(
    ()=>ask?'ASK':'',()=>news?[1]:[],()=>news?'NEWS':'',()=>rep?[1]:[],()=>rep?'REP':'',mem?{rec:{id:'x'},label:'작년 오늘'}:null,{get:()=>''},{addEventListener(){}},()=>meal?{peer:'피자',mine:'',name:'별이',m:{name:'저녁'}}:null);
  {const x=run(0,0,0,1,1);A.equal(x[0],'meal');A.ok(!x[1].includes('피자'),'무엇을 골랐는지는 미리 알리지 않는다')}
  A.deepEqual(run(1,1,1,1),['ask','ASK','NEWS']);A.deepEqual(run(0,1,1,1),['news','NEWS','']);A.deepEqual(run(0,0,1,1).slice(0,2),['reply','REP']);
  A.equal(run(0,0,0,1)[0],'mem');A.ok(run(0,0,0,1)[1].includes('작년 오늘'));A.deepEqual(run(0,0,0,0),['','','']);
});
test('기록을 쓰러 들어간 것은 상대의 새 기록을 본 것으로 치지 않는다',()=>{A.ok(cut('function rhRecShell(inner){','\nfunction ').includes('!RHCOMP&&!RHEDIT'))});
test('켜 둔 데이트 화면에 새 소식이 바로 그려진다',()=>{A.ok(!html.includes("AVW==='home'"));A.ok(html.includes("const onDate=()=>tab==='apt'&&AVW==='list'&&!UHOU;"))});
test('새 파일이 함께 저장되고, 탈퇴하면 고른 음식도 지운다',()=>{A.ok(sw.includes("'meal.js'")&&html.includes('<script src="meal.js">'));A.ok(html.includes("['routine','picks','datefrom','meal']"));A.ok(html.includes("if(!quitAccount)tx.delete(fdb.doc(b+'/meal/'+u))"),'연결만 끊어도 지운다')});
