// 105.657 청약: 같은 안내와 같은 공고를 되풀이하지 않고, 주간 달력은 접어 둔다.
const {test}=require('node:test'),A=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const line=/const entryLine=.*;/.exec(html)[0],mk=label=>new Function('entryBadge',line+';return entryLine')(()=>'<span class="entryPhase '+label+'</span>');
test('단계 딱지가 있으면 시간 안내를 줄마다 적지 않는다',()=>{A.equal(mk('period">시간은 공고 확인')({},'<i>접수</i>'),'');A.equal(mk('later">접수 예정')({},'<i>접수</i>'),'')});
test('단계 딱지가 없거나 접수가 끝났으면 그대로 적는다',()=>{A.match(mk('period">시간은 공고 확인')({},''),/시간은/);A.match(mk('closed">접수 종료')({},'<i>발표</i>'),/접수 종료/)});
test('시간 안내는 목록마다 한 번',()=>{A.ok(html.includes("'<p class=\"agTime\">'+TIMESAY+'</p>'"));A.ok(html.includes("part('지금 접수 중',G[0],' · 시간은 공고에서 확인')"))});
test('주간 달력은 접혀 있고 날짜를 고르면 펴진다',()=>{A.ok(html.includes('<details id="wkFold"><summary>주간 달력</summary>'));A.ok(html.includes("if(sel&&$('wkFold'))$('wkFold').open=true"))});
