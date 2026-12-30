// 처음 보는 눈에 막혔던 곳: 화면 이름과 내용이 맞고, 단추에는 할 일이 적히고, 일정에는 무슨 날인지 적힌다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const r=p=>fs.readFileSync(path.join(__dirname,'../app',p),'utf8'),S=r('priv/core.js'),R=r('rent-guide.js'),C=r('core.js');
test('계산 화면의 이름은 내 집 계산이고 탭은 하는 일의 이름이다',()=>{
 A.ok(S.includes("if(tab!=='us'){bigTitle('내 집 계산'"));A.ok(S.includes("[['calc','대출 계산'],['plan',PRO&&knowsCash()?'매달 남는 돈':'살 수 있는 집값']]"));
});
test('메뉴와 바로 가기의 그림은 모두 있는 것이고 메뉴 한 묶음 안에서 겹치지 않는다',()=>{
 const have=new Set([...C.slice(C.indexOf('const icons={'),C.indexOf('const ico=window.homeIcon')).matchAll(/(?:^|[\s,{])([a-z]+):'M/g)].map(m=>m[1]));
 const quick=new Function('return '+/const shortcuts=(\[.*?\]);/.exec(S)[1])().map(x=>x[0]);A.equal(new Set(quick).size,quick.length);
 for(const k of [...quick,'won','calc','link','gear','person','tax','rank','key','check','clock','flag','mid','gift','walk'])A.ok(have.has(k),k);
 for(const g of ['데이트','돈','집','계약'])if(g!=='도움'){const row=S.slice(S.indexOf(" part('"+g+"',["),S.indexOf('\n',S.indexOf(" part('"+g+"',["))),k=[...row.matchAll(/\['([a-z]+)',/g)].map(m=>m[1]);A.ok(k.length>1,g);A.equal(new Set(k).size,k.length,g+k)}
});
test('실거래를 고르는 이름은 집을 말하고 잘리는 숫자가 없다',()=>{
 const L=new Function(/const rankKeys=.*?;/.exec(S)[0]+'return rankKeys.map(([k,n])=>rankName(k,n))')();A.deepEqual(L,['최근 계약','거래 많은 집','오른 집','내린 집','최고가보다 내린 집']);
});
test('다음 일정에는 무슨 날인지 함께 적는다',()=>{A.ok(S.includes("(n.kind==='rec'?'':sub(calTLab(n.type),n.place))"))});
test('전월세 화면의 탭은 처음 봐도 아는 말이고 월세에서는 대출보다 지역을 먼저 묻는다',()=>{
 A.ok(R.includes("[['find','시세 찾기'],['fav','찜'],['look','집 상태 확인'],['terms','계약서 문구']]"));A.ok(R.includes('const low=wol||'));A.ok(!R.includes('맞는 곳 찾기'));
});
test('알림과 앱 이름 창에는 닫는 단추가 있다',()=>{A.ok(r('news.js').includes('data-nwx')&&r('index.html').includes('data-brx')&&S.includes("closest?.('[data-nwx]'))nbClose()"))});
test('알림의 × 단추는 창 안쪽 누름 처리에 막히지 않는다',()=>{const s=require('node:fs').readFileSync('app/priv/core.js','utf8');require('node:assert/strict').ok(s.includes("b.dataset.nbgo!=null||b.hasAttribute('data-nwx'))return;e.stopPropagation()"))});
test('멀리 떨어진 집이 섞인 추천 순서는 다른 날 가도 된다고 위에서 먼저 말한다',()=>{
 const N=require('node:fs').readFileSync('app/priv/notice.js','utf8'),at=N.indexOf('window.X_rtFar='),W={X_fdEnv:{kmLL:(a,b)=>Math.abs(a-b)}},NX={RT:['a','b'],APT:[{id:'a',ll:1},{id:'b',ll:60}]};
 require('node:vm').runInNewContext(N.slice(at,N.indexOf('\n',at)),{window:W,NX});A.equal(W.X_rtFar(),true);NX.APT[1].ll=20;A.equal(W.X_rtFar(),false);NX.RT=[];A.equal(W.X_rtFar(),false)
});
test('빈 저장 탭에는 찜하러 가는 단추가 있고, 찜이 있으면 묶음마다 이름과 수가 먼저 온다',()=>{A.ok(S.includes('data-lovego>맛집 보러 가기'));A.ok(S.includes("closest?.('[data-lovego]')){$('tb-apt').click()")&&!S.includes('data-mygo>'));A.ok(S.includes('<h3 class="myLoveH"><button type="button" '))});
test('자료를 받는 동안에도 집 찾기 단추는 하는 일을 말한다',()=>{A.ok(S.includes("if(r.waiting)return '이 조건으로 찾기';"));A.ok(!S.includes('맞는 집 찾는 중'))});
