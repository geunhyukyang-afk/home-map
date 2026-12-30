require('./_page');
// 큰 사진 모습(피드): 사진 위로 옮긴 글과 단추, 창으로 옮긴 보기가 하나도 빠지지 않는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),h=R('index.html'),css=R('big.css');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('맨 위 줄에 찾기와 보기, 연도, 모아 보기, 기록하기가 있다',()=>{for(const t of ['id="bigY" class="bigY" data-fyr=""','id="bigV" class="bigI" data-rhview="feed"','data-uhrec hidden'])A.ok(h.includes(t),t);A.ok(cut('function bigFeed(){','document.addEventListener').includes("'data-fpmenu'"));A.ok(css.includes('#bigY,#bigV{display:none!important}'),'다른 화면에는 보이지 않는다')});
test('숨긴 주제 줄과 둘러보기는 창 안에 있다',()=>{const m=cut('function rhMenu(){','function rhPostMenu(id){');for(const t of ['data-rhty="','data-ofside="open"','data-rhview="','data-rhsearch','data-fyr=""','data-rhcal','data-svs','data-phall','data-rhseg="folder"','data-rhseg="dates"'])A.ok(m.includes(t),t)});
test('글 하나에 메뉴, 사진이나 글, 하트 줄, 이름과 날짜, 점수가 있다',()=>{const f=cut('function rhPostHTML(c){','document.addEventListener');for(const t of ['data-fpost="','fpPics(c)','class="fpSay','fpBar(c)','class="fpAt"','RH.ratingLabel(rt)','RH.feelOf(rt)','rhLinkHTML(c)','cpList(c)','rpHTML(c)','rhOpenAsk(c)'])A.ok(f.includes(t),t)});
test('첫 글이 사진일 때만 맨 위 줄을 겹치고, 게임 줄은 첫 글 아래에 한 번만 둔다',()=>{
  const go=(L,o={})=>{const x={RHCOMP:false,RHEDIT:'',RHSEARCH:!!o.find,RHCAL:false,RHYM:'',BIGOV:null,usMore:20,tsRow:()=>'[게임]',rhTyBar:()=>'',rpNewRow:()=>o.news||'',rhStoryData:()=>({all:L,L,filtered:!!o.f,only:o.only||[]}),rhFilterBarHTML:()=>'',rhFindHTML:()=>'',rhOnlyRow:D=>D.only.length?'[곳]':'',rhNone:()=>'',rhFirstHTML:()=>'[처음]',yGroups:(G,w)=>w(G),rhPostHTML:c=>'<article>'+c.id+'</article>',RH:{picsOf:c=>c.p||[]},window:{}};
    const out=vm.runInNewContext(cut('function rhTimelineBody(){','// v105.583')+';rhTimelineBody()',x);return [out,x.BIGOV]};
  const a={id:'가',p:['1']},b={id:'나'};
  A.deepEqual(go([a,b])[1],true);A.match(go([a,b])[0],/가<\/article><div class="bigLow">\[게임\]<\/div><article>나/);A.equal(go([a,b],{only:[1,2,3]})[0].split('[곳]').length,2);
  A.equal(go([b,a])[1],false);A.equal(go([a],{f:1})[1],false);A.equal(go([a],{find:1})[1],false);A.equal(go([a],{news:'[새 댓글]'})[1],false);A.ok(go([])[0].startsWith('[게임]'));
});
