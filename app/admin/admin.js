(()=>{
'use strict';
const $=id=>document.getElementById(id);
function timed(p,ms=12000){
 let t;return Promise.race([p,new Promise((_,r)=>{t=setTimeout(()=>r(Error('timeout')),ms)})]).finally(()=>clearTimeout(t))
}
function stable(v){return JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)}
const server={source:'server'};
let auth,db,owner='',epoch=0,requestNo=0,unwatch=()=>{},tab='reports',lastPageDoc=null,pages=[null],rows=[],notice=null,active=null,saving=false;
let roleCheck=0,pendingEntry=false;
const denied=e=>e?.code==='permission-denied'||e?.code==='unauthenticated';
const statusText={wait:'대기',working:'처리 중',done:'답변 완료'};
const text=(id,v)=>$(id).textContent=v;
const label=uid=>'고객 '+String(uid||'').slice(-8);
const when=v=>{const t=new Date(v?.toMillis?.()??v);return Number.isFinite(+t)?t.toLocaleString('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'short',timeStyle:'short'}):'일시 미확인'};
function el(tag,v,cls){const node=document.createElement(tag);node.textContent=v;if(cls)node.className=cls;return node}
function clear(){
  resetPanels();requestNo++;rows=[];active=notice=lastPageDoc=null;pages=[null];busy(false);
  $('exits').replaceChildren();$('exits').hidden=$('records').hidden=$('notice').hidden=true;$('view').close();
  for(const id of ['search','draft','reply','filter','state'])$(id).value='';
  for(const id of ['metrics','list','question','who','published','preview','status','note','error','page','length','liveState'])$(id).replaceChildren();
}
function lock(message,logged=false){
  epoch++;roleCheck++;pendingEntry=false;unwatch();unwatch=()=>{};owner='';clear();
  $('desk').hidden=true;$('lock').hidden=false;$('login').hidden=logged||!auth;$('logout').hidden=!logged;
  text('reason',message)
}
function checkRole(snapshot,id){
  const ids=snapshot.exists&&snapshot.data().uids;
  return Array.isArray(ids)&&ids.length===1&&ids[0]===id
}
async function enter(user){
  lock(user?'관리자 권한을 확인하고 있습니다.':'등록한 Google 계정으로 로그인하세요.',!!user);
  if(!user)return;
  pendingEntry=true;
  if(document.hidden)return;
  const seq=epoch,ref=db.doc('config/admins');
  try{
    const snap=await timed(ref.get(server));
    if(seq!==epoch)return;
    if(document.hidden)return;
    pendingEntry=false;
    if(auth.currentUser?.uid!==user.uid||!navigator.onLine||snap.metadata?.fromCache||!checkRole(snap,user.uid))throw Error('role');
    owner=user.uid;
    const revoke=()=>{if(seq===epoch)lock('권한을 다시 확인해 주세요.',true)};
    unwatch=ref.onSnapshot(s=>{if(!s.metadata?.fromCache&&!checkRole(s,user.uid))revoke()},revoke);
    $('desk').style.visibility='visible';$('desk').hidden=false;$('lock').hidden=true;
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
  catch{if(!owner)text('reason','로그인 창을 열지 못했거나 닫았습니다. Safari 또는 Chrome에서 팝업을 허용한 후 다시 시도하세요.')}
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
 const [queries,local]=await Promise.allSettled([
  timed(db.collection('reports').orderBy('at','desc').limit(50).get(server)),
  timed(fetch('../nat/index.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}))
 ]);
 if(id!==requestNo||!owner)return;
 if(denied(queries.reason))throw queries.reason;
 const panel=$('overview'),q=el('div','','box'),data=el('div','','box');
 panel.replaceChildren(q,data);panel.hidden=false;
 q.append(el('h2','문의 처리 현황'));
 if(queries.value){
  const list=queries.value.docs.map(d=>d.data()).filter(isInquiry);
  q.append(el('p','최근 기록 50건 이내 · 문의 '+list.length+'건 · 광고 기록 제외'));
  const grid=el('div','','counts');
  for(const [key,name] of Object.entries(statusText)){
   const item=el('button','');item.append(el('small',name),el('strong',list.filter(r=>r.st===key).length+'건'));
   item.onclick=()=>{openTab('reports');$('filter').value=key};grid.append(item)
  }
  q.append(grid);
  const other=list.filter(r=>!Object.hasOwn(statusText,r.st)).length;
  if(other)q.append(el('p','상태 확인 필요 '+other+'건'))
 }else q.append(el('p','문의 기록을 불러오지 못했습니다.'));
 data.append(el('h2','실거래 자료'));
 const index=local.value,regions=Object.entries(index?.d||{}).map(([name,v])=>[name,v?.n]).sort((a,b)=>b[1]-a[1]);
 if(regions.length&&regions.every(([,n])=>Number.isSafeInteger(n)&&n>=0)){
  const total=regions.reduce((s,r)=>s+r[1],0);
  data.append(el('p',(index.upd||'기준일 미확인')+' · 지역별 수록 기간이 다릅니다.'),el('strong',regions.length+'개 시도 · '+total.toLocaleString('ko-KR')+'개 단지'),el('p','수록 단지 수입니다. 거래 건수와 현재 매물 수는 별도로 확인해야 합니다.'));
  const more=el('details','');more.append(el('summary','지역별 단지 수 보기'));
  for(const [name,n] of regions){
   const row=el('div','','region'),bar=el('progress','');
   bar.max=regions[0][1]||1;bar.value=n;bar.setAttribute('aria-label',name+' 단지 수');
   row.append(el('span',name),bar,el('b',n.toLocaleString('ko-KR')));more.append(row)
  }
  data.append(more)
 }else data.append(el('p','지역 자료를 확인할 수 없습니다.'));
 message('조회 시각 · '+when(Date.now())+' (한국 시간)')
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
 const key=position,next=readPromo(),old=inventory[key],seq=epoch,ref=db.doc('pub/banners');
 if(remove?!old:!sponsorCard(next,true))return;
 if(!confirm(positions[key]+' 배너를 '+(remove?'내릴까요?':'게시할까요?')))return;
 busy(true);message('변경 내용을 저장하고 있습니다.');
 try{
  await guardedSave(seq,ref,(tx,snap)=>{
   const slots={...snap.data()?.slots};
   if(stable(slots[key])!==stable(old))throw Error('conflict');
   if(remove)delete slots[key];else slots[key]=next;
   tx.set(ref,{slots})
  });
  if(seq!==epoch)return;
  dirty=false;await load(remove?'배너를 내렸습니다.':'배너를 게시했습니다.')
 }catch(e){
  if(seq!==epoch)return;
  if(denied(e))lock('게시 권한을 다시 확인하세요.',true);
  else message(e.message==='conflict'?'다른 창에서 변경했습니다. 새로고침 후 확인하세요.':'저장 결과를 확인하지 못했습니다. 연결을 확인하세요.',true)
 }finally{if(seq===epoch){busy(false);previewPromo()}}
}

function canLeave(){
  if(!owner||saving)return false;
  if(tab==='notice'&&notice&&$('draft').value!==(notice.text||''))return confirm('작성 중인 공지를 저장하지 않고 이동할까요?');
  return leavePromo()
}
function openTab(name){
  if(!canLeave())return;
  clear();tab=name;
  for(const b of document.querySelectorAll('[data-tab]')){if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  text('title',({overview:'운영 현황',promo:'배너 관리',reports:'고객 문의',support:'고객 정보',notice:'홈 공지',exits:'탈퇴 사유'})[tab]);load()
}
function message(m,err=false){text('status',m);$('status').className=err?'warn':''}
async function load(success=''){
  if(!owner)return;
  const id=++requestNo;
  $('exits').replaceChildren();$('exits').hidden=$('records').hidden=$('notice').hidden=true;
  message('서버에서 불러오는 중입니다.');
  try{
    $('overview').hidden=$('promo').hidden=true;
    if(tab==='overview')return await overview(id);
    if(tab==='promo')return await promos(id,success);
    if(tab==='exits'){
      const snap=await timed(db.doc('exitTotals/current').get(server));
      if(id!==requestNo)return;
      const data=snap.data()||{}, labels={login:'로그인·설치 문제',accuracy:'정보가 정확하지 않음',ux:'사용하기 불편함',privacy:'개인정보가 걱정됨',done:'집을 찾았거나 더 필요하지 않음',other:'기타'};
      const items=Object.entries(labels).map(([k,label])=>[label,Number(data[k])||0]).sort((a,b)=>b[1]-a[1]);
      const total=items.reduce((n,r)=>n+r[1],0);
      const area=$('exits');area.hidden=false;
      area.append(el('h2','선택 응답 '+total+'건'),el('p','계정별 응답은 보관하지 않습니다. 미응답은 합계에서 제외됩니다.'));
      for(const [label,n] of items){
        const line=el('div','','bar');line.append(el('span',label),el('b',n+'건'));
        const bar=el('progress','');bar.value=n;bar.max=total||1;bar.setAttribute('aria-label',label);area.append(line,bar)
      }
      message('개인 기록 삭제가 처리된 시점의 누적 응답입니다. 로그인 계정 삭제 완료 수와 다를 수 있습니다.');return
    }
    if(tab==='notice'){
      const snap=await timed(db.doc('pub/notice').get(server));
      if(id!==requestNo)return;
      notice=snap.data()||{};$('draft').value=notice.text||'';preview();
      text('published',notice.text||'게시 중인 공지가 없습니다.');
      $('notice').hidden=false;message(success||(notice.at?'최근 변경 · '+when(notice.at):'로그인한 고객의 홈 상단에 표시됩니다.'));return
    }
    let q=db.collection(tab).orderBy('at','desc');
    if(pages.at(-1))q=q.startAfter(pages.at(-1));
    const result=await timed(q.limit(51).get(server));
    if(id!==requestNo)return;
    lastPageDoc=result.docs[49];rows=result.docs.slice(0,50).filter(d=>tab!=='reports'||isInquiry(d.data()));
    $('prev').disabled=pages.length===1;$('next').disabled=result.docs.length<=50;
    $('filter').hidden=tab!=='reports';$('search').placeholder=tab==='reports'?'고객 번호 또는 문의':'고객 번호 검색';
    text('note',tab==='reports'?'문의 내용은 고객 지원에만 사용하세요. 날짜는 고객 기기에 기록된 시각을 한국 시간으로 표시합니다.':'고객 지원용 동의 기록이 있는 계정만 표시합니다. 번호는 계정 식별자 끝 8자리로 본인 확인에 쓸 수 없습니다. 소득·자산·위치·연락처는 조회하지 않습니다.');
    message(success||'최근순 · 통계와 검색은 현재 페이지 기준입니다.');
    $('records').hidden=false;render()
  }catch(e){if(id!==requestNo)return;if(denied(e))lock('열람 권한이 없습니다. 계정을 다시 확인하세요.',true);else message('목록을 확인할 수 없습니다. 새로고침을 눌러 다시 시도하세요.',true)}
}
function render(){
 const reports=tab==='reports',filter=$('filter').value,term=$('search').value.trim().toLowerCase();
 $('metrics').replaceChildren();$('list').replaceChildren();
 const items=rows.map(s=>s.data());
 const stats=reports?Object.entries(statusText).map(([k,name])=>[name,items.filter(r=>r.st===k).length]):
 [['동의 기록',items.length],['수신 동의',items.filter(r=>r.mkt===true).length],['수신 거부',items.filter(r=>r.mkt===false).length]];
 for(const [key,n] of stats){const box=el('div','','stat');box.append(el('small',key),el('strong',n));$('metrics').append(box)}
 let count=0;
 for(const doc of rows){
   const r=doc.data(),who=label(reports?r.uid:doc.id);
   if(filter&&r.st!==filter||!(who+' '+(r.text||'')).toLowerCase().includes(term))continue;
   count++;
   const line=el(reports?'button':'div','','row'),left=el('div','');
   left.append(el('b',reports?r.text:who),el('small',(reports?who:'동의 '+r.ver)+' · '+when(r.at)));
   const st=reports?r.st:r.mkt?'done':'off';
   line.append(left,el('span',reports?statusText[st]||'확인 필요':r.mkt?'수신 동의':'수신 거부','pill '+(Object.hasOwn(statusText,st)?st:'')));
   if(reports)line.onclick=()=>edit(doc);
   $('list').append(line)
 }
 if(!count)$('list').append(el('p',term||filter?'이 페이지에 일치하는 결과가 없습니다.':'표시할 기록이 없습니다.'));
 text('page',pages.length+'쪽 · '+count+' / '+rows.length+'건')
}
function edit(doc){
 active=doc;const r=doc.data();text('who',label(r.uid)+' · '+when(r.at));text('question',r.text);
 $('state').value=r.st;$('reply').value=r.reply||'';text('error','');$('view').showModal()
}
function preview(){
 const draft=$('draft').value.trim();
 text('preview',draft?'공지 · '+draft:'내용을 입력하면 여기에 표시됩니다.');
 text('length',$('draft').value.length+' / 80');
 $('unpublish').disabled=saving||!notice?.text;$('publish').disabled=saving||!draft||draft===notice?.text
}
function busy(v){saving=v;for(const id of ['editor','refresh','close','save','draft','reply','state'])$(id).disabled=v;preview()}
async function commit(mode){
 if(!owner||saving)return;
 const seq=epoch,isReply=mode==='reply',snap=active;
 const reply=$('reply').value.trim(),st=$('state').value,body=mode==='publish'?$('draft').value.trim():'';
 if(isReply&&(!st||(st==='done'&&!reply))){text('error','답변을 작성하고 상태를 선택하세요.');return}
 if(!isReply&&mode==='publish'&&!body)return;
 if(!confirm(isReply?'저장한 내용이 해당 고객에게 표시됩니다. 저장할까요?':body?'모든 고객에게 공지를 게시할까요?':'홈에서 공지를 내릴까요?'))return;
 const stamp=firebase.firestore.FieldValue.serverTimestamp(),ref=isReply?snap.ref:db.doc('pub/notice');
 const expected=stable(isReply?snap.data():notice);
 busy(true);
 try{
   await guardedSave(seq,ref,(tx,now)=>{
      if(stable(now.data()||{})!==expected)throw Error('changed');
      if(isReply)tx.update(ref,{reply,st,updatedAt:stamp});else tx.set(ref,{text:body,at:stamp})
   });
   if(seq!==epoch)return;
   $('view').close();await load(isReply?'문의 처리 내용을 저장했습니다.':body?'공지를 게시했습니다.':'공지를 내렸습니다.')
 }catch(e){
   if(seq!==epoch)return;
   if(denied(e)){lock('저장 권한이 없습니다.',true);return}
   const m=e.message==='changed'?'기존 내용이 변경됐습니다. 새로고침 후 다시 확인하세요.':'저장 결과를 확인하지 못했습니다. 연결을 확인하세요.';
   if(isReply)text('error',m);else message(m,true)
 }finally{if(seq===epoch)busy(false)}
}
$('view').oncancel=e=>{if(saving)e.preventDefault()};
$('close').onclick=()=>$('view').close();
$('save').onclick=()=>commit('reply');$('publish').onclick=()=>commit('publish');$('unpublish').onclick=()=>commit('unpublish');
$('draft').oninput=preview;$('search').oninput=render;$('filter').onchange=render;
$('prev').onclick=()=>{if(pages.length>1){pages.pop();load()}};
$('next').onclick=()=>{if(lastPageDoc){pages.push(lastPageDoc);load()}};
$('refresh').onclick=()=>{if(canLeave())load()};
$('retry').onclick=()=>location.reload();
document.addEventListener('visibilitychange',()=>{
  const check=++roleCheck;
  if(pendingEntry){
    if(!document.hidden)enter(auth.currentUser);
    return
  }
  if(!owner)return;
  $('desk').style.visibility='hidden';
  if($('view').open)$('view').close();
  if(document.hidden)return;
  const seq=epoch;
  timed(db.doc('config/admins').get(server)).then(s=>{
    if(seq!==epoch||check!==roleCheck||document.hidden)return;
    if(auth.currentUser?.uid!==owner||!navigator.onLine||s.metadata?.fromCache||!checkRole(s,owner))lock('권한을 다시 확인해 주세요.',true);
    else $('desk').style.visibility='visible'
  }).catch(()=>{if(seq===epoch&&check===roleCheck&&!document.hidden)lock('연결을 확인하고 다시 시도하세요.',true)})
});
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>openTab(b.dataset.tab);
init();
})();
