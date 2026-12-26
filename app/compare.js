// 집 한 곳이나 두 곳의 의견을 묻는 링크(compare.html). 로그인 없이 열리고, 받은 사람의 기기나 서버에 아무것도 저장하지 않는다.
// 주소에는 공개 단지 번호, 시군구 번호, 전용면적만 담는다. 그 밖의 값이 붙어 있어도 읽지 않는다.
(function(root){
'use strict';
const ID=/^(n(?:[0-9a-f]{7}|[0-9a-f]{32}))-(\d{5})-(\d{1,4}(?:\.\d{1,6})?)$/;
// 링크 만들기. h는 {home,area,size}. 넘긴 집이 모두 온전할 때만 만든다. b를 아예 넘기지 않으면 한 집만 묻는다.
const sizeOk=n=>n>0&&n<=1500;
const part=h=>h&&h.home+'-'+h.area+'-'+Number(h.size);
function link(base,a,b){
 const one=b===undefined,A=part(a),B=one?'':part(b);if(!ID.test(A)||!sizeOk(+a.size)||!one&&(!ID.test(B)||A===B||!sizeOk(+b.size)))return '';
 const u=new URL('compare.html',base);u.search='';u.hash='';u.searchParams.set('a',A);if(!one)u.searchParams.set('b',B);return u.href
}
function read(href){
 const q=new URL(href).searchParams,L=(q.has('b')?['a','b']:['a']).map(k=>{const m=ID.exec(q.get(k)||'');return m&&sizeOk(+m[3])?{home:m[1],area:m[2],size:+m[3]}:null});
 if(L[0]&&L[1]&&part(L[0])===part(L[1]))L[1]=null;
 return L
}
const won=n=>{n=Math.round(n);const e=Math.floor(n/10000),r=n%10000;return e?e+'억'+(r?'\u00a0'+r.toLocaleString('ko-KR')+'만':''):r.toLocaleString('ko-KR')+'만'};
const day=d=>'20'+d;
const ago=(m,now=new Date())=>{const d=new Date(now.getFullYear(),now.getMonth()-m,now.getDate());return [d.getFullYear()%100,d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('.')};
// 앱의 계산 기준(basisOf)과 같다: 여섯 달 안의 중개 거래가 먼저, 없으면 직거래까지. 같은 날 여러 건이면 높은 값.
function price(tr,now){
 const T=(tr||[]).filter(t=>t&&t[2]>0&&/^\d\d\.\d\d\.\d\d$/.test(t[0])),last=L=>L.reduce((d,t)=>t[0]>d?t[0]:d,'');
 if(!T.length)return null;
 const N=T.filter(t=>!t[3]),L=N.length&&last(N)>=ago(6,now)?N:T,d=last(L),D=L.filter(t=>t[0]===d),top=D.reduce((a,b)=>b[2]>a[2]?b:a);
 return {won:top[2],day:d,floor:top[1],direct:D.every(t=>t[3]),many:new Set(D.map(t=>t[2])).size>1}
}
// 신고된 이름이 지번이나 건물 구분뿐이면 앱처럼 동 이름과 종류를 붙인다.
function nameOf(a,ty){
 let n=String(a.n||'').replace(/&amp;/g,'&').replace(/&lt;/g,'〈').replace(/&gt;/g,'〉').replace(/-0\)$/,')');
 if(/\[.*(?:\(주\)|주식회사).*\]$/.test(n))n=n.replace(/\s*\[[^[]*\]$/,'');
 if(/^\(?\d[\d\-]*\)?$|^(?:주건축물|부속건축물)|^제?\s*\d+\s*동$|\s\d[\d\-]*\s*공동주택/.test(n.trim()))n=String(a.rg||'').split(' ').at(-1)+' '+(a.jb||n.replace(/[()]/g,''))+' '+ty;
 return n
}
const nearT=(n,min,rough)=>n.replace(/역$/,'')+'역 걸어서 '+(rough?'약 ':'')+min+'분';
// 미리 계산해 둔 걷는 시간(facts/walk.json)에서 가장 가까운 역. 앱의 stnOf와 같은 자료다. 30분 안에 없으면 빈 글.
function stationOf(h,W){const w=W?.at?.[(h.ll||[]).join()];return w?.length>1&&W.st?.[w[0]]?nearT(W.st[w[0]][0],w[1],h.spot===2):''}
function homeOf(a,size,ty,now){
 const rows=[[a.ar,a.tr],...(a.sz||[]).filter(Array.isArray).map(z=>[z[0],z[4]])],tr=rows.find(r=>r[0]===size)?.[1],p=price(tr,now);
 const base={name:nameOf(a,ty),rg:String(a.rg||''),size,ty,sg:a.sg,ll:a.ll,spot:a.spot,near:a.w!=null&&a.st?nearT(a.st,a.w):''};
 return p?{...base,p,yr:a.yr>1900?parseInt(a.yr):0,hh:a.hh>0?a.hh:0,heat:a.heat?String(a.heat).split(' ·')[0]:'',park:a.park>0?a.park:0,st:a.st||''}:{...base,bad:'size'}
}
// 단지 하나 찾기. 작은 시군구 파일을 먼저 보고, 없으면 그 시도의 나머지 파일을 차례로 본다.
async function find(t,get,now){
 const pick=(L,ty)=>{const a=Array.isArray(L)&&L.find(x=>x.id===t.home&&x.sg===t.area);return a?homeOf(a,t.size,ty,now):null};
 const index=await get('index'),def=Object.values(index?.d||{}).find(r=>r.sg&&Object.hasOwn(r.sg,t.area));
 if(!def)return {bad:'home'};
 const small=await get('sg/'+t.area),hit=pick(small,'아파트');if(hit)return hit;
 for(const [k,ty] of [...(small?[]:[['','아파트']]),['u','아파트'],['v','빌라'],['uv','빌라'],['o','오피스텔']]){const h=pick(await get(k+def.f),ty);if(h)return h}
 return {bad:'home'}
}
// 보이는 면적은 앱처럼 소수 한 자리에서 자른다. 링크 안의 값은 그대로다. 견주는 두 집이 같은 글이 되면 자르지 않는다.
const cut1=v=>Math.floor(v*10+1e-6)/10,sizeN=(h,L=[])=>L.some(x=>x!==h&&x.name===h.name&&x.size!==h.size&&cut1(x.size)===cut1(h.size))?h.size:cut1(h.size),sizeT=v=>'전용 '+v+'㎡',pyT=v=>Math.round(v/3.3058)+'평';
// 규제지역 아파트는 토지거래허가구역이라 산 뒤 2년을 직접 살아야 한다. 앱의 단지 창(liveRule)과 같은 기준이다.
const mustLive=h=>h.ty==='아파트'&&!!root.HMLoan&&root.HMLoan.zone(h.sg)==='reg';
// 답을 고르지 않은 집과 볼 수 없는 집도 한 줄로 적는다. 빠져 있으면 거절로 읽힐 수 있다.
const badT={home:'찾지 못했어요',size:'거래 자료가 없어요',net:'불러오지 못했어요'};
function answer(homes,votes,url){
 if(!homes.some((h,i)=>votes[i]&&!h.bad))return '';
 const L=homes.map((h,i)=>{const t=h.name?h.name+' ('+sizeT(sizeN(h,homes))+')':(i?'두':'첫')+' 번째 집';return h.bad?t+': '+badT[h.bad]:votes[i]?votes[i]+': '+t:t+': 아직 안 골랐어요'});
 return '[이집볼까] 내 답이에요\n'+L.join('\n')+'\n'+url
}
const api={link,read,price,find,answer,won,day,sizeT,mustLive,stationOf};
if(typeof module!=='undefined')module.exports=api;
root.HMCompare=api;
if(typeof document==='undefined'||!document.getElementById('cmpPage'))return;

const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nb=t=>'<span class="nb">'+t+'</span>';
const want=read(location.href),votes=['',''],box=$('cmpHomes');let homes=[];
const jobs=new Map();
// 파일이 없는 것(404)은 빈 것으로 보고, 연결이 끊긴 것은 오류로 알린다. 실패한 요청은 남기지 않아 다시 불러올 수 있다.
const get=p=>{if(!jobs.has(p))jobs.set(p,fetch('nat/'+p+'.json',{cache:'no-cache',signal:AbortSignal.timeout?.(25000)}).then(r=>{if(r.status===404)return null;if(!r.ok)throw Error('net');return r.json()}).catch(e=>{jobs.delete(p);throw e}));return jobs.get(p)};
const one=want.length===1,cleanURL=()=>link(location.href,...want);
if(one){document.title='이 집 어때요? · 이집볼까';document.querySelector('h1').textContent='이 집 어때요?';box.className='one'}
const nearHTML=h=>h.near?' · '+nb(esc(h.near)):'';
const sizeSay=h=>'전용 '+pyT(h.size)+' ('+sizeN(h,homes)+'\u2060㎡)';
function card(h,i){
 const fl=h.p&&(h.p.floor?(h.p.floor<0?'지하 '+-h.p.floor:h.p.floor)+'층이':'')+' 팔린 값',at=h.p&&day(h.p.day)+' 계약'+(h.p.direct?' · 직거래':h.p.many?' · 같은 날 최고':'');
 if(h.wait)return '<section class="home bad"><p role="status">불러오고 있어요.</p></section>';
 if(h.bad==='net')return '<section class="home bad"><h2 role="status">불러오지 못했어요</h2><button type="button" class="sub" data-again="'+i+'" aria-label="'+(i?'두':'첫')+' 번째 집 다시 불러오기">다시 불러오기</button></section>';
 if(h.bad)return '<section class="home bad"><h2>'+esc(h.name||'집을 찾지 못했어요')+'</h2><p>'+(h.bad==='size'?sizeT(sizeN(h,homes))+' 거래 자료가 없어요.':'링크가 잘못됐거나 자료가 바뀌었어요.')+'</p></section>';
 // 한 집만 볼 때는 견줄 줄이 없으므로 모르는 줄을 뺀다.
 const row=(t,v)=>one&&!v?'':'<div><dt>'+t+'</dt><dd>'+(v?esc(v):'<i>모름</i>')+'</dd></div>';
 return '<section class="home"><h2>'+esc(h.name)+'</h2><p class="rg">'+esc(h.rg)+'<span data-near>'+nearHTML(h)+'</span></p><p class="was">'+esc(fl.trim())+'</p><p class="won">'+esc(won(h.p.won))+'</p><p class="at">'+at.split(' · ').map(nb).join(' · ')+'</p><p class="must">'+(mustLive(h)?'<b>2년 실거주 의무</b> '+nb('토지거래허가구역'):'')+'</p>'+
  '<dl>'+row('넓이',sizeSay(h))+row('준공',h.yr&&h.yr+'년')+row('세대수',h.hh&&h.hh.toLocaleString('ko-KR')+'세대')+row('난방',h.heat)+row('주차',h.park&&'한 집에 '+h.park+'대')+'</dl>'+
  '<div class="vote" role="group" aria-label="'+esc(h.name)+' 의견">'+['볼까','뺄까'].map(v=>'<button type="button" data-i="'+i+'" data-v="'+v+'" aria-pressed="false">'+v+'</button>').join('')+'</div></section>'
}
// 불러오는 집이 있으면 답이 아직 정해지지 않았으므로 보내기를 켜지 않고, 이미 적힌 답 글은 그대로 둔다.
function draw(wait=homes.some(h=>h.wait)){
 box.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',votes[b.dataset.i]===b.dataset.v));
 if(wait){$('cmpSend').disabled=true;$('cmpSend').textContent='다른 집을 불러오고 있어요';return}
 const t=answer(homes,votes,cleanURL());$('cmpText').textContent=t.replace(/\nhttps?:.*$/,'');$('cmpText').hidden=$('cmpNote').hidden=!t;$('cmpSend').disabled=!t;$('cmpSend').textContent=t?navigator.share?'카톡으로 답 보내기':'답 복사하기':'볼까, 뺄까를 골라 주세요';$('cmpSay').textContent='';next(false)
}
// 한 집에 답을 보낸 뒤에만 다음 할 일을 주 단추로 올린다. 볼까면 단지 창, 뺄까면 같은 구의 실거래 검색. 보내기를 취소하면 그대로다.
// 공유 창이 없어 복사만 된 때(copied)는 아직 보낸 것이 아니므로 붙여 넣으라는 말을 크게 두고, 단추는 모두 연하게 둔다. 이런 기기에서는 처음부터 "답 복사하기"라고 적는다.
function next(sent,copied){
 $('cmpSend').className='main';$('cmpSay').className=copied?'note big':'note';if(copied){$('cmpSend').className='sub';$('cmpSend').textContent='답 다시 복사하기';$('cmpNote').hidden=true}
 if(!one||!want[0])return;
 const u=new URL('./',location.href),no=sent&&votes[0]==='뺄까',t=want[0],m=$('cmpMore');u.search='';u.hash='';
 if(no)u.searchParams.set('find',t.area+({빌라:'v',오피스텔:'o'}[homes[0].ty]||''));else{u.searchParams.set('home',t.home);u.searchParams.set('area',t.area);u.searchParams.set('size',t.size)}
 m.href=u.href;m.textContent=no?'다른 집 골라 보내기':'단지 자세히 보기';m.className=sent&&!copied?'main':'sub';$('cmpSend').className=sent?'sub':'main';if(sent&&!copied){$('cmpSend').textContent='답 다시 보내기';$('cmpNote').hidden=true}
}
// 집마다 따로 불러와 먼저 온 집부터 보인다. 한 집이 늦거나 안 돼도 다른 집은 그대로 보고 고를 수 있다.
function start(){
 $('cmpFail').hidden=true;$('cmpAsk').hidden=true;box.innerHTML='';
 if(want.some(t=>!t)){fail('링크가 온전하지 않아요.','보낸 사람에게 다시 받아 주세요.',false);return}
 homes=want.map(()=>({wait:true}));box.innerHTML=homes.map(card).join('');homes.forEach((h,i)=>load(i))
}
async function load(i){
 homes[i]=await find(want[i],get).catch(()=>({bad:'net'}));put(i);show();near(i)
}
// 역까지 걷는 시간은 큰 자료라 한 집을 볼 때만, 카드가 나온 뒤에 받는다. 못 받으면 적지 않는다.
async function near(i){
 const h=homes[i];if(!one||h.bad||h.near)return;
 h.near=await fetch('facts/walk.json').then(r=>r.ok?r.json():null).then(W=>stationOf(h,W)).catch(()=>'');
 const e=box.querySelector('[data-near]');if(e&&homes[i]===h)e.innerHTML=nearHTML(h)
}
// 카드 하나만 바꾼다. 줄 높이를 두 집이 함께 쓰므로, 보고 있던 다른 집의 단추가 밀린 만큼 화면을 맞춘다.
function put(i){
 const v=box.children[1-i]?.querySelector('.vote'),at=v?.getBoundingClientRect().top;
 box.children[i].outerHTML=card(homes[i],i);
 // 면적을 어디까지 적을지는 두 집을 견주어 정하므로, 먼저 나온 집의 글자도 다시 맞춘다.
 homes.forEach((h,j)=>{const e=h.p&&box.children[j]?.querySelector('dl dd');if(e)e.textContent=sizeSay(h)});
 if(v&&at>=0&&at<innerHeight)scrollBy(0,v.getBoundingClientRect().top-at)
}
async function again(i){
 homes[i]={wait:true};put(i);show();await load(i);
 if(document.activeElement===document.body)box.children[i]?.querySelector('button')?.focus()
}
// 전체 안내는 모든 집의 결과가 모두 나온 뒤에만 정한다.
function show(){
 const wait=homes.some(h=>h.wait),net=homes.filter(h=>h.bad==='net').length,bad=homes.filter(h=>h.bad).length;
 $('cmpFail').hidden=true;$('cmpAsk').hidden=!homes.some(h=>!h.wait&&!h.bad);
 if(net===homes.length){box.innerHTML='';fail('불러오지 못했어요.','인터넷 연결을 확인해 주세요.',true);return}
 if(one&&bad)box.innerHTML='';
 if(bad===homes.length&&!net)fail(one?'이 집은 볼 수 없어요.':'두 집 모두 볼 수 없어요.','보낸 사람에게 다시 받아 주세요.',false);
 if(bad<homes.length)draw(wait)
}
function fail(t,s,again){$('cmpFail').hidden=false;$('cmpFail').querySelector('b').textContent=t;$('cmpFail').querySelector('span').textContent=s;$('cmpAgain').hidden=!again;$('cmpFind').className=again?'sub':'main'}
box.addEventListener('click',e=>{const r=e.target.closest('[data-again]');if(r){again(+r.dataset.again);return}const b=e.target.closest('[data-v]');if(!b)return;const i=+b.dataset.i;votes[i]=votes[i]===b.dataset.v?'':b.dataset.v;draw()});
$('cmpAgain').onclick=start;
$('cmpSend').onclick=async()=>{
 if(homes.some(h=>h.wait))return;
 const text=answer(homes,votes,cleanURL());if(!text)return;
 if(navigator.share)try{await navigator.share({text});next(true);$('cmpSay').textContent='답을 넘겼어요. 대화방에서 확인해 주세요.';return}catch(e){if(e?.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text);next(true,true);$('cmpSay').textContent='답을 복사했어요.\n카톡에 붙여 넣어 주세요.'}
 catch{$('cmpText').textContent=text;getSelection()?.selectAllChildren($('cmpText'));$('cmpSay').textContent='위 답을 길게 눌러 복사해 주세요.'}
};
start()
})(typeof window!=='undefined'?window:globalThis);
