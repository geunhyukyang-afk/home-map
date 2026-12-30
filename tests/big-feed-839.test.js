require('./_page');
// 큰 사진 모습(피드): 사진 위로 옮긴 글과 단추, 창으로 옮긴 보기가 하나도 빠지지 않는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),h=R('index.html'),css=R('big.css');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('맨 위 줄에 우리 기록과 둘러보기, 모아 보기, 기록하기가 있고 달 줄 끝에 찾기와 보기가 있다',()=>{for(const t of ['id="bigF" class="bigF" role="tablist"','id="bigV" class="bigI" data-rhview="feed"','data-uhrec hidden'])A.ok(h.includes(t),t);const f=cut('function bigFeed(){','function rhRecShell');for(const t of ["'우리 기록'","'둘러보기'",'data-ofside','data-fpmenu aria-label="찾기와 보기"','data-fyr=""','data-fym="'])A.ok(f.includes(t),t);A.ok(css.includes('#bigF,#bigV{display:none!important}'),'다른 화면에는 보이지 않는다')});
test('숨긴 주제 줄과 둘러보기는 창 안에 있다',()=>{const m=cut('function rhMenu(){','function rhPostMenu(id){');for(const t of ['data-rhty="','data-ofside="open"','data-rhview="','data-rhsearch','data-fyr=""','data-rhcal','data-svs','data-phall','data-rhseg="folder"','data-rhseg="dates"'])A.ok(m.includes(t),t)});
test('글 하나에 메뉴, 사진이나 글, 하트 줄, 이름과 날짜, 점수가 있다',()=>{const f=cut('function rhPostHTML(c){','document.addEventListener');for(const t of ['data-fpost="','fpPics(c)','class="fpSay','fpBar(c)','class="fpAt"','RH.ratingLabel(rt)','RH.feelOf(rt)','rhLinkHTML(c)','cpList(c)','rpHTML(c)','rhOpenAsk(c)'])A.ok(f.includes(t),t)});
test('게임 줄과 다녀온 곳 줄은 두 번째 글 아래에 한 번만 두고, 달 줄이 맨 위다',()=>{
  const go=(L,o={})=>{const x={RHCOMP:false,RHEDIT:'',RHTY:o.ty||'',RHSEARCH:!!o.find,RHCAL:false,RHYM:'',usMore:20,tsRow:()=>'[게임]',rhMonthRow:()=>'[달]',rpNewRow:()=>o.news||'',rhStoryData:()=>({all:L,L,filtered:!!o.f,only:o.only||[]}),rhFilterBarHTML:()=>'[거르기]',rhFindHTML:()=>'',rhOnlyRow:D=>D.only.length?'[곳]':'',rhNone:()=>'',rhFirstHTML:()=>'[처음]',yGroups:(G,w)=>w(G),rhPostHTML:c=>'<article>'+c.id+'</article>',RH:{picsOf:c=>c.p||[]},window:{}};
    return vm.runInNewContext(cut('function rhTimelineBody(){','// v105.583')+';rhTimelineBody()',x)};
  const a={id:'가',p:['1']},b={id:'나'},c={id:'다'};
  A.match(go([a,b,c]),/^\[달\]<div class="fpList"><article>가<\/article><article>나<\/article><div class="bigLow">\[게임\]<\/div><article>다/);A.match(go([a]),/가<\/article><div class="bigLow">\[게임\]/);
  A.equal(go([a,b,c],{only:[1,2,3]}).split('[곳]').length,2);A.ok(go([a],{ty:'eat'}).includes('[거르기]'));A.equal(go([]),'[달]<div class="fpList"></div>[처음][게임]');
});
test('달마다 가장 최근 사진 한 장이 표지다. 고른 달은 다시 누르면 풀리고, 날짜를 모르거나 사진이 없는 기록은 표지가 되지 않는다',()=>{
  const row=(D,ym='')=>vm.runInNewContext(cut('let MOC=null;','// 하트를 누르거나 다른 화면에')+';rhMonthRow(D[0])',{D,RHYM:ym,rhOf:()=>D,RH:{undated:c=>!c.at,picsOf:c=>c.p||[],kstDate:x=>x},planToday:()=>'2026-12-30',dShot:c=>c.id,ymName:k=>k,FPI:{more:''},document:{querySelector:()=>null},queueMicrotask:()=>{}});
  const D=[{id:'A',at:'2026-12-25',p:[1]},{id:'B',at:'2026-12-02',p:[1]},{id:'C',at:'2026-11-01'},{id:'D',at:'2025-03-01',p:[1]},{id:'E',p:[1]}],r=row(D);
  A.deepEqual(r.match(/<span>\w<\/span>[^<]+/g),['<span>A</span>12월','<span>D</span>25년 3월']);A.match(r,/data-fym="2026-12" aria-pressed="true"/);
  A.match(row(D,'2025-03'),/data-rhclear="ym" aria-pressed="true" aria-label="2025-03, 모두 보기"/);A.equal(row([]),'');
  const M=Array.from({length:20},(_,i)=>({id:'M'+i,at:(2026-(i/12|0))+'-'+String(12-i%12).padStart(2,'0')+'-01',p:[1]}));A.equal(row(M).split('data-fym').length,13);A.ok(row(M).includes('다른 달'));A.ok(row(M,'2025-06').includes('data-rhclear="ym"'),'멀리 있는 달을 골라도 줄에 보인다');
});
test('사진 위에는 글과 단추가 없고, 점수·누가·동네·태그·긴 글은 눌러 펼친다',()=>{const f=cut('function rhPostHTML(c){','document.addEventListener'),ph=f.slice(f.indexOf('class="bigPh'),f.indexOf('class="fpLn"')),mo=f.slice(f.indexOf('class="fpMo"'),f.indexOf('cpList(c)'));for(const t of ['fpBar','fpAt','svBtn'])A.equal(ph.includes(t),false,t);for(const t of ['class="fpT"','esc(line||when)','data-rhkw','data-rhopen'])A.ok(mo.includes(t),t);A.ok(s.includes("store.get('hc-rhshow2','')||(comments.length?'note':'')"),'처음에는 큰 사진')});
test('하트를 누르거나 다녀와도 보던 자리를 지키고, 보는 것이 바뀌면 맨 위부터다',()=>{const f=cut('let FDY=null;','function rhRecShell');for(const t of ['RHTY','RHYM','RHOPEN','RHSEG','rhShow()'])A.ok(f.includes(t),t);A.ok(f.includes("FDY?.k===k&&FDY.y>0"));A.ok(cut('function rhRecShell(inner){','function rhNoteView').includes('fdStay()'))});
