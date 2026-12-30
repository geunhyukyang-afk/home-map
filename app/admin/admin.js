(()=>{
'use strict';
const $=id=>document.getElementById(id);
function timed(p,ms=12000){
 let t;return Promise.race([p,new Promise((_,r)=>{t=setTimeout(()=>r(Error('timeout')),ms)})]).finally(()=>clearTimeout(t))
}
function stable(v){return JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)}
const server={source:'server'};
let auth,db,owner='',epoch=0,requestNo=0,unwatch=()=>{},tab='reports',page=0,rows=[],notice=null,active=null,saving=false;
let roleCheck=0,pendingEntry=false;
const denied=e=>e?.code==='permission-denied'||e?.code==='unauthenticated';
const statusText={wait:'대기',working:'처리 중',done:'답변 완료'};
const text=(id,v)=>$(id).textContent=v;
const label=uid=>'고객 '+String(uid||'').slice(-8);
const when=v=>{const t=new Date(v?.toMillis?.()??v);return Number.isFinite(+t)?t.toLocaleString('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'short',timeStyle:'short'}):'일시 미확인'};
function el(tag,v,cls){const node=document.createElement(tag);node.textContent=v;if(cls)node.className=cls;return node}
function clear(){
  resetPanels();requestNo++;rows=[];active=notice=null;page=0;busy(false);
  $('records').hidden=$('notice').hidden=true;$('view').close();
  for(const id of ['search','draft','reply','filter','state'])$(id).value='';
  offLive();$('panel').hidden=true;$('panel').replaceChildren();members=null;panelDirty=false;
  for(const id of ['metrics','list','question','who','asker','published','preview','status','note','error','page','length','liveState'])$(id).replaceChildren();
}
function lock(message,logged=false){
  epoch++;roleCheck++;pendingEntry=false;resume=kept=null;unwatch();unwatch=()=>{};owner=grade='';perms=new Set();boss=audited=false;admins=[];clear();
  $('desk').hidden=true;$('lock').hidden=false;$('login').hidden=logged||!auth;$('logout').hidden=!logged;
  text('reason',message)
}
// 등급은 처음 체크해 둘 묶음이고, 실제로 여닫는 것은 권한 항목이다. 저장 규칙도 같은 항목으로 막는다.
// 관리자는 config/admins.uids(맨 앞이 대표), 운영자와 부운영자는 config/roles.who[계정]={g,p}.
let grade='',perms=new Set(),boss=false,audited=false,admins=[];
const RANK={all:'관리자',ops:'운영자',sub:'부운영자'};
const PERMS={reports:['문의 답변','회원 문의를 읽고 답합니다'],notice:['홈 공지','첫 화면 공지를 올리고 내립니다'],promo:['배너 관리','광고 자리에 배너를 올리고 내립니다'],mail:['마케팅 소식','수신에 동의한 회원에게 소식을 보냅니다'],setup:['앱 설정','기능 켜고 끄기, 고른 집 소개, 자주 묻는 질문, 두 화면 비교'],rates:['계산 기준값','대출 계산에 쓰는 금리를 고칩니다'],numbers:['이용 통계','누구인지 없는 횟수만 봅니다'],members:['회원 목록과 활동 이력','이름, 가입일, 접속, 바꾼 항목 이름까지. 소득, 자산, 위치, 찜한 집은 없습니다'],stop:['회원 이용 멈추기','문제 회원을 멈추고 다시 풉니다'],fresh:['자료 점검','실거래와 공공 자료가 제때 들어왔는지 봅니다'],log:['관리자 작업 기록','누가 언제 무엇을 바꿨는지 봅니다']};
const PRESET={ops:['reports','notice','promo','numbers','members','fresh','log'],sub:['reports','numbers','fresh']};
const NEED={members:['members'],history:['members'],numbers:['numbers','members'],reports:['reports'],posts:['reports'],notice:['notice'],promo:['promo'],mail:['mail'],picks:['setup'],flags:['setup'],ab:['setup'],faq:['setup'],rates:['rates'],fresh:['fresh'],log:['log']};
const can=p=>grade==='all'||perms.has(p);
// 위 메뉴 하나에 화면 여럿이 묶인다. 권한이 있는 첫 화면이 열린다.
const GROUPS={members:['members','history','people'],staff:['staff','log']},GNAME={members:'회원 목록',history:'활동 이력',people:'이용 멈추기',staff:'계정과 권한',log:'작업 기록'};
const groupOf=name=>Object.keys(GROUPS).find(g=>GROUPS[g].includes(name));
const navMay=name=>GROUPS[name]?GROUPS[name].some(may):may(name);
const may=name=>{
 if(!grade)return false;if(grade==='all'||name==='overview')return true;
 if(name==='change')return Object.keys(changes).some(may);
 if(name==='people')return can('stop')&&can('members');
 return !!NEED[name]?.some(can)
};
const roleOf=(s,id)=>{const r=s?.exists&&s.data().who?.[id];return r&&typeof r==='object'&&PRESET[r.g]&&Array.isArray(r.p)?{g:r.g,p:r.p.filter(k=>PERMS[k]).sort()}:null};
const isAdm=(s,id)=>{const ids=s?.exists&&s.data().uids;return Array.isArray(ids)&&ids.includes(id)};
const permText=L=>L.length?Object.keys(PERMS).filter(k=>L.includes(k)).map(k=>PERMS[k][0]).join(', '):'권한 없음';
async function enter(user){
  lock(user?'관리자 권한을 확인하고 있습니다.':'등록한 구글 계정으로 로그인하세요.',!!user);
  if(!user)return;
  pendingEntry=true;
  if(document.hidden)return;
  const seq=epoch;
  let ref=db.doc('config/admins'),mine='all',snap=null,got=null;
  try{
    // 관리자 명단은 명단에 든 사람만 읽을 수 있다. 읽지 못하면 권한 목록에서 찾는다.
    try{snap=await timed(ref.get(server))}catch(e){if(!denied(e))throw e}
    if(seq!==epoch)return;
    const sig=s=>mine==='all'?isAdm(s,user.uid)&&'all':stable(roleOf(s,user.uid));
    if(!isAdm(snap,user.uid)){
      ref=db.doc('config/roles');snap=await timed(ref.get(server));if(seq!==epoch)return;
      got=roleOf(snap,user.uid);if(!got)throw Error('role');mine=got.g
    }
    if(document.hidden)return;
    pendingEntry=false;
    const first=sig(snap);
    if(auth.currentUser?.uid!==user.uid||!navigator.onLine||snap.metadata?.fromCache||!first)throw Error('role');
    // 새 저장 규칙이 올라가 있으면 작업 기록 묶음을 읽을 수 있다. 관리자가 아닌 사람은 새 규칙에서만 들어온다.
    const fresh=mine!=='all'||await timed(db.collection('audit').limit(1).get(server)).then(()=>true,e=>{if(denied(e))return false;throw e});
    if(seq!==epoch)return;
    owner=user.uid;grade=mine;perms=new Set(got?.p||[]);audited=fresh;
    admins=mine==='all'?snap.data().uids.slice():[];boss=admins[0]===owner;
    document.querySelector('header .sub').textContent='운영 관리 · '+(boss?'대표 관리자':RANK[grade]);
    for(const b of document.querySelectorAll('[data-tab]'))b.hidden=!navMay(b.dataset.tab);
    const revoke=()=>{if(seq===epoch)lock('권한을 다시 확인해 주세요.',true)};
    unwatch=ref.onSnapshot(s=>{if(!s.metadata?.fromCache&&sig(s)!==first)revoke();else if(grade==='all'&&s.exists)admins=s.data().uids.slice()},revoke);
    $('desk').style.visibility='visible';$('desk').hidden=false;$('lock').hidden=true;
    if(can('stop'))rulesReady().catch(()=>{});
    openTab('overview')
  }catch{if(seq===epoch)lock('관리자 권한을 확인할 수 없습니다. 등록 계정과 네트워크를 확인하세요.',true)}
}
function init(){
  try{
    if(!window.FIREBASE_CONFIG?.apiKey)throw Error('config');
    firebase.initializeApp(window.FIREBASE_CONFIG);
    db=firebase.firestore();auth=firebase.auth();auth.onAuthStateChanged(enter,()=>lock('로그인 상태를 확인하지 못했습니다.'));
  }catch{lock('설정이나 네트워크를 확인한 뒤 다시 시도하세요.')}
}
$('login').onclick=async()=>{
  $('login').disabled=true;
  try{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});await timed(auth.signInWithPopup(p),60000)}
  catch{if(!owner)text('reason','로그인 창을 열지 못했거나 닫았습니다. 사파리나 크롬에서 팝업을 허용한 후 다시 시도하세요.')}
  finally{$('login').disabled=false}
};
$('logout').onclick=async()=>{lock('로그아웃 중입니다.',true);try{await auth.signOut()}catch{lock('로그아웃하지 못했습니다. 연결을 확인하고 다시 시도하세요.',true)}};
window.addEventListener('offline',()=>{if(owner||pendingEntry)lock('네트워크 연결이 끊겨 고객 정보를 닫았습니다. 다시 연결되면 권한을 확인해 주세요.',true)});
window.addEventListener('pagehide',()=>lock('권한을 다시 확인해 주세요.'));
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function sponsorCard(p,preview=false){
 if(!p||!['brand','title','body','url'].every((k,i)=>typeof p[k]==='string'&&p[k].length<=[20,38,56,512][i]&&(!['brand','title','url'].includes(k)||p[k].trim())))return null;
 let url;try{url=new URL(p.url)}catch{return null}
 if(url.protocol!=='https:'||url.username||url.password)return null;
 const node=document.createElement(preview?'div':'a');
 node.className='hcSponsor';
 node.dataset.tint=['jade','sky','peach','lilac','sand'].includes(p.tint)?p.tint:'jade';
 if(!preview){node.href=url.href;node.target='_blank';node.rel='noopener noreferrer sponsored';node.referrerPolicy='no-referrer'}
 for(const [tag,label] of [['small','광고 · '+p.brand],['strong',p.title],['span',p.body],['small',url.hostname+' ↗']]){
  if(label){const x=document.createElement(tag);x.textContent=label;node.append(x)}
 }
 return node
}
const positions={main:'매매 홈 · 검색 아래',week:'청약 · 일정 아래',deal:'단지 상세 · 하단',benefit:'혜택 · 하단'};
const fields=['brand','title','body','url','tint'];
let inventory={},position='main',dirty=false;
function resetPanels(){
 $('overview').hidden=$('promo').hidden=true;
 $('overview').replaceChildren();$('promo').reset();$('sample').replaceChildren();
 inventory={};dirty=false;position='main';
}
async function overview(id){
 const [queries,local,people,deals,broken,now,live]=await Promise.allSettled([
  can('reports')?inquiries():null,
  timed(fetch('../nat/index.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()})),
  can('members')?loadMembers():null,
  sales(),
  grade==='all'?faults():null,
  Promise.all([hanging(),can('reports')?Promise.all([flagged(),pickFlagged()]).then(L=>L.flat()).catch(()=>null):[],grade==='all'?timed(MySpot.keeper(db).waiting()).catch(()=>null):[]]).then(([h,f,s])=>({...h,asks:f,spots:s})),
  timed(fetch('../sw.js',{cache:'no-store'}).then(r=>r.text())).then(t=>t.match(/const V='(v[\d.]+?)\.[0-9a-f]{12}'/)?.[1]||'')
 ]);
 if(id!==requestNo||!owner)return;
 if(denied(queries.reason))throw queries.reason;
 const panel=$('overview'),q=el('div','','box'),data=el('div','','box'),crowd=el('div','','box');
 panel.replaceChildren(todo(queries.value,people.value,deals.value,broken.value,now.value),...(can('members')?[crowd]:[]),...(can('reports')?[q]:[]),data);if(can('members'))memberBox(crowd,people.value);panel.hidden=false;
 q.append(el('h2','문의 처리 현황'));
 if(queries.value){
  const list=queries.value.map(d=>d.data());
  q.append(el('p','문의 '+list.length+'건'+(list.length>=500?' 이상':'')));
  const grid=el('div','','counts');
  for(const [key,name] of Object.entries(statusText)){
   const item=el('button','');item.append(el('small',name),el('strong',list.filter(r=>r.st===key).length+'건'));
   item.onclick=()=>{openTab('reports');$('filter').value=key};grid.append(item)
  }
  {const nb=list.filter(r=>r.biz&&r.st!=='done').length;if(nb){const item=el('button','');item.append(el('small','입점·광고 (답 전)'),el('strong',nb+'건'));item.onclick=()=>{openTab('reports');$('filter').value='biz'};grid.append(item)}}
  q.append(grid);
  const other=list.filter(r=>!Object.hasOwn(statusText,r.st)).length;
  if(other)q.append(el('p','상태 확인 필요 '+other+'건'))
 }else q.append(el('p','문의 기록을 불러오지 못했습니다.'));
 if(live.value)data.append(el('h2','운영 중인 앱'),el('strong',live.value),el('p','회원이 앱을 다시 열면 이 판으로 바뀝니다.'));data.append(el('h2','실거래 자료'));
 const index=local.value,regions=Object.entries(index?.d||{}).map(([name,v])=>[name,v?.n]).sort((a,b)=>b[1]-a[1]);
 if(regions.length&&regions.every(([,n])=>Number.isSafeInteger(n)&&n>=0)){
  const total=regions.reduce((s,r)=>s+r[1],0),all=deals.value?.places,n=v=>v.toLocaleString('ko-KR');
  data.append(el('p',(index.upd||'기준일 미확인')+' · 지역별 수록 기간이 다릅니다.'),el('strong',Number.isSafeInteger(all?.apt)&&Number.isSafeInteger(all?.villa)?'아파트 '+n(all.apt)+'곳 · 빌라 '+n(all.villa)+'곳':'전체 단지 수 확인 못 함'),el('p','거래가 신고된 단지 수입니다. 그중 위치를 찾아 지도에 보이는 아파트는 '+n(total)+'곳이고, 나머지는 목록과 검색에만 나옵니다.'));
  const more=el('details','');more.append(el('summary','지도에 보이는 아파트, 지역별로 보기'));
  for(const [name,n] of regions){
   const row=el('div','','region'),bar=el('progress','');
   bar.max=regions[0][1]||1;bar.value=n;bar.setAttribute('aria-label',name+' 단지 수');
   row.append(el('span',name),bar,el('b',n.toLocaleString('ko-KR')));more.append(row)
  }
  data.append(more)
 }else data.append(el('p','지역 자료를 확인할 수 없습니다.'));
 message('조회 시각 · '+when(Date.now())+' (한국 시간)')
}
// 들어오자마자 할 일만 모아 보인다. 누르면 처리하는 곳으로 간다.
// 어제와 오늘 회원 화면에서 난 오류. 누구인지는 남지 않는다.
async function faults(){
 const today=dayStart(Date.now()),s=await timed(db.collection('reports').where('at','>=',today-DAYMS).limit(1500).get(server)),now=new Map();let before=0;
 for(const d of s.docs){const u=d.data();if(u.ev!=='use')continue;for(const [k,n] of Object.entries(u.e||{}))if(num(u.at)>=today)now.set(k,(now.get(k)||0)+num(n));else before+=num(n)}
 const L=[...now].sort((a,b)=>b[1]-a[1]);
 return {n:L.reduce((t,x)=>t+x[1],0),before,top:L[0]?.[0]||'',more:s.docs.length>=1500}
}
function todo(asks,list,deals,broken,now){
 const box=el('div','','box'),L=[];box.append(el('h2','지금 할 일'));
 const wait=(asks||[]).filter(d=>d.data().st==='wait').map(d=>num(d.data().at)),work=(asks||[]).filter(d=>d.data().st==='working').length;
 const ago=t=>{const h=Math.floor((Date.now()-t)/36e5);return h<1?'한 시간 안에 온 문의입니다':h<24?h+'시간 기다렸습니다':Math.floor(h/24)+'일 기다렸습니다'};
 if(wait.length)L.push(['답을 기다리는 문의 '+wait.length+'건','가장 오래된 것은 '+ago(Math.min(...wait)),'reports']);
 if(work)L.push(['처리 중인 문의 '+work+'건','마무리하고 답변 완료로 바꿔 주세요','reports',null,'working']);
 if(now?.asks?.length)L.push(['확인할 공개 글 신고 '+now.asks.length+'건','글을 보고 가릴지 정해 주세요','posts']);
 if(now?.spots?.length)L.push(['승인할 나만의 맛집 '+now.spots.length+'곳','가게를 보고 승인할지 정해 주세요','spots']);
 if(broken?.n)L.push(['오늘 앱 오류 '+broken.n+(broken.more?'건 이상':'건'),'어제 '+broken.before+'건 · 가장 많은 것 '+broken.top,'numbers',null,'fault']);
 const odd=oddUse(list||[]);if(odd.length)L.push(['평소와 다른 접속 '+odd.length+'건',odd.length>1?'누르면 가장 최근 회원의 이력을 봅니다':'누르면 그 회원의 이력을 봅니다','history',odd[0].m]);
 if(now?.flags?.rest)L.push(['쉬게 한 기능이 있습니다',now.flags.t.replace('쉬는 중: ','')+' · 끝났으면 다시 켜 주세요','flags']);
 if(now?.notice?.days>=14&&!now.notice.end)L.push(['공지가 '+now.notice.days+'일째 걸려 있습니다','지난 내용이면 내려 주세요','notice']);
 for(const x of can('fresh')&&deals||[])if(x.good===false)L.push([x.name+' 자료가 늦습니다',x.sub,'fresh']);
 for(const [name,sub,to,m,only] of L){
  const r=el(to?'button':'div','','row'),l=el('div','');l.append(el('b',name),el('small',sub));r.append(l);
  if(to){r.append(el('span','›'));r.onclick=()=>{if(!may(to)){message('이 일은 맡은 권한 밖입니다. 관리자에게 알려 주세요.');return}if(m)histWho=m.name+' · '+m.id.slice(-4);if(only==='fault'){span='1';jump='faults'}openTab(to);if(only&&to==='reports')$('filter').value=only}}
  box.append(r)
 }
 const miss=[!asks&&can('reports')&&'문의',!list&&can('members')&&'회원 기록',!broken&&grade==='all'&&'앱 오류',!now&&'걸린 공지와 배너',can('fresh')&&(!deals||deals.some(x=>x.good===null))&&'실거래 자료'].filter(Boolean);
 if(miss.length)box.append(el('p',miss.join(', ')+'은 확인하지 못했습니다. 새로고침을 눌러 주세요.'));
 else if(!L.length)box.append(el('p','지금 처리할 일이 없습니다.'));
 return box
}
function isInquiry(r){return !r.ad&&typeof r.text==='string'&&!!r.text.trim()}
function readPromo(){return Object.fromEntries(fields.map(k=>[k,$('ad-'+k).value.trim()]))}
function previewPromo(){
 const sample=sponsorCard(readPromo(),true);
 $('sample').replaceChildren(sample||el('p','광고주, 제목, HTTPS 링크를 입력하면 미리 볼 수 있습니다.'));
 $('postAd').disabled=saving||!sample;
 $('dropAd').disabled=saving||!inventory[position]
}
function showPromo(){
 $('place').value=position;
 for(const k of fields)$('ad-'+k).value=inventory[position]?.[k]||(k==='tint'?'jade':'');
 text('liveState',inventory[position]?'게시 중':'비어 있음');
 dirty=false;previewPromo()
}
async function promos(id,success){
 const snap=await timed(db.doc('pub/banners').get(server));
 if(id!==requestNo||!owner)return;
 inventory=snap.data()?.slots||{};
 showPromo();$('promo').hidden=false;
 message(success||'게시한 자리만 로그인한 고객에게 보입니다.')
}
function leavePromo(){return !dirty||confirm('저장하지 않은 배너 수정을 취소할까요?')}
$('place').onchange=()=>{if(!leavePromo()){$('place').value=position;return}position=$('place').value;showPromo()};
$('promo').oninput=e=>{if(e.target.id!=='place'){dirty=true;previewPromo()}};
$('promo').onsubmit=e=>{e.preventDefault();savePromo(false)};
$('dropAd').onclick=()=>savePromo(true);
async function guardedSave(seq,ref,apply){
 let open=true;
 try{
  await timed(db.runTransaction(async tx=>{
   const snap=await tx.get(ref);
   // A timed-out read or transaction retry must never enqueue a new write.
   if(!open||seq!==epoch)throw Error('expired');
   if(!owner||auth.currentUser?.uid!==owner)throw Object.assign(Error('role'),{code:'unauthenticated'});
   apply(tx,snap)
  }),18000)
 }finally{open=false}
}
async function savePromo(remove){
 if(saving||tab!=='promo'||!owner)return;
 const key=position,next=readPromo(),old=inventory[key],seq=epoch,ref=db.doc('pub/banners');let was,later;
 if(remove?!old:!sponsorCard(next,true))return;
 if(!confirm(positions[key]+' 배너를 '+(remove?'내릴까요?':'게시할까요?')))return;
 busy(true);message('변경 내용을 저장하고 있습니다.');
 try{
  await guardedSave(seq,ref,(tx,snap)=>{
   const slots={...snap.data()?.slots};
   if(stable(slots[key])!==stable(old))throw Error('conflict');
   was=snap.data()||{};
   if(remove)delete slots[key];else slots[key]=next;
   tx.set(ref,{slots})
  });
  if(seq!==epoch)return;
  dirty=false;note(positions[key]+' 배너 '+(remove?'내림':'게시'));await load(remove?'배너를 내렸습니다.':'배너를 게시했습니다.');later=()=>undoLine(seq,'pub/banners',was,positions[key]+' 배너 '+(remove?'내림':'게시'))
 }catch(e){
  if(seq!==epoch)return;
  if(denied(e))lock('게시 권한을 다시 확인하세요.',true);
  else message(e.message==='conflict'?'다른 창에서 변경했습니다. 새로고침 후 확인하세요.':'저장 결과를 확인하지 못했습니다. 연결을 확인하세요.',true)
 }finally{if(seq===epoch){busy(false);previewPromo()}later?.()}
}

// ── 회원, 이력, 통계 ──
// stats/{계정}은 회원 앱이 스스로 남긴 기록이다. 금액, 주소, 집 이름은 들어 있지 않다.
let members=null,panelDirty=false,offLive=()=>{};
const DAYMS=864e5,kst=t=>new Date(t+324e5),dayKey=t=>kst(t).toISOString().slice(0,10).replace(/-/g,''),dayStart=t=>Math.floor((t+324e5)/DAYMS)*DAYMS-324e5;
const dayText=k=>+k.slice(4,6)+'월 '+ +k.slice(6)+'일 '+'일월화수목금토'[new Date(k.slice(0,4)+'-'+k.slice(4,6)+'-'+k.slice(6)+'T00:00:00Z').getUTCDay()];
const LIMIT=1000,num=v=>Number.isFinite(v)?v:0;
async function inquiries(){
 // 문의에만 처리 상태가 있다. 통계와 광고 기록은 읽지 않는다.
 const s=await timed(db.collection('reports').where('st','in',Object.keys(statusText)).limit(500).get(server));
 // 답을 기다리는 문의가 먼저, 그 안에서는 오래 기다린 것이 먼저다. 끝난 문의는 최근 것부터.
 const turn=d=>['wait','working','done'].indexOf(d.data().st),list=s.docs.filter(d=>isInquiry(d.data())).sort((a,b)=>turn(a)-turn(b)||(turn(a)===2?-1:1)*(num(a.data().at)-num(b.data().at)));
 const n=list.filter(d=>d.data().st==='wait').length,b=document.querySelector('[data-tab=reports]');
 b.dataset.n=n?n>99?'99+':n:'';b.setAttribute('aria-label',n?'문의, 답을 기다리는 것 '+n+'건':'문의');
 return list
}
let adms=[];
async function loadMembers(){
 if(members)return members;
 const [s,roles]=await Promise.all([timed(db.collection('stats').limit(LIMIT).get(server),20000),readDoc('config/roles').catch(()=>({}))]);
 // 예전 방식으로 남은 작업 기록은 관리자와 권한을 받은 사람의 것만 읽는다. 다른 회원의 문서에 적힌 것은 믿지 않는다.
 adms=s.docs.filter(d=>d.id===owner||admins.includes(d.id)||roles.who?.[d.id]).flatMap(d=>{const v=d.data();return(Array.isArray(v.adm)?v.adm:[]).filter(x=>x&&Number.isFinite(x.t)).map(x=>({...x,k:'adm',m:{id:d.id,name:v.name||'관리자'}}))});
 return members=s.docs.map(d=>{const v=d.data();return{id:d.id,name:typeof v.name==='string'&&v.name||'회원',since:num(v.since),pair:v.pair===true,mail:typeof v.mail==='string'?v.mail:'',seen:v.at?.toMillis?.()||0,mkt:v.mkt===true,log:Array.isArray(v.log)?v.log.filter(x=>x&&Number.isFinite(x.t)&&typeof x.k==='string'):[],days:v.days&&typeof v.days==='object'?v.days:{},os:v.os||'',ver:v.ver||'',model:v.model||'',from:v.from||'',step:Number.isInteger(v.step)||/^(jeon|wol)[0-3]$/.test(v.step)?v.step:null}}).filter(m=>m.log.length||Object.keys(m.days).length)
}
const tag=m=>m.name+' · '+m.id.slice(-4)+(m.id===owner?' (나)':'');
function tiles(list){const g=el('div','','tiles');for(const [k,v,sub] of list){const x=el('div','','stat');x.append(el('small',k),el('strong',v));if(sub)x.append(el('em',sub));g.append(x)}return g}
function bars(rows,unit='회',most=10){
 if(!rows.length)return el('p','아직 쌓인 기록이 없습니다.');
 const top=Math.max(1,...rows.map(r=>r[1])),box=el('div','');
 const one=([name,n,sub])=>{const d=el('div','','meter'),t=el('div','','bar');t.append(el('span',name),el('b',n.toLocaleString('ko-KR')+unit));const p=el('progress','');p.max=top;p.value=n;p.setAttribute('aria-label',name);d.append(t,p);if(sub)d.append(el('small',sub));return d};
 rows.slice(0,most).forEach(r=>box.append(one(r)));
 if(rows.length>most){const m=el('details','');m.append(el('summary','나머지 '+(rows.length-most)+'개 보기'));rows.slice(most,100).forEach(r=>m.append(one(r)));box.append(m)}
 return box
}
const count=list=>{const m=new Map();for(const k of list)m.set(k,(m.get(k)||0)+1);return [...m].sort((a,b)=>b[1]-a[1])};
const share=L=>{const t=L.reduce((s,x)=>s+x[1],0);return L.map(([k,n])=>[k,n,Math.round(n/t*100)+'%'])};
const stay=s=>s<60?'1분 미만':s<3600?Math.round(s/60)+'분':Math.floor(s/3600)+'시간 '+Math.round(s%3600/60)+'분';
// 받은 기록을 먼저 남기고, 남기지 못하면 파일을 만들지 않는다.
async function saveMembers(list,b){
 if(!confirm('회원 '+list.length+'명의 정보를 파일로 받을까요?\n광고 수신에 동의한 회원은 이메일이 모두 보입니다. 받은 때가 활동 이력에 남습니다.'))return;
 const seq=epoch;b.disabled=true;
 const ok=await note('회원 정보 내려받기 ('+list.length+'명)');
 if(seq!==epoch||!owner)return;b.disabled=false;
 if(!ok){message('받은 기록을 남기지 못해 파일을 만들지 않았습니다. 연결을 확인하고 다시 눌러 주세요.',true);return}
 const day=t=>t?kst(t).toISOString().slice(0,10):'';
 saveSheet('가보니-회원-'+dayKey(Date.now()),[['이름(가림)','이메일','광고 수신','가입일','마지막 이용일','최근 100일 접속','함께 볼 사람 연결','운영체제','기종'],
  ...list.map(m=>[m.name,m.mail||'아직 없음',m.mkt?'동의':'거부',day(m.since),day(m.seen),Object.values(m.days).reduce((s,d)=>s+num(d?.n),0),m.pair?'연결':'혼자',[m.os,m.ver].filter(Boolean).join(' '),m.model])]);
 members=null;message('회원 정보를 받았습니다. 개인정보라 다 쓴 파일은 지워 주세요.')
}
const ODDN=50,ODDH=10;
function oddUse(list){
 const from=dayKey(Date.now()-6*DAYMS),r=[];
 for(const m of list)for(const [k,d] of Object.entries(m.days))if(k>=from&&(num(d?.n)>=ODDN||num(d?.s)>=ODDH*3600))r.push({m,k,n:num(d.n),s:num(d.s)});
 return r.sort((a,b)=>b.k.localeCompare(a.k)||b.n-a.n)
}
// 엑셀에서 바로 열리는 표 파일. 셀이 계산식으로 읽히지 않게 막는다.
function saveSheet(name,rows){
 const cell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s)&&!/^-?\d+(\.\d+)?$/.test(s))s="'"+s;return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 a.href=u;a.download=name+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)
}
function memberBox(box,list){
 box.append(el('h2','회원'));
 if(!list){box.append(el('p','회원 기록을 불러오지 못했습니다.'));return}
 const today=dayKey(Date.now()),week=dayStart(Date.now())-6*DAYMS;
 // 접속 중: 켜 둔 회원 기록만 지켜본다. 이용 5분마다 새로 적히므로 6분 넘게 소식이 없으면 뺀다.
 const live=el('div','','live'),dot=el('i',''),say=el('b','지금 접속 중 확인하는 중'),who=el('small','');live.append(dot,say,who);live.setAttribute('role','status');box.append(live);
 let seen=[];const show=()=>{const L=seen.filter(d=>Date.now()-(d.at?.toMillis?.()??0)<390000||!d.at);say.textContent='지금 접속 중 '+L.length+'명';who.textContent=L.slice(0,5).map(d=>d.name||'회원').join(', ')+(L.length>5?' 외 '+(L.length-5)+'명':'');live.dataset.on=L.length?'1':''};
 const stop=db.collection('stats').where('now','==',true).onSnapshot(s=>{seen=s.docs.map(d=>d.data());show()},()=>{say.textContent='지금 접속 중인 회원을 확인하지 못했습니다'}),beat=setInterval(show,30000);
 offLive=()=>{stop();clearInterval(beat);offLive=()=>{}};
 box.append(tiles([['전체 회원',list.length+(list.length>=LIMIT?'명+':'명')],['오늘 이용',list.filter(m=>m.days[today]).length+'명'],['7일 가입',list.filter(m=>m.since>=week).length+'명']]),el('p',NOGUEST));
 box.append(el('p','이력 기능이 생긴 뒤 한 번이라도 앱을 연 회원만 셉니다. 둘이 연결된 회원 '+list.filter(m=>m.pair).length+'명.'));
 const odd=oddUse(list);
 if(odd.length){box.append(el('h3','평소와 다른 접속 '+odd.length+'건'));for(const x of odd.slice(0,5)){const r=el('button','','row'),l=el('div','');l.append(el('b',tag(x.m)),el('small',dayText(x.k)+' · 접속 '+x.n+'번 · 이용 '+stay(x.s)));r.append(l,el('span','확인','pill wait'));r.onclick=()=>{histWho=x.m.name+' · '+x.m.id.slice(-4);openTab('history')};box.append(r)}}
 box.append(el('p',(odd.length?'':'최근 7일 동안 평소와 다른 접속은 없습니다. ')+'하루에 접속 '+ODDN+'번 또는 이용 '+ODDH+'시간을 넘으면 알립니다.'));
 const b=el('button','회원 목록 보기');b.onclick=()=>openTab('members');
 const get=el('button','회원 정보 엑셀로 받기');get.hidden=grade!=='all';get.onclick=()=>saveMembers(list,get);const two=el('div','','picks2');two.append(b,get);box.append(two)
}
const DID={join:'가입했습니다',agree:'바뀐 약관에 동의했습니다',visit:'앱을 열었습니다',space:'새 공간을 만들었습니다',joined:'함께 볼 사람과 연결했습니다',leave:'연결을 끊었습니다',invite:'초대 링크를 만들었습니다',info:'정보를 바꿨습니다',ask:'함께 쓰는 정보를 바꾸자고 요청했습니다',accept:'상대의 변경 요청을 받아들였습니다',reject:'상대의 변경 요청을 거절했습니다',cancel:'변경 요청을 취소했습니다',cond:'집 찾는 조건을 바꿨습니다',basics:'나만 보는 기본 조건을 바꿨습니다',dates:'기념일을 바꿨습니다',note:'둘만의 글을 남겼습니다',pick:'집에 의견을 남겼습니다',goal:'희망 가격을 적었습니다',check:'가서 볼 것을 체크했습니다',guide:'계약 준비를 체크했습니다',plan:'달력 일정을 바꿨습니다',mark:'공고나 혜택에 표시했습니다',support:'문의를 보냈습니다',mkt:'마케팅 수신 설정을 바꿨습니다',out:'로그아웃했습니다',step:'집 찾기 단계가 바뀌었습니다',adm:'관리자 화면에서 바꿨습니다'};
const KIND={some:'접속은 빼고','':'모든 활동',visit:'접속',join:'가입과 동의',info:'정보 변경',pair:'함께 볼 사람 연결',home:'집 고르기',adm:'관리자 변경'};
const kindOf=k=>['visit','out'].includes(k)?'visit':['join','agree','mkt'].includes(k)?'join':['info','ask','accept','reject','cancel','cond','basics','dates'].includes(k)?'info':['space','joined','leave','invite'].includes(k)?'pair':k==='adm'?'adm':'home';
function pick(id,name,list,value,change){
 const s=el('select','');s.id=id;s.setAttribute('aria-label',name);
 for(const [v,t] of list){const o=el('option',t);o.value=v;s.append(o)}
 s.value=value;s.onchange=()=>change(s.value);return s
}
let histWho='';
async function history(id,box){
 const [list,quits,acts]=await Promise.all([loadMembers(),grade==='all'||can('numbers')?timed(db.collection('reports').where('ev','==','quit').limit(500).get(server)).then(s=>s.docs.map(d=>num(d.data().at))):[],can('log')?loadAudit().catch(()=>[]):[]]);
 if(id!==requestNo||!owner)return;
 const all=list.flatMap(m=>m.log.map(x=>({...x,m}))).concat(quits.map(t=>({t,k:'quit'})),can('log')?adms:[],acts.map(x=>({...x,m:list.find(m=>m.id===x.by)||{id:x.by,name:x.who}}))).sort((a,b)=>b.t-a.t);
 let term=histWho.toLowerCase(),kind=histWho?'':'some',shown=50;histWho='';
 const card=el('div','','box'),out=el('div','');
 const tools=el('div','','tools two');
 const find=el('input','');find.type='search';find.id='h-who';find.placeholder='이름이나 번호';find.setAttribute('aria-label','회원 이름이나 번호로 찾기');find.value=term;find.oninput=()=>{term=find.value.trim().toLowerCase();shown=50;draw()};
 tools.append(find,pick('h-kind','활동 종류',Object.entries(KIND),kind,v=>{kind=v;shown=50;draw()}));
 card.append(tools,out);box.append(card,el('p','바꾼 항목의 이름만 남고 금액, 주소, 집 이름은 남지 않습니다. 회원마다 최근 80건까지 보이고, 탈퇴는 이름 없이 날짜만 남습니다. 관리자가 바꾼 일은 최근 300건까지 남습니다. 시각은 회원 기기 기준입니다.'));
 function draw(){
  out.replaceChildren();
  const L=all.filter(x=>(!term||x.m&&tag(x.m).toLowerCase().includes(term))&&(!kind||kind==='some'&&kindOf(x.k)!=='visit'||x.k!=='quit'&&kindOf(x.k)===kind||kind==='join'&&x.k==='quit'));
  message('최근순 · '+(term||kind?'고른 활동 ':'활동 ')+L.length.toLocaleString('ko-KR')+'건');
  if(term){const M=list.filter(x=>tag(x).toLowerCase().includes(term)),m=M[0];if(M.length!==1)out.append(el('p',M.length?'맞는 회원 '+M.length+'명입니다. 뒤의 번호까지 적으면 한 명만 보입니다.':'맞는 회원이 없습니다.'));else out.append(el('p',[m.since?'가입 '+when(m.since):'',m.pair?'커플 연결됨':'혼자 이용',m.from?'들어온 길 '+m.from:'',[m.os,m.ver].filter(Boolean).join(' ')].filter(Boolean).join(' · ')),toPeople(m))}
  let day='';
  for(const x of L.slice(0,shown)){
   const k=dayKey(x.t);if(k!==day){day=k;out.append(el('h3',dayText(k)))}
   const line=el('div','','row log'),left=el('div','');
   left.append(el('b',x.k==='quit'?'회원 한 명이 탈퇴했습니다':(DID[x.k]||'활동')+(x.n>1?' ('+x.n+'번)':'')));
   if(x.m)left.append(el('small',tag(x.m)+(Array.isArray(x.f)&&x.f.length?' · '+x.f.slice(0,8).join(', '):'')));
   line.append(left);if(x.k!=='quit')line.append(el('small',kst(x.t).toISOString().slice(11,16)));out.append(line)
  }
  if(!L.length)out.append(el('p','표시할 활동이 없습니다. 다른 회원이나 활동을 골라 보세요.'));
  if(L.length>shown){const b=el('button','더 보기');b.onclick=()=>{shown+=50;draw()};out.append(b)}
 }
 draw()
}
const MENU={home:'홈',map:'지도',fav:'찜',week:'청약',my:'마이',all:'전체 기능',find:'이름으로 찾기',deal:'실거래 순위와 리포트',vs:'비교하기',calc:'대출 계산',tax:'세금 계산',ben:'혜택',route:'방문 순서',talk:'기록',rent:'전세와 월세',deed:'등기부 확인',guide:'계약 체크리스트',calendar:'우리 달력',setting:'내 정보 관리',support:'문의와 답변'};
const WHY={login:'로그인·설치 문제',accuracy:'정보가 정확하지 않음',ux:'사용하기 불편함',privacy:'개인정보가 걱정됨',done:'집을 찾았거나 더 필요하지 않음',other:'기타'};
// 단계 이름은 앱 홈의 순서와 같은 말로 쓴다. 전세와 월세는 jeon1처럼 종류를 붙여 남는다.
const STEPS=['예산','지역','찜','비교','방문','결정','집을 정함'],RENTS=['찾기','방문','특약','계약'];
const stepRows=(list,kind)=>kind?RENTS.map((t,i)=>[i+1+'. '+t,list.filter(m=>m.step===kind+i).length]):STEPS.map((t,i)=>[(i<6?i+1+'. ':'')+t,list.filter(m=>m.step===i).length]);
// 비회원의 이용은 휴대전화 안에만 남아 여기서 셀 수 없다.
const NOGUEST='로그인하지 않고 둘러본 사람은 들어 있지 않습니다.';
// ── 이용 통계 ──
// 기간을 고르고 묶음(요약, 회원, 방문, 기능, 지역과 집, 초대와 문의, 기기, 탈퇴와 오류)마다 숫자 카드, 흐름 그림, 표를 보인다.
// 회원 기록은 날짜별로 최근 100일까지만 남아 있고, 메뉴와 지역은 누구인지 없는 하루 횟수다.
let span='7',jump='',part='sum',ownFrom='',ownTo='',menuPick='';
const SPANS=[['1','오늘'],['7','최근 7일'],['30','최근 30일'],['90','최근 90일'],['m0','이번 달'],['m1','지난달'],['mon','월별 (넉 달)'],['own','기간 직접 지정']];
const PARTS=[['sum','요약'],['mem','회원'],['visit','방문'],['menu','기능'],['area','지역과 집'],['grow','초대와 문의'],['dev','기기와 유입'],['err','탈퇴와 오류']];
const dayOf=k=>Date.parse(k.slice(0,4)+'-'+k.slice(4,6)+'-'+k.slice(6)+'T00:00:00+09:00');
// 고른 기간의 첫날과 끝날(한국 날짜), 그리고 월별인지
function rangeOf(){
 const today=dayStart(Date.now()),ym=dayKey(Date.now()).slice(0,6),first=(y,m)=>Date.parse(y+'-'+String(m).padStart(2,'0')+'-01T00:00:00+09:00'),Y=+ym.slice(0,4),M=+ym.slice(4);
 const back=n=>{const d=new Date(Date.UTC(Y,M-1-n,1));return first(d.getUTCFullYear(),d.getUTCMonth()+1)};
 if(span==='m0')return[back(0),today];
 if(span==='m1')return[back(1),back(0)-DAYMS];
 if(span==='mon')return[back(3),today,true];
 if(span==='own'){const ok=v=>/^\d{4}-\d\d-\d\d$/.test(v)?dayOf(v.replace(/-/g,'')):NaN;let a=ok(ownFrom),b=ok(ownTo);if(!Number.isFinite(a)||!Number.isFinite(b))return[today-6*DAYMS,today];if(a>b)[a,b]=[b,a];b=Math.min(b,today);a=Math.max(Math.min(a,b),b-365*DAYMS);return[a,b]}
 return[today-(+span-1)*DAYMS,today]
}
// 흐름 한 장: 합계와 평균을 숫자로, 구간마다 세운 막대로, 접어 둔 표로 보인다.
function trend(B,unit,name){
 const f=document.createDocumentFragment(),V=B.map(x=>x[1]),total=V.reduce((a,b)=>a+b,0),most=Math.max(0,...V),at=B[V.indexOf(most)]?.[0]||'-';
 if(B.length>1){
  const g=el('div','','cols'),ends=el('div','','axis'),top=Math.max(1,most);g.setAttribute('role','img');g.setAttribute('aria-label',name+' '+B.map(([k,n])=>k+' '+n+unit).join(', '));
  if(B.length>40)g.style.gap='1px';
  for(const [k,n] of B){const c=el('i','');c.style.height=Math.max(2,Math.round(n/top*96))+'px';c.title=k+' '+n.toLocaleString('ko-KR')+unit;if(B.length<=7)c.dataset.n=n;g.append(c)}
  ends.append(el('small',B[0][0]),el('small',most?'최고 '+most.toLocaleString('ko-KR')+unit:''),el('small',B.at(-1)[0]));
  const more=el('details','');more.append(el('summary','표로 보기'),bars(B.slice().reverse().map(([k,n,sub])=>[k,n,sub]),unit,100));
  f.append(g,ends,more)
 }
 return f
}
async function numbers(id,box){
 const [fromT,toT,monthly]=rangeOf(),len=Math.round((toT-fromT)/DAYMS)+1,whole=can('members');
 // 바로 앞의 같은 길이와 견준다. 길면 견주지 않는다.
 const cmp=!monthly&&len<=45,readFrom=cmp?fromT-len*DAYMS:fromT;
 const [list,all,index]=await Promise.all([whole?loadMembers():[],timed((grade==='all'?db.collection('reports').where('at','>=',readFrom).limit(6000):db.collection('reports').where('ev','in',['use','quit']).limit(6000)).get(server),25000).then(s=>s.docs.map(d=>d.data())),fetch('../nat/index.json').then(r=>r.json()).catch(()=>null)]);
 if(id!==requestNo||!owner)return;
 const inside=(t,a=fromT,b=toT)=>t>=a&&t<b+DAYMS,logs=all.filter(x=>inside(num(x.at))),before=cmp?all.filter(x=>inside(num(x.at),readFrom,fromT-DAYMS)):[];
 const used=logs.filter(x=>x.ev==='use'),quits=logs.filter(x=>x.ev==='quit'),asks=grade==='all'?logs.filter(x=>isInquiry(x)&&Object.hasOwn(statusText,x.st)):[];
 const keys=[];for(let t=fromT;t<=toT;t+=DAYMS)keys.push(dayKey(t+36e5));
 // 구간: 날마다, 월별이면 달마다
 const G=monthly?[...new Set(keys.map(k=>k.slice(0,6)))].map(m=>[+m.slice(4)+'월',keys.filter(k=>k.startsWith(m))]):keys.map(k=>[dayText(k).replace(/ .$/,''),[k]]);
 const perDay=(L,t=x=>num(x.at),n=()=>1)=>{const m=new Map();for(const x of L){const k=dayKey(t(x));m.set(k,(m.get(k)||0)+n(x))}return m};
 const series=f=>G.map(([name,K])=>[name,K.reduce((a,k)=>a+f(k),0)]),sumOf=B=>B.reduce((a,x)=>a+x[1],0),N=v=>v.toLocaleString('ko-KR');
 const day=k=>{let u=0,n=0,sec=0;for(const m of list){const d=m.days[k];if(d){u++;n+=num(d.n);sec+=num(d.s)}}return{u,n,s:sec}},DAY=new Map(keys.map(k=>[k,day(k)]));
 const activeIn=K=>list.filter(m=>K.some(k=>m.days[k])).length,alive=activeIn(keys);
 const joinM=perDay(list.filter(m=>m.since),m=>m.since),quitM=perDay(quits),askM=perDay(asks);
 const events=k=>list.flatMap(m=>m.log.filter(x=>x.k===k&&inside(x.t))),inviteM=perDay(events('invite'),x=>x.t,x=>x.n||1),pairM=perDay(events('joined'),x=>x.t);
 const S={join:series(k=>joinM.get(k)||0),quit:series(k=>quitM.get(k)||0),ask:series(k=>askM.get(k)||0),invite:series(k=>inviteM.get(k)||0),pair:series(k=>pairM.get(k)||0),users:G.map(([n,K])=>[n,activeIn(K)]),opens:series(k=>DAY.get(k).n),mins:series(k=>Math.round(DAY.get(k).s/60))};
 // 견줄 앞 기간
 const P=[];if(cmp)for(let t=readFrom;t<fromT;t+=DAYMS)P.push(dayKey(t+36e5));
 const was={users:activeIn(P),opens:P.reduce((a,k)=>a+day(k).n,0),join:list.filter(m=>inside(m.since,readFrom,fromT-DAYMS)).length,quit:before.filter(x=>x.ev==='quit').length,ask:before.filter(x=>isInquiry(x)&&Object.hasOwn(statusText,x.st)).length};
 const vs=(now,k)=>!cmp?'':!(was.users||was.opens||was.join)&&k!=='quit'&&k!=='ask'?'앞 기간 기록 없음':'앞 기간 '+N(was[k]);
 const add=(o,k,n)=>o.set(k,(o.get(k)||0)+n),M=new Map(),MD=new Map(),R=new Map(),SD=new Map(),V=new Map(),HT=new Map(),E=new Map(),AV=new Map(),last=new Map(),info={},sg={},sd={};
 for(const [n,v] of Object.entries(index?.d||{}))for(const [c,x] of Object.entries(v.sg||{})){sg[c]=x[0];sd[c]=n}
 for(const u of used){
  const dk=dayKey(num(u.at)+36e5);
  for(const [k,n] of Object.entries(u.m||{}))if(MENU[k]){add(M,MENU[k],num(n));add(MD,MENU[k]+'|'+dk,num(n))}else if(/^v:v\d+\.\d+$/.test(k))add(AV,k.slice(2),num(n));
  for(const [k,n] of Object.entries(u.r||{})){add(R,sg[k]?(sd[k]+' '+sg[k]):'지역 '+k,num(n));add(SD,sd[k]||'알 수 없는 지역',num(n))}
  for(const [k,x] of Object.entries(u.a||{}))if(Array.isArray(x)){info[k]=[x[2]||'이름 확인 안 됨',x[3]||''];if(num(x[0]))add(V,k,num(x[0]));if(num(x[1]))add(HT,k,num(x[1]))}
  for(const [k,n] of Object.entries(u.e||{})){add(E,k,num(n));last.set(k,Math.max(last.get(k)||0,num(u.at)))}
 }
 const rank=m=>[...m].sort((a,b)=>b[1]-a[1]),homes=m=>rank(m).map(([k,n])=>[info[k][0],n,info[k][1]]),why=count(quits.map(x=>WHY[x.why]||'고르지 않음'));
 const H=Array(24).fill(0),WD=Array(7).fill(0);for(const m of list)for(const k of keys){const d=m.days[k];if(!d)continue;WD[new Date(dayOf(k)+324e5).getUTCDay()]+=num(d.n);for(const [h,n] of Object.entries(d.h||{}))if(H[h]!==undefined)H[h]+=num(n)}
 const known=list.filter(m=>m.step!==null),ways=[['매매',''],['전세','jeon'],['월세','wol']].map(([t,k])=>[t,stepRows(known,k)]),heads=L=>L.reduce((n,x)=>n+x[1],0);
 const rangeText=dayText(keys[0])+' ~ '+dayText(keys.at(-1))+' ('+len+'일)';
 // 위쪽: 기간과 묶음 고르기
 const bar=el('div','','tools two'),get=el('button','엑셀로 받기');get.id='n-get';
 bar.append(pick('n-span','기간',SPANS,span,v=>{span=v;if(v==='own'&&!ownFrom){ownTo=keys.at(-1).replace(/(....)(..)(..)/,'$1-$2-$3');ownFrom=keys[0].replace(/(....)(..)(..)/,'$1-$2-$3')}load()}),get);box.append(bar);
 if(span==='own'){
  const two=el('div','','tools two dates'),mk=(id,name,v,set)=>{const i=el('input','');i.type='date';i.id=id;i.value=v;i.max=dayKey(Date.now()).replace(/(....)(..)(..)/,'$1-$2-$3');i.setAttribute('aria-label',name);i.onchange=()=>{set(i.value);if(ownFrom&&ownTo)load()};return i};
  two.append(mk('n-from','시작 날짜',ownFrom,v=>ownFrom=v),mk('n-to','끝 날짜',ownTo,v=>ownTo=v));box.append(two)
 }
 const chips=el('div','','chips');chips.setAttribute('role','tablist');chips.setAttribute('aria-label','통계 묶음');
 const mine=PARTS.filter(([k])=>whole||['menu','area','err'].includes(k));if(!mine.some(x=>x[0]===part))part=mine[0][0];
 if(jump==='faults')part='err';
 for(const [k,t] of mine){const b=btn(t,()=>{part=k;draw()});b.dataset.part=k;b.setAttribute('role','tab');chips.append(b)}
 const out=el('div','','parts');box.append(chips,el('p',rangeText+(monthly?' · 달마다 묶어 보입니다':'')),out);
 const card=(t,...x)=>{const c=el('div','','box');c.append(el('h2',t),...x);out.append(c);return c};
 const flow=(t,B,unit,cards,note)=>card(t,tiles(cards),trend(B,unit,t),...(note?[el('p',note)]:[]));
 const avg=(B,unit)=>[monthly?'한 달 평균':'하루 평균',(Math.round(sumOf(B)/Math.max(1,B.length)*10)/10).toLocaleString('ko-KR')+unit];
 const verCard=()=>card('쓰고 있는 앱 판',AV.size?bars(share([...AV].sort((a,b)=>b[0].localeCompare(a[0],'en',{numeric:true}))),'번',8):el('p','아직 쌓인 기록이 없습니다. 새 판부터 셉니다.'),el('p','기기 한 대가 하루에 한 번으로 세어집니다. 누구인지는 남기지 않습니다.'));
 const draws={
  sum(){
   card('한눈에',tiles([['이용한 회원',N(alive)+'명',vs(alive,'users')],['접속',N(sumOf(S.opens))+'번',vs(0,'opens')],['새 가입',N(sumOf(S.join))+'명',vs(0,'join')],['탈퇴',N(quits.length)+'명',vs(0,'quit')],['문의',grade==='all'?N(asks.length)+'건':'-',grade==='all'?vs(0,'ask'):'관리자만'],['초대 링크',N(sumOf(S.invite))+'번','']]),el('p',NOGUEST+(span==='1'?' 오늘은 아직 끝나지 않았습니다.':'')));
   flow('이용한 회원',S.users,'명',[['기간 전체',N(alive)+'명'],avg(S.users,'명'),['전체 회원',N(list.length)+'명']]);
   const top=rank(M).slice(0,5);card('많이 쓴 기능 다섯',top.length?bars(top):el('p','아직 쌓인 기록이 없습니다.'))
  },
  mem(){
   const end=keys.at(-1),K=n=>{const L=[];for(let i=0;i<n;i++)L.push(dayKey(toT-i*DAYMS+36e5));return L},d=activeIn([end]),w=activeIn(K(7)),mo=activeIn(K(30));
   card('활성 회원',tiles([['하루 ('+dayText(end).replace(/ .$/,'')+')',N(d)+'명'],['7일',N(w)+'명'],['30일',N(mo)+'명']]),el('p',mo?'30일 동안 온 회원 가운데 '+Math.round(d/mo*100)+'%가 이날 왔습니다. 기간의 끝날을 기준으로 거슬러 셉니다.':'아직 쌓인 기록이 없습니다.'));
   flow('새 가입',S.join,'명',[['합계',N(sumOf(S.join))+'명',vs(0,'join')],avg(S.join,'명'),['전체 회원',N(list.length)+'명']],'이력 기능이 생긴 뒤 앱을 연 회원만 셉니다.');
   flow('탈퇴',S.quit,'명',[['합계',N(quits.length)+'명',vs(0,'quit')],avg(S.quit,'명'),['가입에서 탈퇴를 뺀 수',N(sumOf(S.join)-quits.length)+'명']],'탈퇴는 누구인지 없이 날짜와 까닭만 남습니다.');
   const today=dayKey(Date.now()),old=list.filter(m=>Object.keys(m.days).some(k=>k<today)),back=old.filter(m=>Object.keys(m.days).length>1);
   card('다시 찾아오는 회원',el('p',old.length?'어제까지 한 번이라도 온 '+old.length+'명 가운데 '+back.length+'명이 다른 날 다시 왔습니다. ('+Math.round(back.length/old.length*100)+'%) 기간과 상관없이 셉니다.':'하루가 지나야 셀 수 있습니다.'));
   card('어느 단계에 멈춰 있나',el('p','회원마다 지금 해야 할 단계입니다. 기간과 상관없이 셉니다. 전월세를 나눠 세기 전 판을 마지막으로 쓴 회원은 매매에 들어 있습니다.'),...ways.flatMap(([t,L])=>[el('h3',t+' '+heads(L)+'명'),...(heads(L)?[bars(L,'명',7)]:[])]))
  },
  visit(){
   const u=keys.reduce((a,k)=>a+DAY.get(k).u,0),sec=keys.reduce((a,k)=>a+DAY.get(k).s,0);
   flow('접속',S.opens,'번',[['합계',N(sumOf(S.opens))+'번',vs(0,'opens')],avg(S.opens,'번'),['한 사람 하루',u?(Math.round(sumOf(S.opens)/u*10)/10)+'번':'-']]);
   flow('이용 시간',S.mins,'분',[['합계',stay(sec)],['한 사람 하루',u?stay(sec/u):'-'],avg(S.mins,'분')],'화면을 보며 누르거나 넘긴 동안만 잽니다.');
   const top=Math.max(1,...H),chart=el('div','','hours');chart.setAttribute('role','img');chart.setAttribute('aria-label','시간대별 접속 '+H.map((n,h)=>h+'시 '+n+'번').join(', '));
   H.forEach((n,h)=>{const c=el('i','');c.style.height=Math.max(2,Math.round(n/top*90))+'px';c.title=h+'시 '+n+'번';chart.append(c)});
   const axis=el('div','','axis');for(const t of ['0시','6시','12시','18시','24시'])axis.append(el('small',t));
   const peak=H.indexOf(Math.max(...H));card('몇 시에 많이 쓰나',chart,axis,el('p',H.some(Boolean)?peak+'시에 가장 많이 열었습니다. ('+H[peak]+'번)':'아직 쌓인 기록이 없습니다.'));
   card('무슨 요일에 많이 쓰나',WD.some(Boolean)?bars([1,2,3,4,5,6,0].map(i=>['일월화수목금토'[i]+'요일',WD[i]]),'번',7):el('p','아직 쌓인 기록이 없습니다.'))
  },
  menu(){
   const core=['지도','찜','대출 계산','청약','전세와 월세','비교하기'];
   card('핵심 기능',tiles(core.map(t=>[t,N(M.get(t)||0)+'회'])),el('p','누구인지 남기지 않고 하루 횟수만 셉니다.'));
   const names=rank(M).map(x=>x[0]);if(!names.includes(menuPick))menuPick=names[0]||'';
   if(menuPick){const B=series(k=>MD.get(menuPick+'|'+k)||0),c=card('기능 하나의 흐름',pick('n-menu','기능',names.map(n=>[n,n]),menuPick,v=>{menuPick=v;draw()}),tiles([['합계',N(sumOf(B))+'회'],avg(B,'회'),['전체에서',Math.round(sumOf(B)/Math.max(1,sumOf([...M]))*100)+'%']]),trend(B,'회',menuPick))}
   card('기능별 사용',bars(share(rank(M)),'회',20))
  },
  area(){
   card('시도별 관심',bars(share(rank(SD)),'회',17),el('p','지도와 목록에서 본 지역의 횟수입니다.'));
   card('많이 보는 지역',bars(rank(R)));card('많이 보는 집',bars(homes(V)));card('많이 찜한 집',bars(homes(HT)))
  },
  grow(){
   flow('초대 링크 만들기',S.invite,'번',[['합계',N(sumOf(S.invite))+'번'],avg(S.invite,'번'),['연결된 회원',N(list.filter(m=>m.pair).length)+'명']],'회원마다 최근 활동 80건 안에서 셉니다. 링크를 어디에 붙였는지는 남지 않습니다.');
   flow('함께 볼 사람과 연결',S.pair,'번',[['합계',N(sumOf(S.pair))+'번'],avg(S.pair,'번'),['초대에서 연결까지',sumOf(S.invite)?Math.round(sumOf(S.pair)/sumOf(S.invite)*100)+'%':'-']]);
   if(grade==='all')flow('문의',S.ask,'건',[['합계',N(asks.length)+'건',vs(0,'ask')],['답을 기다림',N(asks.filter(x=>x.st==='wait').length)+'건'],['답변 완료',N(asks.filter(x=>x.st==='done').length)+'건']]);
   else card('문의',el('p','문의 수는 문의 화면에서 봅니다.'))
  },
  dev(){
   verCard();
   card('들어온 길',el('p','가입할 때 한 번만 남습니다. 홍보 주소 끝에 ?from=이름 을 붙이면 그 이름으로 셉니다. 기간과 상관없이 셉니다.'),bars(share(count(list.filter(m=>m.from).map(m=>m.from))),'명'));
   const fresh=list.filter(m=>inside(m.since));card('이 기간에 가입한 회원이 들어온 길',bars(share(count(fresh.filter(m=>m.from).map(m=>m.from))),'명'));
   card('휴대전화 종류',bars(share(count(list.filter(m=>m.os).map(m=>m.os))),'명'),el('h3','운영체제 판'),bars(share(count(list.filter(m=>m.os).map(m=>m.os+(m.ver?' '+m.ver:'')))),'명'),el('h3','기종'),bars(share(count(list.map(m=>m.model||'알 수 없음 (아이폰은 기종을 알려 주지 않음)'))),'명'))
  },
  err(){
   if(!whole)verCard();
   card('탈퇴 이유',el('p','탈퇴 '+quits.length+'명 · 누구인지는 남기지 않습니다.'),bars(why,'명'));
   const B=series(k=>used.filter(u=>dayKey(num(u.at)+36e5)===k).reduce((a,u)=>a+Object.values(u.e||{}).reduce((x,y)=>x+num(y),0),0));
   const c=card('앱 오류',tiles([['합계',N(sumOf(B))+'건'],avg(B,'건'),['종류',N(E.size)+'가지']]),trend(B,'건','앱 오류'),el('p',E.size?'앞의 숫자는 오류가 난 앱 판입니다. 지금 판에서 나지 않으면 이미 고친 것일 수 있습니다.':'이 기간에 남은 오류가 없습니다.'),...(E.size?[bars(rank(E).map(([k,n])=>[k,n,'마지막 '+when(last.get(k))]),'건')]:[]));c.id='faults'
  }
 };
 function draw(){out.replaceChildren();for(const b of chips.children)b.setAttribute('aria-selected',b.dataset.part===part?'true':'false');draws[part]()}
 draw();
 if(jump){$(jump)?.scrollIntoView({block:'start'});jump=''}
 get.onclick=()=>{
  const T=[['가보니 이용 통계',rangeText,'받은 때 '+when(Date.now())],[]],more=(t,rows,h='수')=>T.push([],[t,h],...rows);
  if(whole)T.push([monthly?'달':'날짜','이용한 회원','접속','이용 시간(분)','새 가입','탈퇴','문의','초대 링크','연결'],...G.map(([n,K],i)=>[monthly?n:K[0].replace(/(....)(..)(..)/,'$1-$2-$3'),S.users[i][1],S.opens[i][1],S.mins[i][1],S.join[i][1],S.quit[i][1],grade==='all'?S.ask[i][1]:'',S.invite[i][1],S.pair[i][1]]),[],['시각','접속'],...H.map((n,h)=>[h+'시',n]),[],['요일','접속'],...[1,2,3,4,5,6,0].map(i=>['일월화수목금토'[i],WD[i]]));
  more('기능',rank(M),'횟수');T.push([],['기능별 '+(monthly?'달':'날짜'),...G.map(([n,K])=>monthly?n:K[0].slice(4,6)+'-'+K[0].slice(6))],...rank(M).map(([name])=>[name,...G.map(([,K])=>K.reduce((a,k)=>a+(MD.get(name+'|'+k)||0),0))]));
  more('시도',rank(SD),'횟수');more('지역',rank(R),'횟수');T.push([],['많이 보는 집','본 횟수','위치'],...homes(V));T.push([],['많이 찜한 집','찜한 횟수','위치'],...homes(HT));
  if(whole){more('지금 단계',ways.flatMap(([t,L])=>L.map(([n,c])=>[t+' '+n,c])),'회원');more('들어온 길',count(list.filter(m=>m.from).map(m=>m.from)),'회원');more('운영체제',count(list.filter(m=>m.os).map(m=>m.os+(m.ver?' '+m.ver:''))),'회원');more('기종',count(list.filter(m=>m.model).map(m=>m.model)),'회원')}
  more('앱 판',[...AV],'기기와 날');more('탈퇴 이유',why,'명');more('앱 오류',rank(E),'건');
  saveSheet('가보니-통계-'+keys[0]+'-'+keys.at(-1),T);note('이용 통계 내려받기 ('+keys.length+'일)');message('표 파일로 내려받았습니다. 엑셀에서 열립니다.')
 };
 message('메뉴, 지역, 집, 오류는 누구인지 남기지 않고 횟수만 셉니다.'+(all.length>=6000||list.length>=LIMIT?' 기록이 많아 일부만 셌습니다.':'')+(whole&&len>100?' 회원의 날짜별 기록은 최근 100일까지만 남아 있습니다.':''))
}
// ── 앱 바꾸기 ──
const changes={spots:['나만의 맛집','회원이 올린 가게를 보고 승인하거나 거절합니다'],shops:['가게 등록','사장님인지 확인하고 앱에 올리거나 내립니다'],posts:['공개 글 신고','신고가 들어온 글을 보고 가리거나 다시 보입니다'],notice:['홈 공지','첫 화면 위에 한 줄로 알립니다'],promo:['배너 관리','광고 자리 네 곳에 올리고 내립니다'],mail:['마케팅 소식','수신에 동의한 회원에게만 앱 안에서 보입니다'],picks:['고른 집 소개','추천 순위와 따로 세 곳까지 보입니다'],flags:['기능 켜고 끄기','잠시 쉬게 할 기능을 고릅니다'],rates:['계산 기준값','대출 계산에 쓰는 은행 금리를 고칩니다'],ab:['두 화면 비교','반씩 나눠 보여 주고 어느 쪽을 더 누르는지 봅니다'],faq:['자주 묻는 질문','마이에 보이는 질문과 답을 고칩니다'],fresh:['자료 갱신 확인','실거래와 공공 자료가 제때 들어왔는지 봅니다']};
// 지금 회원 화면에 걸려 있는 것. 읽지 못한 것은 null로 두고 그대로 알린다.
async function hanging(){
 const names=['notice','banners','msg','picks','flags','rates','ab','faq'],got=await Promise.all(names.map(k=>readDoc('pub/'+k).catch(e=>{if(denied(e))throw e;return null}))),v=Object.fromEntries(names.map((k,i)=>[k,got[i]])),o={},days=t=>Math.max(0,Math.floor((Date.now()-t)/DAYMS));
 const put=(key,doc,f)=>{o[key]=v[doc]?f(v[doc]):{off:true,t:'지금 상태를 확인하지 못했습니다'}};
 put('notice','notice',x=>{const t=x.at?.toMillis?.()||0;return x.text&&x.end&&Date.now()>x.end?{t:'기간이 끝나 보이지 않음: '+x.text}:x.text?{on:1,t:x.text+(x.end?' · '+dayText(dayKey(x.end))+'까지':''),days:t?days(t):0,end:x.end}:{t:'걸린 공지 없음'}});
 put('promo','banners',x=>{const L=Object.keys(x.slots||{}).filter(k=>positions[k]&&x.slots[k]);return L.length?{on:1,t:L.map(k=>positions[k].split(' · ')[0]).join(', ')+' '+L.length+'곳에 게시 중'}:{t:'걸린 배너 없음'}});
 put('mail','msg',x=>x.id&&!(x.end&&Date.now()>x.end)?{on:1,t:x.title+(x.end?' · '+dayText(dayKey(x.end))+'까지':'')}:{t:'보이는 소식 없음'});
 put('picks','picks',x=>{const n=Array.isArray(x.list)?x.list.length:0;return n?{on:1,t:n+'곳 소개 중'}:{t:'고른 집 없음'}});
 put('flags','flags',x=>{const L=(Array.isArray(x.off)?x.off:[]).filter(k=>FLAGS[k]);return L.length?{on:1,rest:1,t:'쉬는 중: '+L.map(k=>FLAGS[k]).join(', ')}:{t:'모든 기능이 켜져 있음'}});
 put('rates','rates',x=>{const L=['bank','rent'].filter(k=>x[k]);return L.length?{on:1,t:L.map(k=>(k==='bank'?'주택담보대출 ':'전세대출 ')+x[k].r+'% ('+x[k].ym+')').join(', ')}:{t:'처음 값으로 계산 중'}});
 put('ab','ab',x=>x.id&&ABS[x.slot]?{on:1,t:ABS[x.slot][0]+' 비교 중 · '+(days(num(x.at))+1)+'일째'}:{t:'비교하는 것 없음'});
 put('faq','faq',x=>{const n=Array.isArray(x.list)?x.list.length:0;return n?{on:1,t:'고친 질문 '+n+'개'}:{t:'처음 내용 그대로'}});
 return o
}
async function change(id,box){
 const c=el('div','','box'),[now]=await Promise.all([hanging()]);if(id!==requestNo||!owner)return;
 for(const [k,[t,d]] of Object.entries(changes)){if(!may(k))continue;const b=el('button','','row'),l=el('div','');const st=now[k];l.append(el('b',t),el('small',st?.on||st?.off?st.t:d));b.append(l);if(st?.on)b.append(el('span',st.rest?'쉬는 중':['rates','faq'].includes(k)?'바꿈':'보이는 중','pill '+(st.rest?'wait':'done')));b.append(el('span','›'));b.onclick=()=>openTab(k);c.append(b)}
 box.append(c);const on=Object.keys(now).filter(k=>now[k].on&&may(k)).length;message((on?'지금 '+on+'가지를 바꿔 두었습니다.':'지금은 처음 상태 그대로입니다.')+' 바꾸면 앱을 열어 둔 회원에게도 바로 보입니다. 바꾼 일은 활동 이력에 남습니다.')
}
// 바꾼 사람과 항목을 내 활동 이력에 남긴다. 실패해도 바꾼 내용에는 영향이 없다.
// 새 저장 규칙에서는 고치거나 지울 수 없는 작업 기록 묶음(audit)에 남긴다.
const stampNow=()=>firebase.firestore.FieldValue.serverTimestamp(),myName=()=>(members?.find(m=>m.id===owner)?.name||auth.currentUser?.displayName||'관리자').slice(0,20);
const entry=(what,k='adm')=>({by:owner,at:stampNow(),k,f:String(what).slice(0,400),who:myName()});
function note(what){
 if(audited)return timed(db.collection('audit').add(entry(what))).then(()=>true,()=>false);
 const ref=db.doc('stats/'+owner);
 return timed(db.runTransaction(async tx=>{const s=await tx.get(ref),old=s.exists?s.data():{};tx.set(ref,{...old,name:old.name||'관리자',adm:[...(Array.isArray(old.adm)?old.adm:[]),{t:Date.now(),k:'adm',f:[what]}].slice(-300)});return true})).then(()=>true,()=>false)
}
const loadAudit=(n=300)=>timed(db.collection('audit').orderBy('at','desc').limit(n).get(server),20000).then(s=>s.docs.map(d=>{const v=d.data();return{t:v.at?.toMillis?.()||0,k:'adm',kind:v.k,f:[String(v.f||'')],by:v.by,who:typeof v.who==='string'&&v.who||'관리자'}}));
// 방금 저장한 한 가지는 그 자리에서 앞의 값으로 되돌릴 수 있다.
// 그사이 다른 창에서 바꿨으면 되돌리지 않고 알린다.
async function undoLine(seq,path,old,done){
 const mine=tab;let now;try{now=await readDoc(path)}catch{return}
 if(seq!==epoch||!owner||tab!==mine||saving)return;
 $('undo')?.remove();const b=el('button','방금 바꾼 것 되돌리기');b.type='button';b.id='undo';
 b.onclick=()=>put(path,now,old,'방금 바꾼 것을 되돌릴까요?\n'+done,'되돌림: '+done,false);
 $('status').append(el('br',''),b)
}
async function put(path,before,next,ask,done,undo=true){
 if(saving||!owner||!confirm(ask))return;
 const seq=epoch,ref=db.doc(path);let later;busy(true);message('변경 내용을 저장하고 있습니다.');
 try{
  // 바꾼 것과 작업 기록을 한 묶음으로 저장해, 기록 없이 바뀌는 일이 없게 한다.
  await guardedSave(seq,ref,(tx,snap)=>{if(stable(snap.data()||{})!==stable(before))throw Error('conflict');next===null?tx.delete(ref):tx.set(ref,next);if(audited)tx.set(db.collection('audit').doc(),entry(done))});
  if(seq!==epoch)return;
  panelDirty=false;if(!audited)note(done);await load('저장했습니다. '+done);if(undo&&seq===epoch&&owner)later=()=>undoLine(seq,path,before,done)
 }catch(e){
  if(seq!==epoch)return;
  if(denied(e))lock('저장 권한을 다시 확인하세요.',true);
  else message(e.message==='conflict'?'다른 창에서 변경했습니다. 새로고침 후 확인하세요.':'저장 결과를 확인하지 못했습니다. 연결을 확인하세요.',true)
 }finally{if(seq===epoch)busy(false);later?.()}
}
const readDoc=async p=>(await timed(db.doc(p).get(server))).data()||{};
function field(box,id,name,value,more={}){const l=el('label',name);l.htmlFor=id;const i=Object.assign(document.createElement(more.rows?'textarea':'input'),more);i.id=id;i.value=value??'';i.addEventListener('input',()=>{panelDirty=true});box.append(l,i);return i}
function acts(box,...list){const b=el('div','','bar ends');for(const [t,f,main,off] of list){const x=el('button',t,main?'primary':'');x.type='button';x.disabled=!!off;x.onclick=f;b.append(x)}box.append(b)}
const FLAGS={deal:'실거래 순위와 동네 리포트',tax:'부동산 세금 계산',ben:'받을 수 있는 혜택',week:'청약 일정',route:'방문 순서'};
async function flags(id,box,ok){
 const v=await readDoc('pub/flags');if(id!==requestNo||!owner)return;
 const off=new Set(Array.isArray(v.off)?v.off:[]),c=el('div','','box');
 for(const [k,t] of Object.entries(FLAGS)){const l=el('label','','switch'),i=el('input','');i.type='checkbox';i.checked=!off.has(k);i.onchange=()=>{panelDirty=true;i.checked?off.delete(k):off.add(k)};l.append(el('span',t),i);c.append(l)}
 acts(c,['저장',()=>put('pub/flags',v,{off:[...off].filter(k=>FLAGS[k])},off.size?[...off].map(k=>FLAGS[k]).join(', ')+' 기능을 쉬게 할까요?':'모든 기능을 켤까요?',off.size?'쉬는 기능: '+[...off].map(k=>FLAGS[k]).join(', '):'모든 기능 켜기'),true]);
 box.append(c);message(ok||'끈 기능은 목록에서 빠지고, 눌러도 쉬고 있다고 알립니다. 회원 자료는 그대로입니다.')
}
async function rates(id,box,ok){
 const v=await readDoc('pub/rates');if(id!==requestNo||!owner)return;
 const c=el('div','','box'),set={};
 for(const [k,t,base] of [['bank','은행 주택담보대출 금리 (연 %)','처음 값 5.44%, 은행연합회 2026.11 공시의 5대 은행 가운데 가장 높은 값'],['rent','은행 전세대출 금리 (연 %)','처음 값 4.2%, 가정한 값']]){
  c.append(el('h2',k==='bank'?'집 살 때':'전세 살 때'),el('p',v[k]?'지금 '+v[k].r+'% · '+v[k].src+' · '+v[k].ym:'지금 '+base));
  set[k]=[field(c,'r-'+k,t,v[k]?.r,{type:'number',step:'0.01',min:1,max:15,inputMode:'decimal'}),field(c,'s-'+k,'출처',v[k]?.src,{maxLength:30,placeholder:'은행연합회 공시'}),field(c,'m-'+k,'기준 월',v[k]?.ym,{type:'month',placeholder:'2026-12'})]
 }
 const read=()=>{const o={};for(const k of ['bank','rent']){const [r,s,m]=set[k].map(i=>i.value.trim());if(!r&&!s&&!m)continue;const n=Number(r);if(!(n>=1&&n<=15)||!s||!/^\d{4}-\d{2}$/.test(m))return null;o[k]={r:Math.round(n*100)/100,src:s,ym:m}}return o};
 acts(c,['처음 값으로',()=>put('pub/rates',v,{},'두 금리를 처음 값으로 되돌릴까요?','계산 금리를 처음 값으로'),false,!Object.keys(v).length],['저장',()=>{const o=read();if(!o||!Object.keys(o).length){message('금리는 1에서 15 사이로, 출처와 기준 월까지 함께 적어 주세요.',true);return}put('pub/rates',v,o,'모든 회원의 대출 계산이 바뀝니다. '+Object.entries(o).map(([k,x])=>(k==='bank'?'주택담보대출 ':'전세대출 ')+x.r+'%').join(', ')+'로 저장할까요?','계산 금리: '+Object.entries(o).map(([k,x])=>(k==='bank'?'주택담보대출 ':'전세대출 ')+x.r+'%').join(', '))},true]);
 box.append(c);message(ok||'출처와 기준 월은 회원의 계산 화면에도 보입니다. 디딤돌과 보금자리론 같은 정책 대출은 표가 여러 줄이라 여기서 바꾸지 않습니다.')
}
async function picks(id,box,ok){
 const [v,index]=await Promise.all([readDoc('pub/picks'),timed(fetch('../nat/index.json').then(r=>r.json()))]);if(id!==requestNo||!owner)return;
 const list=(Array.isArray(v.list)?v.list:[]).map(x=>({...x})),c=el('div','','box'),now=el('div',''),find=el('div','','box'),hits=el('div','');
 const save=(next,ask,done)=>put('pub/picks',v,{list:next},ask,done);
 c.append(el('h2','지금 고른 집'));if(!list.length)c.append(el('p','고른 집이 없습니다.'));
 list.forEach((x,i)=>{const r=el('div','','row'),l=el('div','');l.append(el('b',x.n),el('small',x.rg+(x.why?' · '+x.why:'')));const b=el('button','빼기');b.onclick=()=>save(list.filter((_,j)=>j!==i),x.n+' 단지를 뺄까요?','고른 집에서 뺌: '+x.n);r.append(l,b);c.append(r)});
 find.append(el('h2','집 고르기'));
 const area=pick('p-area','시도',Object.keys(index.d).map(k=>[k,k]),Object.keys(index.d)[0],()=>{hits.replaceChildren()}),l=el('label','시도');l.htmlFor='p-area';find.append(l,area);
 const name=field(find,'p-name','단지 이름','',{maxLength:30}),why=field(find,'p-why','고른 까닭 (선택, 사실만)','',{maxLength:40});
 acts(find,['찾기',async()=>{
  const t=name.value.replace(/\s/g,'').toLowerCase();if(t.length<2){message('단지 이름을 두 글자 넘게 적어 주세요.',true);return}
  hits.replaceChildren(el('p','찾고 있습니다.'));
  try{const L=await timed(fetch('../nat/'+Number(index.d[area.value].f)+'.json').then(r=>r.json()),30000);if(id!==requestNo)return;
   const F=L.filter(a=>a.exact&&a.tr?.length&&String(a.n).replace(/\s/g,'').toLowerCase().includes(t));hits.replaceChildren(el('p',F.length?F.length+'곳을 찾았습니다.'+(F.length>20?' 앞의 20곳만 보입니다.':''):'그 이름의 아파트를 찾지 못했습니다. 최근 거래가 있고 위치를 아는 아파트만 고를 수 있습니다.'));
   for(const a of F.slice(0,20)){const r=el('div','','row'),d=el('div','');d.append(el('b',a.n),el('small',a.rg));const b=el('button','고르기');b.disabled=list.length>=3||list.some(x=>x.id===a.id);b.onclick=()=>save([...list,{id:a.id,n:a.n,rg:a.rg,why:why.value.trim()}],a.n+' 단지를 고른 집에 넣을까요?','고른 집에 넣음: '+a.n);r.append(d,b);hits.append(r)}
  }catch{hits.replaceChildren(el('p','단지 자료를 불러오지 못했습니다.'))}
 },true]);find.append(hits);
 box.append(c,find);message(ok||'그 지역을 고른 회원에게만 보입니다. 돈을 받고 올리는 집은 여기가 아니라 배너에 광고로 올려야 합니다.')
}
async function mail(id,box,ok){
 const v=await readDoc('pub/msg');if(id!==requestNo||!owner)return;
 const people=await loadMembers();if(id!==requestNo||!owner)return;
 const c=el('div','','box'),live=v.id&&!(v.end&&Date.now()>v.end);
 c.append(el('h2','지금 소식'),el('p',live?v.title+(v.end?' · '+dayText(dayKey(v.end))+'까지':''):'보이는 소식이 없습니다.'),el('p','지금 받을 수 있는 회원 '+people.filter(m=>m.mkt).length+'명 · 수신 동의 기준'));
 if(v.id){const s=await timed(db.collection('reports').where('at','>=',dayStart(num(v.at)||Date.now())).limit(3000).get(server));if(id!==requestNo)return;let a=0,b=0;for(const d of s.docs){const m=d.data().m||{};a+=num(m['msgv:'+v.id]);b+=num(m['msgo:'+v.id])}c.append(tiles([['본 사람',a+'명'],['누른 사람',b+'명'],['열람률',a?Math.round(b/a*100)+'%':'-']]))}
 c.append(el('h2','새 소식'));
 const t=field(c,'g-title','제목','',{maxLength:40}),b=field(c,'g-body','내용 (선택)','',{maxLength:120,rows:3}),u=field(c,'g-url','연결 주소 (선택)','',{type:'url',placeholder:'https://',maxLength:300}),d=field(c,'g-days','며칠 동안 보일까요','7',{type:'number',min:1,max:30});
 acts(c,['내리기',()=>put('pub/msg',v,{},'지금 소식을 내릴까요?','마케팅 소식 내림'),false,!live],['소식 올리기',()=>{
  const title=t.value.trim(),url=u.value.trim(),n=Math.round(Number(d.value));let good=!!title&&n>=1&&n<=30;if(url)try{good=good&&new URL(url).protocol==='https:'}catch{good=false}
  if(!good){message('제목을 적고, 주소는 https로 시작하게, 기간은 1일에서 30일로 적어 주세요.',true);return}
  put('pub/msg',v,{id:Date.now().toString(36),title,body:b.value.trim(),url,at:Date.now(),end:dayStart(Date.now())+n*DAYMS-1},'수신에 동의한 회원에게 이 소식을 보일까요?\n'+title,'마케팅 소식 올림: '+title)},true]);
 box.append(c);message(ok||'"(광고) 가보니" 표시와 그만 받기 단추가 저절로 붙습니다. 밤 9시부터 아침 8시까지는 야간 수신에 따로 동의한 회원에게만 보입니다. 휴대전화 알림으로는 가지 않습니다.')
}
async function faq(id,box,ok){
 const v=await readDoc('pub/faq');if(id!==requestNo||!owner)return;
 const base=window.HC_FAQ||[],own=Array.isArray(v.list)&&v.list.length>0,L=(own?v.list.map(x=>[x.q,x.a]):base).map(x=>[...x]),c=el('div','','box'),area=el('div','');
 const draw=()=>{area.replaceChildren();L.forEach((x,i)=>{
  const h=el('div','','bar qa');h.append(el('h2',(i+1)+'번'));
  const up=el('button','위로'),del=el('button','빼기');up.disabled=!i;up.onclick=()=>{[L[i-1],L[i]]=[L[i],L[i-1]];panelDirty=true;draw()};del.onclick=()=>{if(confirm('이 질문을 뺄까요? 저장해야 바뀝니다.\n'+(x[0]||'빈 질문'))){L.splice(i,1);panelDirty=true;draw()}};
  const s=el('span','');s.append(up,' ',del);h.append(s);area.append(h);
  const q=field(area,'q-'+i,'질문',x[0],{maxLength:40}),a=field(area,'a-'+i,'답',x[1],{maxLength:300,rows:4});q.oninput=()=>{x[0]=q.value};a.oninput=()=>{x[1]=a.value}
 })};draw();c.append(area);
 const add=el('button','질문 더하기');add.onclick=()=>{if(L.length>=20){message('스무 개까지 넣을 수 있습니다.',true);return}L.push(['','']);panelDirty=true;draw();$('q-'+(L.length-1)).focus()};c.append(add);
 acts(c,['처음 내용으로',()=>put('pub/faq',v,{},'처음에 있던 질문과 답으로 되돌릴까요?','자주 묻는 질문을 처음 내용으로'),false,!own],['저장',()=>{
  const list=L.map(x=>({q:x[0].trim(),a:x[1].trim()}));if(!list.length||list.some(x=>!x.q||!x.a)){message('질문과 답을 모두 적어 주세요.',true);return}
  put('pub/faq',v,{list},'모든 회원에게 보이는 질문과 답을 바꿀까요?','자주 묻는 질문 고침 ('+list.length+'개)')},true]);
 box.append(c);message(ok||'마이의 자주 묻는 질문에 이 순서대로 보입니다.')
}
const getFile=u=>timed(fetch(u,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()})).catch(()=>null);
// 실거래 자료가 제때 들어왔는지. 매매는 하루, 전세는 이틀이 넘으면 늦은 것으로 본다.
async function sales(){
 const [st,rent,chk]=await Promise.all([getFile('../nat/status.json'),getFile('../rent/11110.json'),getFile('../nat/verify.json')]);
 const at=s=>{const m=/^(\d\d)\.(\d\d)\.(\d\d)(?: (\d\d):(\d\d))?/.exec(s||'');return m?Date.parse('20'+m[1]+'-'+m[2]+'-'+m[3]+'T'+(m[4]||'00')+':'+(m[5]||'00')+':00+09:00'):NaN};
 // 수집 한 번이 실패해도 앱은 마지막에 올린 자료를 그대로 보인다. 늦었는지는 그 자료의 때로 본다.
 const t=at(st?.published?.at||st?.at),r=at(rent?.upd),full=!!st&&st.regions?.[0]===st.regions?.[1];
 const L=[
  {name:'매매',sub:st?(st.published?.at?'지금 보이는 자료 '+st.published.at:'확인 '+st.at)+' · 전국 '+st.regions?.[0]+'/'+st.regions?.[1]+'곳'+(st.ok===false?' · '+st.at+' 수집은 마치지 못해 다음 차례에 다시 받습니다':''):'자료를 열지 못했습니다',good:st&&t?Date.now()-t<DAYMS&&full:null},
  {name:'전세',sub:rent?'확인 '+rent.upd+' · 서울 종로구 기준':'자료를 열지 못했습니다',good:r?Date.now()-r<2*DAYMS:null},
  // 날마다 몇 곳씩 국토교통부 원자료를 새로 받아 견준 결과(auto/verify.py).
  {name:'원자료와 견주기',sub:chk?'확인 '+chk.at+' · 같음 '+chk.same.toLocaleString()+'건 · 해제됐는데 남음 '+chk.left+'건 · 원자료에 없음 '+chk.gone+'건 · 아직 안 들어옴 '+chk.new+'건':'자료를 열지 못했습니다',good:chk?Date.now()-at(chk.at)<2*DAYMS&&chk.left+chk.gone<=Math.max(3,chk.same/200):null}
 ];
 L.places=st?.places;return L
}
async function fresh(id,box){
 const [deals,facts]=await Promise.all([sales(),getFile('../facts/index.json')]);if(id!==requestNo||!owner)return;
 const line=(c,name,sub,good)=>{const r=el('div','','row log'),l=el('div','');l.append(el('b',name),el('small',sub));r.append(l,el('span',good===null?'확인 못 함':good?'제때':'늦음','pill '+(good===null?'':good?'done':'wait')));c.append(r)};
 const c=el('div','','box'),p=el('div','','box');c.append(el('h2','실거래 신고 자료'));
 for(const x of deals)line(c,x.name,x.sub,x.good);
 c.append(el('p','매매는 하루, 전세는 이틀 넘게 새 자료를 올리지 못하면 늦음으로 봅니다. 지역별 단지 수는 현황에 있습니다.'));
 p.append(el('h2','공공 자료'));
 const F={population:'인구',homes:'단지 목록',supply:'입주 예정',schools:'학교',unsold:'미분양',prices:'공시가격',zones:'초등학교 통학구역',managed:'단지 기본 정보'};
 for(const [k,name] of Object.entries(F)){const x=facts?.[k],d=Date.parse(x?.checked||'');line(p,name,x?'기준 '+String(x.asOf).replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3').replace(/-/g,'.')+' · 확인 '+x.checked.replace(/-/g,'.'):'자료를 열지 못했습니다',d?Date.now()-d<35*DAYMS:null)}
 p.append(el('p','기준은 기관이 정한 날짜이고 확인은 우리가 새 자료가 있는지 본 날입니다. 35일 넘게 확인하지 못하면 늦음으로 봅니다.'));
 box.append(c,p);
 if(grade==='all'){
  const g=el('div','','box'),W=[['nat','실거래 매매'],['rent','전세와 월세'],['facts','공공 자료'],['walk','역과 학교까지 걷는 시간']];
  g.append(el('h2','다시 수집하기'),el('p','수집은 깃허브에서 돌아갑니다. 아래 단추로 수집 화면을 열고 오른쪽의 Run workflow를 누르면 바로 다시 모읍니다. 이 화면에 깃허브 열쇠를 두지 않으려고 여기서 바로 돌리지는 않습니다.'));
  const two=el('div','','picks2');for(const [f,t] of W){const a=el('a',t+' 수집 화면','linkbtn');a.href='https://github.com/geunhyukyang-afk/home-map/actions/workflows/'+f+'.yml';a.target='_blank';a.rel='noopener';two.append(a)}
  g.append(two);box.append(g)
 }
 message('조회 시각 · '+when(Date.now())+' (한국 시간)')
}
const ABS={home:['홈 순서','안내를 먼저 (지금)','맞는 집을 먼저'],card:['추천 집 단추 글','자세히 보기 (지금)',''],msg:['마케팅 소식 제목','올린 제목 (지금)','']};
async function ab(id,box,ok){
 const v=await readDoc('pub/ab');if(id!==requestNo||!owner)return;
 const c=el('div','','box');let sum='';
 if(v.id&&ABS[v.slot]){
  const s=await timed(db.collection('reports').where('at','>=',dayStart(num(v.at))).limit(3000).get(server),20000);if(id!==requestNo||!owner)return;
  const n={a:[0,0],b:[0,0]};for(const d of s.docs)for(const g of ['a','b']){const m=d.data().m||{};n[g][0]+=num(m['abv:'+v.id+':'+g]);n[g][1]+=num(m['abo:'+v.id+':'+g])}
  const pct=([x,y])=>x?Math.round(y/x*1000)/10+'%':'-',S=ABS[v.slot],name={a:S[1],b:v.b||S[2]};
  c.append(el('h2','비교 중: '+S[0]),el('p','시작 '+when(v.at)));
  for(const g of ['a','b'])c.append(el('h3',(g==='a'?'가. ':'나. ')+name[g]),tiles([['본 사람',n[g][0]+'명'],['누른 사람',n[g][1]+'명'],['누른 비율',pct(n[g])]]));
  const [x1,y1]=n.a,[x2,y2]=n.b,p=(y1+y2)/(x1+x2||1),se=Math.sqrt(p*(1-p)*(1/(x1||1)+1/(x2||1))),z=se?(y2/(x2||1)-y1/(x1||1))/se:0;
  c.append(el('p',Math.min(x1,x2)<100?'양쪽 모두 100명이 볼 때까지는 우연일 수 있어 판단하지 않습니다.':Math.abs(z)>=1.96?(z>0?'나':'가')+' 쪽을 더 많이 눌렀고, 우연일 가능성은 낮습니다. (100번 가운데 5번 이하)':'아직 뚜렷한 차이가 없습니다.'));
  sum=S[0]+' 가 '+pct(n.a)+'('+x1+'명) 나 '+pct(n.b)+'('+x2+'명)';
  acts(c,['비교 끝내기',()=>put('pub/ab',v,{},'비교를 끝낼까요? 모든 회원이 지금 화면을 보게 되고, 결과는 활동 이력에 남습니다.','두 화면 비교 끝냄: '+sum),true])
 }else{
  c.append(el('h2','새 비교'));let slot='home';
  const l=el('label','무엇을 비교할까요');l.htmlFor='x-slot';const area=el('div','');
  const draw=()=>{area.replaceChildren(el('p','가. '+ABS[slot][1]));if(slot==='home')area.append(el('p','나. '+ABS.home[2]));else field(area,'x-b',slot==='card'?'나. 바꿔 볼 단추 글':'나. 바꿔 볼 제목','',{maxLength:slot==='card'?12:40});if(slot==='msg')area.append(el('p','자세히 보기 주소가 있는 소식이 올라가 있어야 누른 사람을 셀 수 있습니다.'))};
  c.append(l,pick('x-slot','비교할 곳',Object.entries(ABS).map(([k,x])=>[k,x[0]]),slot,x=>{slot=x;draw()}),area);draw();
  acts(c,['비교 시작',async()=>{
   const b=slot==='home'?'':$('x-b').value.trim();if(slot!=='home'&&!b){message('바꿔 볼 글을 적어 주세요.',true);return}
   if(slot==='msg'){const m=await readDoc('pub/msg').catch(()=>({}));if(!m.id||!m.url||m.end&&Date.now()>m.end){message('주소가 있는 마케팅 소식을 먼저 올려 주세요.',true);return}}
   put('pub/ab',v,{id:Date.now().toString(36),slot,b,at:Date.now()},'회원을 반씩 나눠 비교할까요? · '+ABS[slot][0],'두 화면 비교 시작: '+ABS[slot][0]+(b?' · '+b:''))},true])
 }
 box.append(c);message(ok||'한 번에 하나만 비교합니다. 같은 회원은 늘 같은 쪽을 보고, 누구인지는 남기지 않습니다.')
}
// ── 회원 목록 ──
// 이름(가린 것), 가입일, 마지막 이용, 상태만 보인다. 소득, 자산, 위치, 찜한 집은 여기에도 없다.
let memQ='',memF='',memSort='seen',memOpen='';
const MEMF=[['','모든 회원'],['today','오늘 이용'],['new','7일 안에 가입'],['quiet','30일 넘게 안 옴'],['stop','이용 멈춤'],['mkt','소식 수신 동의'],['pair','둘이 연결됨'],['staff','운영진']];
const stepText=v=>v===null?'':Number.isInteger(v)?'매매 '+(STEPS[v]||''):(v.startsWith('jeon')?'전세 ':'월세 ')+(RENTS[+v.slice(-1)]||'');
async function memberList(id,box,ok){
 const [list,off,roles]=await Promise.all([loadMembers(),timed(db.collection('blocked').limit(500).get(server)).then(s=>new Map(s.docs.map(d=>[d.id,d.data()])),()=>new Map()),readDoc('config/roles').catch(()=>({}))]);
 if(id!==requestNo||!owner)return;
 const who=roles.who||{},today=dayKey(Date.now()),week=dayStart(Date.now())-6*DAYMS,month=Date.now()-30*DAYMS;
 const state=m=>off.has(m.id)?['이용 멈춤','wait']:admins.includes(m.id)?['관리자','done']:PRESET[who[m.id]?.g]?[RANK[who[m.id].g],'done']:m.seen&&m.seen<month?['쉬는 중','']:['이용 중',''];
 const F={today:m=>m.days[today],new:m=>m.since>=week,quiet:m=>m.seen&&m.seen<month,stop:m=>off.has(m.id),mkt:m=>m.mkt,pair:m=>m.pair,staff:m=>admins.includes(m.id)||who[m.id]};
 const c=el('div','','box'),out=el('div',''),tools=el('div','','tools two'),tools2=el('div','','tools two');let shown=30;
 box.append(tiles([['전체 회원',list.length+(list.length>=LIMIT?'명+':'명')],['오늘 이용',list.filter(F.today).length+'명'],['7일 가입',list.filter(F.new).length+'명']]));
 const find=el('input','');find.type='search';find.id='m-find';find.placeholder='이름이나 번호';find.setAttribute('aria-label','회원 이름이나 번호로 찾기');find.value=memQ;find.oninput=()=>{memQ=find.value.trim();shown=30;draw()};
 tools.append(find,pick('m-filter','회원 거르기',MEMF,memF,v=>{memF=v;shown=30;draw()}));
 tools2.append(pick('m-sort','차례',[['seen','최근에 이용한 차례'],['since','최근에 가입한 차례'],['name','이름 차례']],memSort,v=>{memSort=v;draw()}));
 if(grade==='all'){const get=btn('엑셀로 받기',()=>saveMembers(list,get));tools2.append(get)}
 c.append(tools,tools2,out);box.append(c,el('p','이름은 가려서 보이고, 소득, 자산, 위치, 찜한 집은 관리자 화면 어디에도 없습니다. 탈퇴한 회원은 이름 없이 날짜만 활동 이력에 남습니다. 이력 기능이 생긴 뒤 앱을 연 회원만 보입니다.'));
 function draw(){
  out.replaceChildren();const q=memQ.toLowerCase();
  const L=list.filter(m=>(!q||tag(m).toLowerCase().includes(q))&&(!memF||F[memF](m))).sort(memSort==='name'?(a,b)=>a.name.localeCompare(b.name,'ko'):(a,b)=>b[memSort]-a[memSort]);
  message(ok||(q||memF?'고른 회원 ':'회원 ')+L.length.toLocaleString('ko-KR')+'명');ok='';
  for(const m of L.slice(0,shown)){
   const r=el('button','','row'),l=el('div',''),[st,cls]=state(m);r.type='button';r.setAttribute('aria-expanded',memOpen===m.id?'true':'false');
   l.append(el('b',tag(m)),el('small',dates(m)));r.append(l,el('span',st,'pill '+cls));r.onclick=()=>{memOpen=memOpen===m.id?'':m.id;draw()};out.append(r);
   if(memOpen!==m.id)continue;
   const d=el('div','','detail'),recent=m.log.filter(x=>kindOf(x.k)!=='visit').slice(-3).reverse();
   const facts=[['가입',m.since?when(m.since):'모름'],['마지막 이용',m.seen?when(m.seen):'기록 없음'],['이용한 날',Object.keys(m.days).length+'일 (최근 100일 안)'],['함께 보기',m.pair?'둘이 연결됨':'혼자 이용'],['소식 수신',m.mkt?'동의':'동의 안 함'],['지금 단계',stepText(m.step)||'기록 없음'],['들어온 길',m.from||'기록 없음'],['기기',[m.os,m.ver,m.model].filter(Boolean).join(' ')||'기록 없음']];
   if(off.has(m.id))facts.unshift(['멈춘 까닭',(STOPS[off.get(m.id).why]||STOPS.other)+' · '+when(off.get(m.id).at)]);
   const dl=el('dl','');for(const [k,v] of facts){dl.append(el('dt',k),el('dd',v))}d.append(dl);
   if(recent.length)d.append(el('h3','최근에 한 일'),...recent.map(x=>el('p',dayText(dayKey(x.t))+' · '+(DID[x.k]||'활동')+(Array.isArray(x.f)&&x.f.length?' ('+x.f.slice(0,4).join(', ')+')':''))));
   const go=el('div','','picks2');go.append(btn('활동 이력 보기',()=>{histWho=m.name+' · '+m.id.slice(-4);openTab('history')}));
   if(may('people')&&m.id!==owner)go.append(btn(off.has(m.id)?'멈춤 풀기':'이용 멈추기',()=>{pickWho=m.id;openTab('people')}));
   if(grade==='all'&&audited&&m.id!==owner)go.append(btn('권한 주기',()=>{pickWho=m.id;openTab('staff')}));
   d.append(go);out.append(d)
  }
  if(!L.length)out.append(el('p',q||memF?'맞는 회원이 없습니다.':'아직 회원 기록이 없습니다.'));
  if(L.length>shown)out.append(btn('더 보기 ('+(L.length-shown)+'명 남음)',()=>{shown+=30;draw()}))
 }
 draw()
}
// ── 회원 멈춤 ──
// 멈춤은 blocked/{계정}에 둔다. 회원 자료는 보지도 지우지도 않는다.
const STOPS={spam:'광고나 도배',abuse:'다른 사람에게 피해를 줌',fake:'거짓 신고나 문의',other:'이용 약관을 지키지 않음'};
let pickWho='',ruled=false;
const dates=m=>(m.since?'가입 '+dayText(dayKey(m.since)):'가입일 모름')+' · '+(m.seen?'마지막 이용 '+dayText(dayKey(m.seen)):'이용 기록 없음');
function toPeople(m){const d=el('div','');if(m.id===owner||!ruled||!may('people'))return d;const b=el('button','이용 멈추기');b.type='button';b.onclick=()=>{pickWho=m.id;openTab('people')};d.append(b);return d}
const rulesReady=()=>timed(db.collection('blocked').limit(1).get(server)).then(()=>ruled=true,e=>{if(denied(e))return ruled=false;throw e});
const btn=(t,f)=>{const b=el('button',t);b.type='button';b.onclick=f;return b};
const line=(c,t,sub,b)=>{const r=el('div','','row log'),l=el('div','');l.append(el('b',t),el('small',sub));r.append(l);if(b)r.append(b);c.append(r)};
// 이름이나 번호로 한 사람을 고른다. 고르면 show(회원)을 부른다.
function finder(c,list,id,show){
 const find=el('input','');find.type='search';find.id=id;find.placeholder='이름이나 번호';find.setAttribute('aria-label','회원 이름이나 번호로 찾기');
 const out=el('div','');c.append(find,out);
 const draw=()=>{
  out.replaceChildren();const q=find.value.trim().toLowerCase();
  if(q)pickWho='';
  const L=pickWho?list.filter(m=>m.id===pickWho):q?list.filter(m=>tag(m).toLowerCase().includes(q)):[];
  if(!L.length){if(q||pickWho)out.append(el('p','맞는 회원이 없습니다.'));return}
  if(L.length>1){for(const m of L.slice(0,10)){const b=btn('',()=>{find.value='';pickWho=m.id;draw()}),l=el('div','');b.className='row';l.append(el('b',tag(m)),el('small',dates(m)));b.append(l,el('span','›'));out.append(b)}if(L.length>10)out.append(el('p','더 있습니다. 뒤의 번호까지 적어 주세요.'));return}
  out.append(el('h3',tag(L[0])),el('p',dates(L[0])));show(L[0],out)
 };
 find.oninput=draw;draw();return draw
}
async function people(id,box,ok){
 const got=await Promise.all([loadMembers(),timed(db.collection('blocked').limit(500).get(server)),readDoc('config/roles')]).catch(e=>{if(denied(e))return null;throw e});
 if(id!==requestNo||!owner)return;
 if(!got){box.append(el('p','저장 규칙을 바꾼 뒤에 쓸 수 있습니다.'));message('아직 준비 중입니다.');return}
 const [list,stops,roles]=got,off=new Map(stops.docs.map(d=>[d.id,d.data()])),who=roles.who||{},name=uid=>{const m=list.find(x=>x.id===uid);return m?tag(m):label(uid)};
 const release=uid=>put('blocked/'+uid,off.get(uid),null,name(uid)+' 회원이 다시 쓸 수 있게 할까요?','이용 멈춤 풀기: '+name(uid),false);
 const c=el('div','','box');c.append(el('h2','회원 고르기'));
 finder(c,list,'p-who',(m,out)=>{
  if(m.id===owner){out.append(el('p','내 계정은 멈출 수 없습니다.'));return}
  if(admins.includes(m.id)||who[m.id]){out.append(el('p','관리자와 운영진은 멈출 수 없습니다. 먼저 계정과 권한에서 권한을 거두어 주세요.'));return}
  if(off.has(m.id)){acts(out,['다시 쓰게 하기',()=>release(m.id),true]);return}
  let why='spam';const l=el('label','멈추는 까닭');l.htmlFor='p-why';out.append(l,pick('p-why','멈추는 까닭',Object.entries(STOPS),why,v=>{why=v}));
  acts(out,['이용 멈추기',()=>put('blocked/'+m.id,{},{at:Date.now(),why},tag(m)+' 회원의 이용을 멈출까요?\n회원에게 까닭이 보이고, 자료는 그대로 남습니다. 언제든 다시 풀 수 있습니다.','이용 멈춤: '+tag(m)+' ('+STOPS[why]+')',false)])
 });
 const a=el('div','','box');
 a.append(el('h2','멈춘 회원 '+off.size+'명'));if(!off.size)a.append(el('p','멈춘 회원이 없습니다.'));
 for(const [uid,x] of off)line(a,name(uid),(STOPS[x.why]||STOPS.other)+' · '+when(x.at),btn('풀기',()=>release(uid)));
 box.append(c,a);message(ok||'회원의 소득, 자산, 찜한 집은 관리자도 볼 수 없습니다.')
}
// ── 계정과 권한 ──
// 관리자만 연다. 권한을 바꾸면 같은 묶음으로 작업 기록이 남고, 저장 규칙이 기록 없는 변경을 받지 않는다.
async function staff(id,box,ok){
 const info=el('div','','box');info.append(el('h2','등급과 처음 권한'));
 const rowOf=(t,sub)=>{const r=el('div','','row log'),l=el('div','');l.append(el('b',t),el('small',sub));r.append(l);return r};
 info.append(rowOf('관리자','모든 기능. 계정과 권한 관리, 회원 정보 파일 받기는 관리자만 합니다'),rowOf('운영자',permText(PRESET.ops)),rowOf('부운영자',permText(PRESET.sub)),el('p','등급은 처음 체크해 둘 묶음입니다. 계정마다 항목을 더하거나 뺄 수 있고, 실제로 열리는 것은 체크한 항목입니다. 어느 등급도 회원의 소득, 자산, 위치, 찜한 집은 볼 수 없습니다.'));
 if(!audited){box.append(info,el('p','권한을 주고 거두는 일은 저장 규칙을 바꾼 뒤에 쓸 수 있습니다.'));message('아직 준비 중입니다.');return}
 const [list,roles,top,past]=await Promise.all([loadMembers(),readDoc('config/roles'),readDoc('config/admins'),timed(db.collection('audit').where('k','==','role').limit(200).get(server)).then(s=>s.docs.map(d=>d.data()).sort((a,b)=>(b.at?.toMillis?.()||0)-(a.at?.toMillis?.()||0)),()=>null)]);
 if(id!==requestNo||!owner)return;
 const who=roles.who||{},tops=Array.isArray(top.uids)?top.uids:[],name=uid=>{const m=list.find(x=>x.id===uid);return m?tag(m):label(uid)};
 // 한 번에 저장: 작업 기록, 권한 목록, (대표만) 관리자 명단. 그사이 다른 창에서 바뀌었으면 멈춘다.
 async function grant(uid,g,p){
  const was=tops.includes(uid)?'all':roleOf({exists:true,data:()=>roles},uid)?.g||'',t=name(uid);
  const say=g==='all'?'관리자 지정: '+t:g?'권한: '+t+' '+RANK[g]+' ('+permText(p)+')':'권한 거둠: '+t+(was?' (앞 등급 '+RANK[was]+')':'');
  if(saving||!confirm(g==='all'?t+' 계정을 관리자로 정할까요?\n모든 기능을 쓰고 운영자와 부운영자의 권한을 바꿀 수 있게 됩니다.':g?t+' 계정에 이 권한을 줄까요?\n'+RANK[g]+' · '+permText(p):t+' 계정의 권한을 모두 거둘까요?'))return;
  const seq=epoch,R=db.doc('config/roles'),A=db.doc('config/admins');busy(true);message('권한을 저장하고 있습니다.');
  try{
   await guardedSave(seq,R,(tx,snap)=>{
    if(stable(snap.data()||{})!==stable(roles))throw Error('conflict');
    const log=db.collection('audit').doc(),next={...who};delete next[uid];if(g&&g!=='all')next[uid]={g,p};
    tx.set(log,entry(say,'role'));tx.set(R,{who:next,log:log.id});
    if(g==='all'||was==='all'){const ids=tops.filter(x=>x!==uid);if(g==='all')ids.push(uid);tx.set(A,{...top,uids:ids,log:log.id})}
   });
   if(seq!==epoch)return;
   pickWho='';panelDirty=false;await load('저장했습니다. '+say)
  }catch(e){
   if(seq!==epoch)return;
   message(denied(e)?'저장이 막혔습니다. 내 권한이 바뀌었는지 새로고침으로 확인해 주세요.':e.message==='conflict'?'다른 창에서 변경했습니다. 새로고침 후 확인하세요.':'저장 결과를 확인하지 못했습니다. 연결을 확인하세요.',true)
  }finally{if(seq===epoch)busy(false)}
 }
 const now=el('div','','box'),L=Object.keys(who).map(uid=>[uid,roleOf({exists:true,data:()=>roles},uid)]).filter(x=>x[1]);
 now.append(el('h2','권한을 가진 계정 '+(tops.length+L.length)+'명'));
 const open=uid=>btn('바꾸기',()=>{pickWho=uid;draw();$('s-who').scrollIntoView({block:'center'})});
 tops.forEach((uid,i)=>line(now,name(uid),i?'관리자 · 모든 권한':'대표 관리자 · 모든 권한. 이 화면에서 바꿀 수 없습니다',i&&boss?open(uid):null));
 for(const [uid,r] of L)line(now,name(uid),RANK[r.g]+' · '+permText(r.p),open(uid));
 if(!L.length&&tops.length<2)now.append(el('p','지금은 대표 관리자 한 명뿐입니다. 아래에서 계정을 골라 권한을 주세요.'));
 const c=el('div','','box');c.append(el('h2','계정 골라 권한 주기'));
 const draw=finder(c,list,'s-who',(m,out)=>{
  const cur=tops.includes(m.id)?'all':roleOf({exists:true,data:()=>roles},m.id);
  if(m.id===owner){out.append(el('p','내 권한은 내가 바꿀 수 없습니다. 관리자 자리가 비지 않게 하려는 것입니다.'));return}
  if(m.id===tops[0]){out.append(el('p','대표 관리자는 이 화면에서 바꿀 수 없습니다.'));return}
  if(cur==='all'&&!boss){out.append(el('p','관리자를 정하고 빼는 일은 대표 관리자만 합니다.'));return}
  let g=cur==='all'?'all':cur?.g||'',P=new Set(cur&&cur!=='all'?cur.p:[]);
  const l=el('label','등급');l.htmlFor='s-rank';
  const choices=[['','권한 없음 (회원)'],['sub','부운영자'],['ops','운영자']];if(boss&&tops.length<5||cur==='all')choices.push(['all','관리자 (모든 권한)']);
  const checks=el('div',''),hint=el('p','');
  const paint=()=>{
   checks.replaceChildren();checks.hidden=!g||g==='all';
   hint.textContent=g==='all'?'관리자는 모든 기능을 쓰고 운영자와 부운영자의 권한을 바꿉니다. 믿을 수 있는 사람에게만 주세요.':g?'처음 권한에서 더하거나 뺄 수 있습니다. 계정과 권한 관리, 회원 정보 파일 받기는 줄 수 없습니다.':'권한이 없으면 관리자 화면에 들어올 수 없습니다.';
   if(checks.hidden)return;
   for(const [k,[t,d]] of Object.entries(PERMS)){
    const w=el('label','','switch check'),tx=el('span',''),i=el('input','');i.type='checkbox';i.id='s-p-'+k;i.checked=P.has(k);
    tx.append(el('b',t),el('small',d+(PRESET[g].includes(k)?'':' · 처음 권한 아님')));
    i.onchange=()=>{i.checked?P.add(k):P.delete(k);if(k==='stop'&&i.checked&&!P.has('members')){P.add('members');paint()}if(k==='members'&&!i.checked&&P.has('stop')){P.delete('stop');paint()}panelDirty=true};
    w.append(tx,i);checks.append(w)
   }
  };
  out.append(l,pick('s-rank','등급',choices,g,v=>{g=v;P=new Set(PRESET[v]||[]);panelDirty=true;paint()}),hint,checks);paint();
  acts(out,['권한 저장',()=>{
   const p=Object.keys(PERMS).filter(k=>P.has(k)).sort(),same=g==='all'?cur==='all':g?cur&&cur!=='all'&&cur.g===g&&stable(cur.p)===stable(p):!cur;
   if(same){message('지금 권한과 같습니다.');return}
   if(g&&g!=='all'&&!p.length){message('권한 항목을 하나 이상 골라 주세요. 모두 거두려면 등급을 권한 없음으로 바꿉니다.',true);return}
   grant(m.id,g,p)},true],...(cur?[['권한 모두 거두기',()=>grant(m.id,'',[])]]:[]))
 });
 const h=el('div','','box');h.append(el('h2','권한을 바꾼 기록'));
 if(!past)h.append(el('p','기록을 불러오지 못했습니다.'));else if(!past.length)h.append(el('p','아직 바꾼 일이 없습니다.'));
 for(const x of (past||[]).slice(0,30))line(h,x.f,(x.who||'관리자')+' · '+String(x.by||'').slice(-4)+' · '+when(x.at));
 h.append(el('p','이 기록은 누구도 고치거나 지울 수 없습니다.'));
 box.append(now,c,info,h);message(ok||'권한은 저장하는 즉시 적용됩니다. 권한이 바뀐 사람의 화면은 바로 잠기고 다시 확인합니다.')
}
// ── 관리자 작업 기록 ──
async function log(id,box){
 const [L,list]=await Promise.all([audited?loadAudit(500):[],can('members')?loadMembers().catch(()=>[]):[]]);
 if(id!==requestNo||!owner)return;
 const all=L.concat(can('members')?adms.map(x=>({...x,by:x.m.id,who:x.m.name})):[]).sort((a,b)=>b.t-a.t);
 let term='',kind='',shown=50;const c=el('div','','box'),out=el('div',''),tools=el('div','','tools two');
 const find=el('input','');find.type='search';find.id='l-find';find.placeholder='사람이나 바꾼 일';find.setAttribute('aria-label','사람이나 바꾼 일로 찾기');find.oninput=()=>{term=find.value.trim().toLowerCase();shown=50;draw()};
 tools.append(find,pick('l-kind','기록 종류',[['','모든 기록'],['role','권한 변경만'],['adm','그 밖의 작업']],kind,v=>{kind=v;shown=50;draw()}));
 const get=btn('엑셀로 받기',()=>{saveSheet('가보니-관리자-작업기록-'+dayKey(Date.now()),[['때','사람','계정 끝 번호','종류','한 일'],...view().map(x=>[when(x.t),x.who,String(x.by||'').slice(-4),x.kind==='role'?'권한 변경':'작업',x.f.join(', ')])]);note('관리자 작업 기록 내려받기')});
 const view=()=>all.filter(x=>(!kind||(x.kind==='role')===(kind==='role'))&&(!term||(x.who+' '+String(x.by||'').slice(-4)+' '+x.f.join(' ')).toLowerCase().includes(term)));
 function draw(){
  out.replaceChildren();const V=view();let day='';
  message('최근순 · '+V.length.toLocaleString('ko-KR')+'건'+(L.length>=500?' (최근 500건까지)':''));
  for(const x of V.slice(0,shown)){
   const k=dayKey(x.t);if(k!==day){day=k;out.append(el('h3',dayText(k)))}
   const r=el('div','','row log'),l=el('div','');l.append(el('b',x.f.join(', ')),el('small',x.who+' · '+String(x.by||'').slice(-4)));r.append(l);
   if(x.kind==='role')r.append(el('span','권한','pill wait'));r.append(el('small',kst(x.t).toISOString().slice(11,16)));out.append(r)
  }
  if(!V.length)out.append(el('p','표시할 기록이 없습니다.'));
  if(V.length>shown)out.append(btn('더 보기',()=>{shown+=50;draw()}))
 }
 c.append(tools,out);box.append(c,get,el('p',audited?'공지, 배너, 설정, 회원 멈춤, 권한 변경, 파일 내려받기가 남습니다. 새 기록은 누구도 고치거나 지울 수 없습니다.':'저장 규칙을 바꾸기 전이라 예전 방식의 기록만 보입니다.'));draw()
}
// 공개 글 신고. 개인 정보나 몸이 드러났다는 신고는 이미 모두에게 가려져 있고, 나머지는 아직 보인다.
async function flagged(){
 const s=await timed(db.collection('flags').limit(300).get(server)),M=new Map();
 for(const d of s.docs){const v=d.data();if(typeof v.post!=='string')continue;const t=v.at?.toMillis?.()||0,x=M.get(v.post)||{id:v.post,list:[]};x.list.push({ref:d.ref,k:v.k,why:String(v.why||''),t});M.set(v.post,x)}
 const L=await Promise.all([...M.values()].map(async x=>{const p=await timed(db.doc('posts/'+x.id).get(server));return{...x,post:p.exists?p.data():null}}));
 // 가렸다가 다시 보이게 한 글은 그 뒤에 온 신고만 남긴다.
 return L.map(x=>({...x,list:x.list.filter(f=>!(x.post?.on>f.t&&f.k==='now'))})).filter(x=>x.list.length).sort((a,b)=>Math.max(...b.list.map(f=>f.t))-Math.max(...a.list.map(f=>f.t)))
}
// 추천 맛집 신고(pickflags). 규칙을 게시하기 전에는 읽을 수 없으므로 없는 것으로 본다.
async function pickFlagged(){
 let s;try{s=await timed(db.collection('pickflags').limit(300).get(server))}catch(e){if(denied(e))return [];throw e}
 const M=new Map();for(const d of s.docs){const v=d.data();if(typeof v.pick!=='string')continue;const x=M.get(v.pick)||{id:v.pick,list:[]};x.list.push({ref:d.ref,k:v.k,why:String(v.why||''),t:v.at?.toMillis?.()||0});M.set(v.pick,x)}
 const last=x=>Math.max(...x.list.map(f=>f.t));
 return (await Promise.all([...M.values()].map(async x=>{const p=await timed(db.doc('picks/'+x.id).get(server));return{...x,pick:p.exists?p.data():null}}))).sort((a,b)=>last(b)-last(a))
}
function pickBoxes(L,box){
 const end=async(x,on,ask,done)=>{
  if(saving||!confirm(ask))return;const seq=epoch;busy(true);
  try{const w=db.batch();if(on!=null&&x.pick)w.update(db.doc('picks/'+x.id),{on});if(on===0)w.set(db.doc('pickhold/'+x.id),{uid:x.pick.uid});if(on===1)w.delete(db.doc('pickhold/'+x.id));for(const f of x.list)w.delete(f.ref);w.delete(db.doc('pickads/'+x.id));if(audited)w.set(db.collection('audit').doc(),entry(done));await timed(w.commit());if(seq!==epoch)return;if(!audited)note(done);await load('저장했습니다. '+done)}
  catch{if(seq===epoch)message('저장 결과를 확인하지 못했습니다. 새로고침 후 확인하세요.',true)}finally{if(seq===epoch)busy(false)}
 };
 for(const x of L){
  const c=el('div','','box'),p=x.pick,N=new Map();for(const f of x.list)N.set(f.why||'까닭 없음',(N.get(f.why||'까닭 없음')||0)+1);
  c.append(el('h2',!p?'이미 내린 추천':p.on===1?'지금 보이는 추천':'가려진 추천'),el('p',[...N].map(([w,n])=>w+' '+n+'명').join(', ')+' · '+when(Math.max(...x.list.map(f=>f.t)))));
  if(p){
   c.append(el('b',p.n),el('p',[p.ar,p.t].filter(Boolean).join(' · ')));if(p.s)c.append(el('p',p.s));
   if(p.on===1)acts(c,['문제없음',()=>end(x,null,'이 추천을 그대로 둘까요?','추천 신고 확인: 그대로 둠')],['모두에게 가리기',()=>end(x,0,'이 추천을 모두에게 가릴까요? 올린 사람은 이 가게를 다시 올릴 수 없습니다.','추천을 가림'),true]);
   else acts(c,['다시 보이기',()=>end(x,1,'이 추천을 다시 보이게 할까요?','가린 추천을 다시 보임')],['가린 채로 두기',()=>end(x,null,'가린 채로 두고 신고를 마칠까요?','추천 신고 확인: 가린 채로 둠'),true])
  }else acts(c,['신고 마치기',()=>end(x,null,'올린 사람이 이미 내린 추천입니다. 신고를 마칠까요?','추천 신고 확인: 이미 내려감'),true]);
  box.append(c)
 }
}
async function posts(id,box,ok){
 const [L,K]=await Promise.all([flagged(),pickFlagged()]);if(id!==requestNo||!owner)return;
 const end=async(x,next,ask,done)=>{
  if(saving||!confirm(ask))return;const seq=epoch;busy(true);
  try{const w=db.batch();if(next&&x.post)w.update(db.doc('posts/'+x.id),next);if(!(next?.on>0))for(const f of x.list)w.delete(f.ref);if(audited)w.set(db.collection('audit').doc(),entry(done));await timed(w.commit());if(seq!==epoch)return;if(!audited)note(done);await load('저장했습니다. '+done)}
  catch{if(seq===epoch)message('저장 결과를 확인하지 못했습니다. 새로고침 후 확인하세요.',true)}finally{if(seq===epoch)busy(false)}
 };
 for(const x of L){
  const c=el('div','','box'),p=x.post;c.append(el('h2',!p?'이미 내린 글':p.on>0?'지금 보이는 글':'가려진 글'),el('p',[...new Set(x.list.map(f=>f.why||'까닭 없음'))].join(', ')+' · 신고 '+x.list.length+'건 · '+when(Math.max(...x.list.map(f=>f.t)))));
  if(p){
   if(p.place)c.append(el('b',p.place));if(p.text)c.append(el('p',p.text));for(const t of Array.isArray(p.stops)?p.stops:[])if(t?.n||t?.t)c.append(el('p',[t.n,t.t].filter(Boolean).join(' · ')));
   for(const k of Array.isArray(p.pics)?p.pics:[]){const i=el('img','');i.alt='신고된 글의 사진';i.style.cssText='display:block;max-width:240px;max-height:240px;margin:8px 0;border-radius:8px';db.doc('postpics/'+k).get(server).then(s=>{const d=s.data()?.d;if(/^data:image\/jpeg;base64,/.test(d||''))i.src=d;else i.remove()},()=>i.replaceWith(el('small','사진을 불러오지 못했습니다')));c.append(i)}
   const now=Date.now(),show={on:now,uo:p.uid+'_'+now,pk:p.pid?p.pid+'_'+now:''},hide={on:0,uo:'',pk:''};
   if(p.on>0)acts(c,['문제없음',()=>end(x,null,'이 글을 그대로 둘까요?','공개 글 신고 확인: 그대로 둠')],['모두에게 가리기',()=>end(x,hide,'이 글을 모두에게 가릴까요?','공개 글을 가림'),true]);
   else acts(c,['다시 보이기',()=>end(x,show,'이 글을 다시 보이게 할까요?','가린 공개 글을 다시 보임')],['가린 채로 두기',()=>end(x,null,'가린 채로 두고 신고를 마칠까요?','공개 글 신고 확인: 가린 채로 둠'),true])
  }else acts(c,['신고 마치기',()=>end(x,null,'쓴 사람이 이미 내린 글입니다. 신고를 마칠까요?','공개 글 신고 확인: 이미 내려감'),true]);
  box.append(c)
 }
 if(K.length){box.append(el('h2','추천 맛집 신고 '+K.length+'곳'));pickBoxes(K,box)}
 if(!L.length&&!K.length)box.append(el('p','확인할 신고가 없습니다.'));
 message(ok||'개인 정보나 몸이 드러났다는 신고는 모두에게 바로 가려집니다. 나머지는 신고한 사람에게만 안 보입니다.')
}
// 나만의 맛집: 회원이 올린 가게를 보고 승인하거나 거절한다. 승인한 것만 회원에게 보인다.
async function spots(id,box,ok){
 const K=MySpot.keeper(db,firebase.firestore.FieldValue),[L,live]=await Promise.all([timed(K.waiting()),timed(K.live())]),left=live.length?await timed(K.left(live)):new Set();if(id!==requestNo||!owner)return;
 const byId=new Map(live.map(x=>[x.id,x]));
 const run=async(f,ask,done)=>{
  if(saving||!confirm(ask))return;const seq=epoch;busy(true);
  try{await timed(f(tx=>{if(audited)tx.set(db.collection('audit').doc(),entry(done))}),30000);if(seq!==epoch)return;if(!audited)note(done);await load('저장했습니다. '+done)}
  catch(e){if(seq===epoch)message(e.message==='changed'?'그 사이 신청이 바뀌었습니다. 새로고침 후 확인하세요.':e.message==='owner'?'올린 사람과 내려 달라는 사람이 다릅니다. 그대로 두기를 눌러 주세요.':e.message==='max'?'올릴 수 있는 수를 다 채웠습니다. 오래된 곳을 먼저 내려 주세요.':'저장 결과를 확인하지 못했습니다. 새로고침 후 확인하세요.',true)}finally{if(seq===epoch)busy(false)}
 };
 const link=(u,t)=>{const a=el('a',t);a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-flex;align-items:center;min-height:44px;margin-right:16px';return a};
 const facts=(c,s)=>{c.append(el('p',s.k));if(s.s)c.append(el('p','“'+s.s+'”'));const n=s.n.replace(/[,/]/g,' ');c.append(link('https://map.kakao.com/link/map/'+encodeURIComponent(n)+','+s.ll.join(),'지도에서 자리 보기'),link('https://map.kakao.com/link/search/'+encodeURIComponent(n),'카카오맵에서 이름 찾기'))};
 const whyBox=()=>{const i=el('input','');i.maxLength=200;i.placeholder='거절하는 까닭 (올린 회원에게 보입니다)';i.setAttribute('aria-label','거절하는 까닭');i.style.cssText='width:100%;margin-top:12px';return i};
 box.append(el('h2','승인할 곳 '+L.length+'곳'));
 for(const r of L){
  const c=el('div','','box');
  if(r.off){const x=byId.get(r.off),n=x?.spot.n||'이미 내린 가게';c.append(el('h2',n),el('p','올린 회원이 내려 달라고 했습니다 · '+when(r.at)));acts(c,['그대로 두기',()=>run(log=>K.ignore(r,log),n+' 신청을 지우고 그대로 둘까요?','나만의 맛집 그대로 둠')],['내리기',()=>run(log=>K.remove(r.off,r,'',log),n+' 가게를 내릴까요?','나만의 맛집 내림'),true]);box.append(c);continue}
  const s=MySpot.clean(r.spot);c.append(el('h2',s.n),el('p',[label(r.uid),when(r.at)].join(' · ')));facts(c,s);
  // 나라 허가 자료에 같은 이름이 있으면 진짜 가게일 가능성이 높다. 없다고 가짜라는 뜻은 아니다.
  const st=el('p','허가 자료를 찾는 중입니다.');c.append(st);const at=[...s.ll],me={name:s.n,lat:at[0],lng:at[1]};
  ShopBase.near(at,150).then(B=>{const y=B.find(b=>ShopBase.same(me,b));st.textContent=y?'허가 자료에 있음: '+y.name+' · '+y.addr+' · 핀에서 '+y.dist+'m':B.length?'허가 자료에 같은 이름 없음 · 가까운 가게 '+B.slice(0,3).map(b=>b.name+' '+b.dist+'m').join(', '):'150m 안에 허가 자료가 없습니다.'}).catch(()=>{st.textContent='허가 자료를 읽지 못했습니다.'});
  const twin=live.find(x=>x.spot.n===s.n&&Math.hypot(x.spot.ll[0]-at[0],x.spot.ll[1]-at[1])<.002);if(twin)c.append(el('p','이미 승인한 같은 이름의 가게가 바로 옆에 있습니다.','warn'));
  const why=whyBox();c.append(why);
  acts(c,['거절',()=>{if(!why.value.trim()){message('거절하는 까닭을 적어 주세요.',true);why.focus();return}run(log=>K.refuse(r,why.value,log),s.n+' 등록을 거절할까요?','나만의 맛집 거절')}],['승인',()=>run(log=>K.approve(r,log),s.n+' 가게를 모든 회원에게 보일까요?','나만의 맛집 승인'),true]);box.append(c)
 }
 if(!L.length)box.append(el('p','기다리는 곳이 없습니다.'));
 if(live.length)box.append(el('h2','회원에게 보이는 곳 '+live.length+'곳'));
 for(const x of [...live].sort((a,b)=>left.has(b.id)-left.has(a.id))){
  const c=el('div','','box');c.append(el('b',x.spot.n),el('p',x.at?when(x.at)+' 승인':''));if(left.has(x.id))c.append(el('p','올린 회원이 탈퇴했거나 기록을 지웠습니다. 내려 주세요.','warn'));facts(c,x.spot);
  acts(c,['내리기',()=>{const why=prompt('내리는 까닭 (올린 회원에게 보입니다)','');if(why!==null)run(log=>K.remove(x.id,null,why,log),x.spot.n+' 가게를 내릴까요?','나만의 맛집 내림')}]);box.append(c)
 }
 message(ok||(MySpot.ON?'승인하면 모든 회원의 맛집 목록과 지도에 나옵니다.':'앱의 등록 단추가 아직 꺼져 있습니다.'))
}
// 가게 등록: 사장님인지 확인하고 올린다. 올리거나 돌려보내면 등록번호와 등록증 사진은 바로 지워진다.
async function shops(id,box,ok){
 const K=ShopInfo.keeper(db,firebase.firestore.FieldValue),[L,ids]=await Promise.all([timed(K.waiting()),timed(K.ids())]);if(id!==requestNo||!owner)return;
 const live=new Map((await Promise.all([...new Set([...ids,...L.map(r=>r.pid)])].map(async p=>[p,await timed(K.live(p))]))).filter(x=>x[1]));
 const left=new Set((await Promise.all([...live].map(async([p,d])=>await timed(K.left(d))?p:''))).filter(Boolean));if(id!==requestNo||!owner)return;
 const css=el('style',ShopInfo.CSS);box.append(css);
 const view=d=>{const x=el('div','');x.innerHTML=ShopInfo.html(d)||'';if(!x.firstChild)x.append(el('p','보일 내용이 없습니다.'));return x};
 const out=(u,t)=>{const a=el('a',t);a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-flex;align-items:center;min-height:44px;margin-right:16px';return a};
 const run=async(f,ask,done)=>{
  if(saving||!confirm(ask))return;const seq=epoch;busy(true);
  try{await timed(f(tx=>{if(audited)tx.set(db.collection('audit').doc(),entry(done))}),30000);if(seq!==epoch)return;if(!audited)note(done);await load('저장했습니다. '+done)}
  catch(e){if(seq===epoch)message(e.message==='changed'?'그 사이 신청이 바뀌었습니다. 새로고침 후 확인하세요.':e.message==='owner'||e.message==='proof'?'지금 등록한 사람과 신청한 사람이 다르거나 서류가 모자랍니다. 돌려보내 주세요.':e.message==='own'?'사진 사용 확인이 없는 신청입니다. 돌려보내 주세요.':'저장 결과를 확인하지 못했습니다. 새로고침 후 확인하세요.',true)}finally{if(seq===epoch)busy(false)}
 };
 box.append(el('h2','확인할 신청 '+L.length+'건'));
 for(const r of L){
  const c=el('div','','box'),was=live.get(r.pid),type=ShopInfo.typeOf(r.info?.type),T=ShopInfo.TYPES[type],same=was?.by===r.uid&&ShopInfo.typeOf(was.info?.type)===type,name=String(r.name||'이름 없음');
  c.append(el('h2',name),el('p',[r.off?'내려 달라는 신청':same?'이미 확인한 사장님의 수정':was?.by===r.uid?'업종을 바꾼 사장님':'새 등록',r.off?'':T.name,r.addr,label(r.uid),when(r.at)].filter(Boolean).join(' · ')));
  if(was&&was.by!==r.uid)c.append(el('p','다른 계정이 이미 등록한 가게입니다. 승인하면 이 계정으로 바뀝니다.','warn'));
  c.append(out('https://place.map.kakao.com/'+encodeURIComponent(r.pid),'카카오맵에서 가게 보기'));
  if(r.off){acts(c,['앱에서 내리기',()=>run(log=>K.remove(r.pid,r,log),name+' 정보를 앱에서 내릴까요?','가게 정보 내림'),true]);box.append(c);continue}
  if(r.proof){
   c.append(out('https://www.hometax.go.kr','홈택스에서 사업자 상태 조회'),el('p','사업자등록번호 '+ShopInfo.bnoText(String(r.proof.bno||''))));
   for(const k of T.docs){const n=ShopInfo.DOCS[k];if(!r.proof.docs?.includes?.(k)){c.append(el('p',n+' 사진이 없습니다.','warn'));continue}
   const b=el('button',n+' 보기');b.type='button';b.style.marginRight='8px';b.onclick=async()=>{b.disabled=true;try{const d=await timed(K.proof(r,k),30000);if(!d)throw 0;const i=el('img','');i.src=d;i.alt=n;i.style.cssText='display:block;max-width:100%;border-radius:8px';b.replaceWith(i)}catch{b.disabled=false;message('사진을 불러오지 못했습니다. 다시 눌러 주세요.',true)}};c.append(b)}
  }
  // 자격증만으로는 중개업을 할 수 없어, 등록번호로 영업 중인 중개사무소인지 본다.
  if(type==='home')c.append(el('p','중개사무소 등록번호 '+(ShopInfo.regNo(r.info?.reg)||'없음')),out('https://land.seoul.go.kr/land/broker/brokerInfo.do','서울 중개업소 조회'),out('https://www.vworld.kr','전국 중개업소 조회 (브이월드)'));
  const at=el('div','');at.append(el('p','사진을 불러오는 중입니다.'));c.append(at);let pics=null;
  const why=el('input','');why.maxLength=200;why.placeholder='돌려보내는 까닭 (사장님에게 보입니다)';why.setAttribute('aria-label','돌려보내는 까닭');why.style.cssText='width:100%;margin-top:12px';c.append(why);
  acts(c,['돌려보내기',()=>{if(!why.value.trim()){message('돌려보내는 까닭을 적어 주세요.',true);why.focus();return}run(log=>K.refuse(r,why.value,log),name+' 신청을 돌려보낼까요?','가게 신청 돌려보냄')}],
   ['앱에 올리기',()=>{if(!pics){message('사진을 아직 다 불러오지 못했습니다.',true);return}run(log=>K.approve(r,pics,log),(same?'':'서류의 상호, 주소, 번호가 맞는지 확인했나요? ')+name+' 정보를 앱에 올릴까요?','가게 정보 올림')},true]);
  timed(K.pics(r),30000).then(P=>{if(P.length<(r.pics||0))throw 0;pics=P;at.replaceChildren(view({info:r.info,pics:P,at:r.at}))},()=>at.replaceChildren(el('p','사진을 불러오지 못했습니다. 새로고침해 주세요.','warn')));
  box.append(c)
 }
 if(live.size)box.append(el('h2','앱에 보이는 가게 '+live.size+'곳'));
 for(const [p,d] of [...live].sort((a,b)=>left.has(b[0])-left.has(a[0]))){
  const c=el('div','','box');c.append(el('b',d.name),el('p',d.addr+' · '+when(d.at)));if(left.has(p))c.append(el('p','등록한 사람이 탈퇴했습니다. 내려 주세요.','warn'));
  const m=el('details','');m.append(el('summary','올린 내용 보기'),view(d));c.append(m);
  acts(c,['앱에서 내리기',()=>run(log=>K.remove(p,null,log),d.name+' 정보를 앱에서 내릴까요?','가게 정보 내림')]);box.append(c)
 }
 message(ok||'올리거나 돌려보내면 사업자등록번호와 서류 사진은 바로 지워집니다. 사진 도용 신고는 고객 문의로 옵니다.')
}
const panels={spots,shops,posts,members:memberList,people,staff,log,ab,history,numbers,change,flags,rates,picks,mail,faq,fresh};

function canLeave(){
  if(!owner||saving)return false;
  if(tab==='notice'&&notice&&$('draft').value!==(notice.text||''))return confirm('작성 중인 공지를 저장하지 않고 이동할까요?');
  if(panelDirty&&!confirm('저장하지 않은 변경을 취소할까요?'))return false;
  return leavePromo()
}
function openTab(name){
  if(!may(name)||!canLeave())return;
  clear();tab=name;
  for(const b of document.querySelectorAll('[data-tab]')){if(b.dataset.tab===tab||b.dataset.tab==='change'&&changes[tab]||b.dataset.tab===groupOf(tab))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  text('title',({overview:'운영 현황',promo:'배너 관리',reports:'고객 문의',notice:'홈 공지',history:'활동 이력',numbers:'이용 통계',change:'앱 운영',members:'회원',people:'회원 이용 멈추기',staff:'계정과 권한',log:'관리자 작업 기록'})[tab]||changes[tab]?.[0]);$('toChange').hidden=!changes[tab];load()
}
function message(m,err=false){text('status',m);$('status').className=err?'warn':''}
async function load(success=''){
  if(!owner)return;
  offLive();
  const id=++requestNo;
  $('panel').replaceChildren();$('panel').hidden=$('records').hidden=$('notice').hidden=true;
  message('서버에서 불러오는 중입니다.');
  try{
    $('overview').hidden=$('promo').hidden=true;
    if(tab==='overview')return await overview(id);
    if(tab==='promo')return await promos(id,success);
    if(panels[tab]){
      $('panel').hidden=false;$('panel').replaceChildren();
      const g=GROUPS[groupOf(tab)]?.filter(may)||[];
      if(g.length>1){const c=el('div','','chips');c.setAttribute('role','tablist');for(const k of g){const b=btn(GNAME[k],()=>openTab(k));b.setAttribute('role','tab');b.setAttribute('aria-selected',k===tab?'true':'false');b.dataset.go=k;c.append(b)}$('panel').append(c)}
      return await panels[tab](id,$('panel'),success)}
    if(tab==='notice'){
      const snap=await timed(db.doc('pub/notice').get(server));
      if(id!==requestNo)return;
      notice=snap.data()||{};$('draft').value=notice.text||'';$('until').value=notice.end?kst(notice.end).toISOString().slice(0,10):'';$('until').min=kst(Date.now()).toISOString().slice(0,10);preview();
      text('published',notice.text?notice.text+(notice.end?(Date.now()>notice.end?' (기간이 끝나 지금은 보이지 않습니다)':' ('+dayText(dayKey(notice.end))+'까지 보입니다)'):''):'게시 중인 공지가 없습니다.');
      $('notice').hidden=false;message(success||(notice.at?'최근 변경 · '+when(notice.at):'로그인한 고객의 홈 상단에 표시됩니다.'));return
    }
    const all=await inquiries();
    if(id!==requestNo)return;
    rows=all;
    $('filter').hidden=tab!=='reports';$('search').placeholder=tab==='reports'?'고객 번호 또는 문의':'고객 번호 검색';
    text('note','문의 내용은 고객 지원에만 사용하세요. 날짜는 고객 기기에 기록된 시각을 한국 시간으로 표시합니다.');
    message(success||'답을 기다리는 문의가 먼저 보입니다.'+(all.length>=500?' 500건까지만 불러옵니다.':''));
    $('records').hidden=false;render()
  }catch(e){if(id!==requestNo)return;if(denied(e))lock('열람 권한이 없습니다. 계정을 다시 확인하세요.',true);else message('목록을 확인할 수 없습니다. 새로고침을 눌러 다시 시도하세요.',true)}
}
function render(){
 const reports=tab==='reports',filter=$('filter').value,term=$('search').value.trim().toLowerCase();
 $('metrics').replaceChildren();$('list').replaceChildren();
 const items=rows.map(s=>s.data());
 const stats=reports?[...Object.entries(statusText).map(([k,name])=>[name,items.filter(r=>r.st===k).length,k]),['입점·광고',items.filter(r=>r.biz).length,'biz']]:
 [['동의 기록',items.length],['수신 동의',items.filter(r=>r.mkt===true).length],['수신 거부',items.filter(r=>r.mkt===false).length]];
 // 숫자 칸을 누르면 그 상태만 걸러 보고, 한 번 더 누르면 모두 본다.
 for(const [key,n,f] of stats){const box=el('div','','stat');box.append(el('small',key),el('strong',n));if(f){box.style.cursor='pointer';box.setAttribute('role','button');box.tabIndex=0;if(filter===f)box.style.outline='2px solid currentColor';box.onclick=()=>{$('filter').value=filter===f?'':f;page=0;render()};box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();box.onclick()}}}$('metrics').append(box)}
 // 거르기와 찾기는 전체에서 먼저 하고, 그다음 50건씩 나눈다.
 const found=rows.filter(doc=>{const r=doc.data();return !(filter&&(filter==='biz'?!r.biz:r.st!==filter))&&(label(reports?r.uid:doc.id)+' '+(r.text||'')).toLowerCase().includes(term)}),last=Math.max(0,Math.ceil(found.length/50)-1);
 page=Math.min(page,last);$('prev').disabled=page===0;$('next').disabled=page===last;
 for(const doc of found.slice(page*50,page*50+50)){
   const r=doc.data(),who=label(reports?r.uid:doc.id);
   const line=el(reports?'button':'div','','row'),left=el('div','');
   const ms=r.at?.toMillis?.()??num(r.at),days=reports&&r.st==='wait'&&ms?Math.floor((Date.now()-ms)/864e5):0;
   left.append(el('b',reports?r.text:who),el('small',(reports?who:'동의 '+r.ver)+' · '+when(r.at)+(days>0?' · '+days+'일째 기다림':'')+(reports&&r.biz&&r.file?' · 첨부 있음':'')));
   const st=reports?r.st:r.mkt?'done':'off';
   line.append(left,el('span',reports?statusText[st]||'확인 필요':r.mkt?'수신 동의':'수신 거부','pill '+(Object.hasOwn(statusText,st)?st:'')));
   if(reports)line.onclick=()=>edit(doc);
   $('list').append(line)
 }
 if(!found.length)$('list').append(el('p',term||filter?'일치하는 문의가 없습니다.':'표시할 기록이 없습니다.'));
 text('page',(page+1)+' / '+(last+1)+'쪽 · '+found.length.toLocaleString('ko-KR')+'건')
}
// 앱을 확인하러 다른 창에 다녀와도 쓰던 답을 잃지 않는다. 이 창에만 두고, 잠기면 지운다.
let resume=null,kept=null;
async function asker(r){
 const box=$('asker');box.replaceChildren();if(!r.uid||!can('members'))return;
 const seq=requestNo,doc=active;let L;try{L=await loadMembers()}catch{return}
 if(seq!==requestNo||active!==doc||!owner)return;
 const m=L.find(x=>x.id===r.uid);
 if(!m){box.append(el('p','이용 기록이 없는 회원입니다.'));return}
 box.append(el('p',[tag(m),[m.model,m.os,m.ver].filter(Boolean).join(' '),m.pair?'둘이 연결됨':'혼자 이용',m.seen?'마지막 이용 '+when(m.seen):''].filter(Boolean).join(' · ')));
 const b=el('button','이 회원이 한 일 보기');b.type='button';b.onclick=()=>{if(!leaveReply())return;$('view').close();histWho=m.name+' · '+m.id.slice(-4);openTab('history')};box.append(b)
}
function edit(doc){
 if(doc.data().kind==='store'){if(may('shops'))openTab('shops');else message('가게 등록은 관리자만 확인합니다.');return}
 active=doc;const r=doc.data();asker(r);text('who',label(r.uid)+' · '+when(r.at));text('question',r.text);
 // 입점·광고 문의는 어떤 곳인지, 연락처, 첨부 파일을 함께 보인다.
 if(r.biz){const q=$('question');q.replaceChildren(el('p',(r.kind==='shop'?'입점 문의':'광고·제휴 문의')+' · '+(r.org||'')),el('p','연락처 '+(r.tel||'없음')),el('p',r.body||r.text));q.lastChild.style.whiteSpace='pre-wrap';
  if(r.file?.n>0){const b=el('button','첨부 파일 받기 · '+r.file.name+' ('+Math.max(1,Math.round(r.file.size/1024)).toLocaleString('ko-KR')+'KB)');b.type='button';
   b.onclick=async()=>{b.disabled=true;try{let d='';for(let i=0;i<r.file.n;i++){const c=await timed(db.doc('reports/'+doc.id+'_f'+i).get(server),30000);if(!c.exists)throw 0;d+=c.data().d}
     const bin=atob(d),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([u],{type:r.file.type||'application/octet-stream'}));a.download=r.file.name||'첨부';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
    catch{message('첨부 파일을 받지 못했습니다. 대표 관리자 계정으로 다시 눌러 주세요.',true)}b.disabled=false};q.append(b)}}
 $('state').value=r.st;$('reply').value=r.reply||'';text('error','');
 if(kept?.id===doc.id){$('reply').value=kept.reply;$('state').value=kept.st}kept=null;$('view').showModal();
 // 답을 적으면 답변 완료로 바꿔 둔다. 직접 고른 상태는 건드리지 않고, 답을 지우면 처음 상태로 돌린다.
 let chosen=false;$('state').onchange=()=>{chosen=true};
 $('reply').oninput=()=>{if(!chosen)$('state').value=$('reply').value.trim()&&$('reply').value.trim()!==(r.reply||'')?'done':r.st}
}
// 고른 날의 밤 12시(한국 시간)까지 보인다.
const noticeEnd=()=>{const v=$('until').value;return /^\d{4}-\d\d-\d\d$/.test(v)?dayOf(v.replace(/-/g,''))+DAYMS-1:0};
function preview(){
 const draft=$('draft').value.trim();
 text('preview',draft?'공지 · '+draft:'내용을 입력하면 여기에 표시됩니다.');
 text('length',$('draft').value.length+' / 80');
 $('unpublish').disabled=saving||!notice?.text;$('publish').disabled=saving||!draft||draft===notice?.text&&noticeEnd()===num(notice?.end)
}
function busy(v){saving=v;for(const id of ['editor','refresh','close','save','draft','reply','state'])$(id).disabled=v;preview()}
async function commit(mode){
 if(!owner||saving)return;
 const seq=epoch,isReply=mode==='reply',snap=active;
 const reply=$('reply').value.trim(),st=$('state').value,body=mode==='publish'?$('draft').value.trim():'';
 if(isReply&&(!st||(st==='done'&&!reply))){text('error','답변을 작성하고 상태를 선택하세요.');return}
 if(!isReply&&mode==='publish'&&!body)return;
 const end=noticeEnd();
 if(!confirm(isReply?'저장한 내용이 해당 고객에게 표시됩니다. 저장할까요?':body?'모든 고객에게 공지를 게시할까요?':'홈에서 공지를 내릴까요?'))return;
 const stamp=firebase.firestore.FieldValue.serverTimestamp(),ref=isReply?snap.ref:db.doc('pub/notice');
 const expected=stable(isReply?snap.data():notice),was=notice||{};let later;
 busy(true);
 try{
   await guardedSave(seq,ref,(tx,now)=>{
      if(stable(now.data()||{})!==expected)throw Error('changed');
      if(isReply)tx.update(ref,{reply,st,updatedAt:stamp});else tx.set(ref,body&&end?{text:body,at:stamp,end}:{text:body,at:stamp})
   });
   if(seq!==epoch)return;
   note(isReply?'문의 답변':body?'공지 게시'+(end?' ('+dayText(dayKey(end))+'까지)':''):'공지 내림');$('view').close();await load(isReply?'문의 처리 내용을 저장했습니다.':body?'공지를 게시했습니다.':'공지를 내렸습니다.');if(!isReply)later=()=>undoLine(seq,'pub/notice',was,body?'공지 게시':'공지 내림')
 }catch(e){
   if(seq!==epoch)return;
   if(denied(e)){lock('저장 권한이 없습니다.',true);return}
   const m=e.message==='changed'?'기존 내용이 변경됐습니다. 새로고침 후 다시 확인하세요.':'저장 결과를 확인하지 못했습니다. 연결을 확인하세요.';
   if(isReply)text('error',m);else message(m,true)
 }finally{if(seq===epoch)busy(false);later?.()}
}
const leaveReply=()=>{const r=active?.data();return !r||$('reply').value.trim()===(r.reply||'').trim()&&$('state').value===r.st||confirm('저장하지 않은 답변을 버리고 닫을까요?')};
$('view').oncancel=e=>{if(saving||!leaveReply())e.preventDefault()};
$('close').onclick=()=>{if(leaveReply())$('view').close()};
$('save').onclick=()=>commit('reply');$('publish').onclick=()=>commit('publish');$('unpublish').onclick=()=>commit('unpublish');
$('draft').oninput=$('until').onchange=preview;$('search').oninput=$('filter').onchange=()=>{page=0;render()};
for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{page+=d;render();$('metrics').scrollIntoView({block:'start'})};
$('toChange').onclick=()=>openTab('change');
$('refresh').onclick=()=>{if(canLeave()){members=null;load()}};
$('retry').onclick=()=>location.reload();
document.addEventListener('visibilitychange',()=>{
  const check=++roleCheck;
  if(pendingEntry){
    if(!document.hidden)enter(auth.currentUser);
    return
  }
  if(!owner)return;
  $('desk').style.visibility='hidden';
  if($('view').open){resume=active;kept={id:active.id,reply:$('reply').value,st:$('state').value};$('view').close()}
  if(document.hidden)return;
  const seq=epoch;
  timed(db.doc('config/admins').get(server)).then(s=>{
    if(seq!==epoch||check!==roleCheck||document.hidden)return;
    if(auth.currentUser?.uid!==owner||!navigator.onLine||s.metadata?.fromCache||!checkRole(s,owner))lock('권한을 다시 확인해 주세요.',true);
    else{$('desk').style.visibility='visible';const d=resume;resume=null;if(d&&tab==='reports')edit(d)}
  }).catch(()=>{if(seq===epoch&&check===roleCheck&&!document.hidden)lock('연결을 확인하고 다시 시도하세요.',true)})
});
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>openTab(GROUPS[b.dataset.tab]?.find(may)||b.dataset.tab);
init();
})();
