// 알림 글은 브라우저 기본 창 대신 앱 모양의 창으로 보인다.
window.alert=m=>{
 const d=document.createElement('dialog'),p=document.createElement('p'),b=document.createElement('button');
 d.className='sayBox';p.textContent=String(m);b.type='button';b.textContent='확인';b.onclick=()=>d.close();
 d.append(p,b);d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();b.focus()
};
// 시범판 연결층: claude.ai 안에서 쓰던 window.claude(db·user)를 파이어베이스로 바꿔 끼운다.
(function(){
  if(window.claude){document.getElementById('hcBoot')?.parentElement?.remove();return}
  const lock=()=>document.documentElement.setAttribute('data-hc-pending','');
  lock();
  // A fragment is kept out of HTTP requests. Scrub it before auth and keep only
  // a tab-scoped reference for reloads. OAuth return also needs its matching state.
  const inviteLife=86400000,inviteKey='pending-couple-invite';
  const codeOK=s=>typeof s==='string'&&/^[A-Z0-9]{8}$/.test(s);
  const inviteURL=code=>new URL('./',location.href).href+'#invite='+code;
  let incoming='',badLink=false,parked=false;
  // 초대를 받고 먼저 둘러보는 사람의 초대 번호. 하루가 지나면 쓰지 않는다.
  const parkKey='invite-later';
  const parkedInvite=()=>{try{const x=JSON.parse(localStorage.getItem(parkKey));if(codeOK(x?.code)&&Date.now()>=x.at&&Date.now()-x.at<inviteLife)return x.code;localStorage.removeItem(parkKey)}catch{}return ''};
  function parkInvite(){
    const code=incoming;if(!code||parked)return;
    keepInvite('');incoming=code;parked=true;
    try{localStorage.setItem(parkKey,JSON.stringify({code,at:Date.now()}))}catch{}
  }
  function keepInvite(code){
    incoming=code;parked=false;try{localStorage.removeItem(parkKey)}catch{}
    try{
      const state={...history.state};
      if(code){
        state.hcInvite=true;
        sessionStorage.setItem(inviteKey,JSON.stringify({code,at:Date.now()}))
      }else{
        delete state.hcInvite;
        sessionStorage.removeItem(inviteKey)
      }
      history.replaceState(state,'',location.pathname+location.search)
    }catch{
      try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
    }
  }
  function recallInvite(){
    try{
      const x=JSON.parse(sessionStorage.getItem(inviteKey));
      if(codeOK(x?.code)&&Date.now()>=x.at&&Date.now()-x.at<inviteLife){incoming=x.code;return}
    }catch{}
    const later=parkedInvite();if(later){incoming=later;parked=true;return}
    badLink=true;keepInvite('')
  }
  function receiveInvite(){
    const match=/^#invite=([a-z0-9]{8})$/i.exec(location.hash);
    badLink=!match;
    keepInvite(match?match[1].toUpperCase():'')
  }
  const isInvite=()=>/^#invite(?:=|$)/i.test(location.hash);
  if(isInvite())receiveInvite();
  else if(history.state?.hcInvite&&!location.hash&&!location.search)recallInvite();
  else if(incoming=parkedInvite())parked=true;
  const continueURL=()=>{const rent=new URLSearchParams(location.search).get('rent');if(!incoming&&rent){const u=new URL(window.catalogLinkURL(null));u.searchParams.set('rent',rent);return u.href}return incoming?inviteURL(incoming):window.catalogLinkURL(window.catalogLinkTarget())};
  const confirmed=s=>s?.metadata?.fromCache===false&&!s.metadata.hasPendingWrites;
  function validTicket(doc){
    if(!doc.exists||!confirmed(doc))return null;
    const t=doc.data(),ms=t.issuedAt?.toMillis?.();
    if(!Number.isFinite(ms)||ms<=0||ms>Date.now()+300000||Date.now()-ms>=inviteLife||
       typeof t.owner!=='string'||!t.owner||typeof t.cid!=='string'||!t.cid||t.cid.includes('/'))return null;
    return {cid:t.cid,owner:t.owner,until:ms+inviteLife}
  }
  let stopTicket=()=>{};
  function showTicket(code){
    stopTicket();
    const box=$i('ticket'),uid=ME.uid,space=CID;
    const active=()=>box.isConnected&&ME?.uid===uid&&auth.currentUser?.uid===uid&&CID===space&&!ended;
    let timer,off,serial=0;
    box.textContent='초대를 확인하고 있어요.';
    function clear(note){clearTimeout(timer);serial++;if(active())box.textContent=note}
    stopTicket=()=>{clearTimeout(timer);serial++;off?.();stopTicket=()=>{}};
    const expired='만료되었거나 이미 사용한 초대예요. 필요하면 새로 발급해 주세요.';
    function renderTicket(s){
      if(!active())return;
      if(!confirmed(s)){clear('서버에서 초대를 확인하고 있어요.');return}
      const t=validTicket(s);
      if(!t||t.owner!==uid||t.cid!==space){clear(expired);return}
      clear('');
      const epoch=serial;
      const live=()=>active()&&serial===epoch&&Date.now()<t.until;
      timer=setTimeout(()=>clear(expired),Math.max(0,t.until-Date.now()));
      box.innerHTML='<code></code><small></small><button type="button" id="sendInvite" class="pri">초대 링크 공유</button><button type="button" id="copyInvite">초대 링크 복사</button><button type="button" id="ccp" class="sub">번호 복사</button><span role="status"></span>';
      box.querySelector('code').textContent=code;
      box.querySelector('small').textContent=new Date(t.until).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})+'까지 · 한 번만 사용';
      const url=inviteURL(code),status=box.querySelector('span');
      const note=m=>{if(live())status.textContent=m};
      const put=async value=>{
        if(!live())return clear(expired);
        try{await navigator.clipboard.writeText(value);note(value===code?'번호를 복사했어요.':'초대 링크를 복사했어요. 상대에게만 보내 주세요.')}
        catch{
          if(!live())return;
          const field=document.createElement('input');field.readOnly=true;field.value=value;field.setAttribute('aria-label','직접 복사할 내용');
          status.textContent='길게 눌러 복사해 주세요.';status.append(field);field.focus();field.select();field.setSelectionRange(0,value.length)
        }
      };
      $i('ccp').onclick=()=>put(code);$i('copyInvite').onclick=()=>put(url);
      const share=$i('sendInvite');
      if(!navigator.share){share.remove();$i('copyInvite').className='pri';return}
      share.onclick=async()=>{
        if(!live())return clear(expired);
        share.disabled=true;status.textContent='';
        try{await navigator.share({title:'가보니',text:'데이트 갈 곳, 우리 기록, 함께 살 집까지 둘이 같이 봐요. 로그인 후 초대를 수락해 주세요.',url})}
        catch(e){if(e.name!=='AbortError')note('공유 창을 열지 못했어요. 아래에서 링크를 복사해 주세요.')}
        finally{share.disabled=false}
      }
    }
    off=fdb.doc('codes/'+code).onSnapshot({includeMetadataChanges:true},renderTicket,()=>clear('초대를 확인하지 못했어요. 연결 상태를 확인한 뒤 다시 열어 주세요.'))
  }

  const cfg=window.FIREBASE_CONFIG||{},on=!!cfg.apiKey;
  const STATIC={'meta/news':'data/meta_news.json'};
  const snap=v=>({exists:!!v,data:()=>v,metadata:{fromCache:false}});
  const sdoc=p=>({onSnapshot(cb){fetch(STATIC[p],{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(v=>cb(snap(v))).catch(()=>cb(snap(null)));return()=>{}},set:async()=>{}});
  const none={onSnapshot(){return()=>{}},set:async()=>{throw new Error('offline')},delete:async()=>{}};
  const stub={doc:p=>STATIC[p]?sdoc(p):none,collection:()=>({onSnapshot(){return()=>{}}})};
  let auth=null,fdb=null;

  let initFailed=!on,appCheckOn=false;
  try{if(on)firebase.initializeApp(cfg)}catch(e){initFailed=true}
  // 앱 체크(App Check): firebase-config.js의 APP_CHECK_CONFIG.siteKey를 넣었을 때만 켠다. 비어 있으면 아무것도 하지 않는다.
  // 키가 틀렸거나 스크립트를 못 받아도 로그인·저장은 그대로 쓸 수 있게 따로 감싼다. 인증·저장소를 만들기 전에 켜야 한다.
  if(on&&!initFailed)try{
    const ac=window.APP_CHECK_CONFIG||{};
    if(ac.siteKey&&typeof firebase.appCheck==='function'){
      if(ac.debug===true&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname))window.FIREBASE_APPCHECK_DEBUG_TOKEN=true;
      const AC=ac.enterprise===false?firebase.appCheck.ReCaptchaV3Provider:firebase.appCheck.ReCaptchaEnterpriseProvider;
      if(typeof AC==='function'){firebase.appCheck().activate(new AC(ac.siteKey),true);appCheckOn=true}
    }
  }catch(e){appCheckOn=false}
  if(!initFailed)window.hcAuthSoon?.();
  try{if(on&&!initFailed){auth=firebase.auth();fdb=firebase.firestore()}}catch(e){initFailed=true}
  // 구글 로그인 창은 화면이 뜬 뒤에 준비해 둔다. 로그인 화면을 열면 그때 바로 한다.
  if(on&&!initFailed)addEventListener('couple-ready',()=>setTimeout(()=>window.hcLoginWarm?.(),4000),{once:true});
  // 로그인 도구를 받지 못해도(인터넷 끊김, 회사 차단) 로그인 없이 쓰던 사람은 그대로 쓴다.
  if(initFailed&&on){auth={currentUser:null,onAuthStateChanged:f=>{setTimeout(()=>f(null),0);return()=>{}},signOut:async()=>{}};fdb=null}
  window.hcAppCheck=()=>appCheckOn;

  // 로그인하지 않은 사람의 자료는 이 휴대전화에만 둔다. 서버와 같은 모양으로 읽고 쓰되 밖으로는 한 글자도 보내지 않는다.
  const GKEY='izip-guest',GU={uid:'guest',displayName:'',email:'',providerData:[],metadata:{}},realAuth=auth;
  let GUEST=false;
  // 새로 여는 동안 뒤로 가기 기록을 정리하면 새로 열기가 취소된다. 정리를 멈추고, 그래도 남아 있으면 한 번 더 연다.
  window.hcReload=()=>{window.hcLeaving=true;location.reload();setTimeout(()=>location.reload(),2000)};
  const guestDB=(()=>{
    const read=()=>{try{const v=JSON.parse(localStorage.getItem(GKEY));return v&&typeof v.docs==='object'&&v.docs?v:{docs:{}}}catch{return {docs:{}}}};
    const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
    const wake=v=>Array.isArray(v)?v.map(wake):v&&typeof v==='object'?Number.isFinite(v.__at)?{toMillis:()=>v.__at,toDate:()=>new Date(v.__at)}:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,wake(x)])):v;
    const meta={fromCache:false,hasPendingWrites:false},ops={delete:()=>({__op:'del'}),serverTimestamp:()=>({__at:Date.now()}),arrayUnion:(...a)=>({__op:'add',a}),arrayRemove:(...a)=>({__op:'cut',a})};
    const put=(o,k,v)=>{if(v?.__op==='del')delete o[k];else if(v?.__op)o[k]=v.__op==='add'?[...new Set([...(o[k]||[]),...v.a])]:(o[k]||[]).filter(x=>!v.a.includes(x));else o[k]=copy(v)};
    const merge=(o,v)=>{for(const [k,x] of Object.entries(v))if(x&&typeof x==='object'&&!Array.isArray(x)&&!x.__op&&!('__at' in x)){if(!o[k]||typeof o[k]!=='object'||Array.isArray(o[k]))o[k]={};merge(o[k],x)}else put(o,k,x)};
    const subs=new Set(),tell=()=>{for(const s of [...subs])s.run()};
    // 문의, 초대, 통계는 계정이 있어야 한다. 여기 적어 두고 보낸 척하지 않는다.
    const mine=p=>/^(users\/guest$|couples\/guest(\/|$)|private\/guest\/)/.test(p);
    const commit=list=>{
      if(!GUEST)throw Object.assign(Error(),{code:'unauthenticated'});
      if(list.some(w=>!mine(w.p)))throw Object.assign(Error(),{code:'permission-denied'});
      if(!list.length)return;
      const all=read();
      for(const w of list){
        if(w.t==='del'){delete all.docs[w.p];continue}
        const o=w.t==='up'||w.merge?all.docs[w.p]||{}:{};
        if(w.t==='up')for(const [k,v] of Object.entries(w.v)){const path=k.split('.'),last=path.pop();let t=o;for(const q of path)t=t[q]&&typeof t[q]==='object'?t[q]:(t[q]={});put(t,last,v)}
        else if(w.merge)merge(o,w.v);else for(const [k,v] of Object.entries(w.v))put(o,k,v);
        all.docs[w.p]=o
      }
      localStorage.setItem(GKEY,JSON.stringify(all));queueMicrotask(tell)
    };
    const snapDoc=(p,docs)=>{const v=docs[p];return {id:p.split('/').at(-1),ref:doc(p),exists:v!==undefined,data:()=>v===undefined?undefined:wake(v),metadata:meta}};
    const snapAll=(p,docs,test)=>{const list=Object.keys(docs).filter(k=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(k=>snapDoc(k,docs)).filter(test);return {docs:list,size:list.length,empty:!list.length,forEach:f=>list.forEach(f),metadata:meta}};
    const listen=(make,key)=>(...a)=>{
      const fn=a.find(x=>typeof x==='function');let old=null,live=true;
      const s={run(){if(!live||!GUEST||ended)return;const docs=read().docs,now=key(docs);if(now===old)return;old=now;fn(make(docs))}};
      subs.add(s);setTimeout(()=>s.run(),0);return ()=>{live=false;subs.delete(s)}
    };
    const doc=p=>({id:p.split('/').at(-1),path:p,get:async()=>snapDoc(p,read().docs),set:async(v,o)=>commit([{t:'set',p,v,merge:o?.merge}]),update:async v=>commit([{t:'up',p,v}]),delete:async()=>commit([{t:'del',p}]),
      onSnapshot:listen(d=>snapDoc(p,d),d=>d[p]===undefined?'none':JSON.stringify(d[p]))});
    const list=(p,test=()=>true)=>({get:async()=>snapAll(p,read().docs,test),doc:id=>doc(p+'/'+(id||Math.random().toString(36).slice(2,14))),where:(k,_,v)=>list(p,d=>test(d)&&d.data()[k]===v),
      onSnapshot:listen(d=>snapAll(p,d,test),d=>JSON.stringify(Object.entries(d).filter(([k])=>k.startsWith(p+'/'))))});
    const pen=w=>({get:async ref=>ref.get(),set:(ref,v,o)=>{w.push({t:'set',p:ref.path,v,merge:o?.merge})},update:(ref,v)=>{w.push({t:'up',p:ref.path,v})},delete:ref=>{w.push({t:'del',p:ref.path})}});
    let turn=Promise.resolve();
    addEventListener('storage',e=>{if(e.key===GKEY)tell()});
    return {ops,read,doc,collection:p=>list(p),batch(){const w=[];return {...pen(w),commit:async()=>commit(w)}},
      runTransaction(fn){const job=turn.then(async()=>{const w=[],v=await fn(pen(w));commit(w);return v});turn=job.catch(()=>{});return job},
      waitForPendingWrites:async()=>{},disableNetwork:async()=>{},enableNetwork:async()=>{}}
  })();
  // 로그인한 적이 있는 휴대전화나 초대를 받은 사람에게는 예전처럼 로그인 화면을 먼저 보인다.
  const guestFirst=()=>{try{const was=localStorage.getItem('hc-account');return (!incoming||parked)&&!badLink&&!isInvite()&&!socialNote&&!localStorage.getItem('izip-member')&&(!was||was==='guest')}catch{return false}};
  async function startGuest(){
    GUEST=true;auth={currentUser:GU,signOut:async()=>{}};const srv=fdb;fdb=guestDB;
    try{
      const docs=guestDB.read().docs;
      if(!docs['users/guest']||!docs['couples/guest']){await guestDB.doc('users/guest').set({cid:'guest'});await guestDB.doc('couples/guest').set({members:['guest'],names:{}})}
      localStorage.removeItem('izip-member')
    }catch{GUEST=false;auth=realAuth;fdb=srv;return false}
    // 서버를 기다리지 않아 너무 빨리 들어올 수 있다. 화면과 나뉜 파일을 다 읽은 뒤에 연다.
    if(document.readyState!=='complete')await new Promise(go=>{if(document.readyState==='loading')addEventListener('DOMContentLoaded',go,{once:true});else go()});
    if(ended)return true;
    if(realAuth.currentUser){GUEST=false;auth=realAuth;fdb=srv;await resumeAuth(realAuth.currentUser);return true}
    await resumeAuth(GU);return true
  }
  window.hcGuest=()=>GUEST;
  const askLogin=window.hcAskLogin=why=>{if(ended)return;showLogin(why);if(GUEST&&document.getElementById('gate')?.hidden===false)window.hcGateBack=()=>gate('')};
  // 로그인하면 기기 자료가 비워지므로 옮길 것을 먼저 따로 둔다.
  const DEVKEEP=['hc-aap','hc-akb','hc-rent','hc-home-kind','hc-est-at','hc-spot-pick','hc-zone','hc-ck','hc-quiet','hc-path'];
  function keepGuestDevice(){try{const all=guestDB.read();all.dev=Object.fromEntries(DEVKEEP.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v!=null));localStorage.setItem(GKEY,JSON.stringify(all))}catch{}}
  const guestLoad=()=>{const all=guestDB.read(),d=all.docs,m=d['couples/guest/marks/guest']||{},homes=Object.entries(m.items||{}).filter(([k,v])=>k.startsWith('apt-')&&v?.i==='yes').length;const memos=Object.keys(d).filter(p=>p.startsWith('couples/guest/comments/')).length;return {all,d,m,homes,memos,pro:d['couples/guest/profile/couple'],any:Object.keys(m.items||{}).length>0||memos>0||!!d['couples/guest/profile/couple']||!!d['private/guest/d/taste']||Object.keys(all.dev||{}).some(k=>k==='hc-aap'||k==='hc-akb'||k==='hc-rent')}};
  // 로그인하지 않은 사람의 파일에는 찜, 메모, 방문 체크, 계약 준비까지 담는다. 계정 표시와 상대 자료는 담지 않는다.
  const KEEPDOC=/^(couples\/guest\/(marks\/guest|profile\/[a-z]{2,12}|comments\/[\w-]{1,40})|private\/guest\/d\/[\w-]{1,60})$/,FILEKEEP=[...DEVKEEP,'hc-vs','hc-rt','hc-rck'];
  const isBag=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  window.hcFilePart=()=>{
    if(!GUEST)return null;const d=guestDB.read().docs,g=guestLoad();
    const docs=Object.fromEntries(Object.entries(d).filter(([p])=>KEEPDOC.test(p)&&p!=='couples/guest/profile/couple')),dev=Object.fromEntries(FILEKEEP.map(k=>[k,localStorage.getItem(k)]).filter(([,v])=>v!=null));
    return g.any||Object.keys(docs).length?{docs,dev,homes:g.homes,memos:g.memos}:null
  };
  // 되돌릴 때 소득과 조건은 파일의 것으로 바꾸고, 찜과 메모는 지금 것을 지우지 않고 더한다. 로그인한 사람은 계정으로 옮길지 다시 묻는다.
  window.hcFileBack=j=>{
    const g=isBag(j.guest)?j.guest:{},docs=Object.entries(isBag(g.docs)?g.docs:{}).filter(([p,v])=>KEEPDOC.test(p)&&isBag(v)),all=guestDB.read();
    if(!GUEST&&(guestLoad().any||!docs.length))return false;
    if(!GUEST)all.docs={'users/guest':{cid:'guest'},'couples/guest':{members:['guest'],names:{}}};
    for(const [p,v] of docs){
      const cur=all.docs[p];
      if(p.endsWith('/marks/guest'))all.docs[p]={...v,...cur,items:{...(isBag(v.items)?v.items:{}),...cur?.items}};
      else if(!cur)all.docs[p]=v
    }
    if(GUEST&&isBag(j.profile)){
      const at='couples/guest/profile/couple';
      const hid=Array.isArray(j.hid)?j.hid:[],fill=(v,now)=>hid.length&&window.X_fileFill?window.X_fileFill(v,now,hid):v;
      all.docs[at]={...fill(j.profile,all.docs[at]),...(Array.isArray(j.who)?{who:j.who}:{}),by:'guest',at:Date.now(),_rev:(all.docs[at]?._rev||0)+1};
      // 예전 파일에는 누가 쓴 것인지가 없다. 소득을 적은 사람이 하나면 그 사람으로 본다.
      const mark=all.docs['couples/guest/marks/guest']||{items:{}},own=(Array.isArray(j.who)?j.who:[]).filter(w=>typeof w==='string'&&j.profile.inc?.[w]!=null);
      if(!mark.who&&own.length===1)all.docs['couples/guest/marks/guest']={...mark,who:own[0]};
      for(const k of ['ins','commute'])if(isBag(j[k]))all.docs['couples/guest/profile/'+k]=fill(j[k],all.docs['couples/guest/profile/'+k])
    }
    const dev=Object.entries(isBag(g.dev)?g.dev:{}).filter(([k,v])=>FILEKEEP.includes(k)&&typeof v==='string');
    if(!GUEST)all.dev=Object.fromEntries(dev);
    localStorage.setItem(GKEY,JSON.stringify(all));
    if(GUEST)for(const [k,v] of dev)if(localStorage.getItem(k)==null)localStorage.setItem(k,v);
    return true
  };
  // 계정에 이미 있는 것은 바꾸지 않고 비어 있는 자리에만 옮긴다. 서버에서 다시 읽어 확인한 뒤에만 기기 것을 지운다.
  async function moveGuest(uid,space){
    const g=guestLoad();if(!g.any||g.all.skip===uid)return;
    const base='couples/'+space,has=await timed(fdb.doc(base+'/profile/couple').get({source:'server'})),solo=CPL?.members?.length===1,pro=!!g.pro&&!has.exists&&solo;
    const what=[g.homes?'찜한 집 '+g.homes+'곳':'',g.memos?'메모 '+g.memos+'개':'',pro?'소득과 집 찾기 조건':''].filter(Boolean).join(', ')||'입력한 내용';
    if(!window.hcOwnsDevice?.())return;
    if(!await window.X_ask('이 휴대전화에 입력한 내용을 계정으로 옮길까요?\n'+what+(has.exists?'을 더해요. 계정에 저장된 소득과 조건은 바꾸지 않아요.':'을 옮기면 휴대전화를 바꿔도 남아요.')+(g.pro&&!has.exists&&!solo?' 소득과 조건은 상대와 함께 보는 정보라 옮기지 않아요.':'')+(g.memos&&!solo?' 옮긴 메모는 상대도 볼 수 있어요.':''),'옮기기')){
      try{const all=guestDB.read();all.skip=uid;localStorage.setItem(GKEY,JSON.stringify(all))}catch{}return
    }
    const to=p=>p==='couples/guest/marks/guest'?base+'/marks/'+uid:p.startsWith('couples/guest/profile/')||p.startsWith('couples/guest/comments/')?base+p.slice(13):p.startsWith('private/guest/')?'private/'+uid+p.slice(13):null;
    const move=Object.keys(g.d).filter(p=>to(p)&&(p!=='couples/guest/profile/couple'||pro)&&(solo||!p.startsWith('couples/guest/profile/')));
    try{
      const wrote=await timed(fdb.runTransaction(async tx=>{
        const now=new Map();for(const p of move)now.set(p,await tx.get(fdb.doc(to(p))));
        if(ME?.uid!==uid||CID!==space||!window.hcOwnsDevice?.())throw Error('session');
        const out=[];
        for(const p of move){
          const v=g.d[p],cur=now.get(p),ref=fdb.doc(to(p));
          if(p.endsWith('/marks/guest')){const old=cur.exists?cur.data():{},next={...old,...(!old.who&&v.who?{who:v.who}:{}),items:{...(v.items||{}),...(old.items||{})}};tx.set(ref,next);out.push(ref)}
          else if(!cur.exists){tx.set(ref,p.endsWith('/profile/couple')?{...v,by:uid,_rev:1}:{...v,...(v.by==='guest'?{by:uid}:{}),...(v.uid==='guest'?{uid}:{})});out.push(ref)}
        }
        return out
      }),18000);
      for(const ref of wrote)if(!(await timed(ref.get({source:'server'}))).exists)throw Error('check');
      for(const [k,v] of Object.entries(g.all.dev||{}))if(localStorage.getItem(k)==null)localStorage.setItem(k,v);
      if(pro)localStorage.removeItem('hc-first');
      localStorage.removeItem(GKEY);window.hcReload()
    }catch{window.X_toast?.('아직 옮기지 못했어요. 입력한 내용은 이 휴대전화에 그대로 있어요. 앱을 다시 열면 이어서 옮길 수 있어요.')}
  }

  // Only retain public catalog parameters when crossing browser/login boundaries.
  const cleanSize=raw=>typeof raw==='string'&&/^\d{1,4}(?:\.\d{1,6})?$/.test(raw)&&Number(raw)>0&&Number(raw)<=1500?Number(raw):null;
  window.catalogLinkTarget=(raw=location.href)=>{
    const u=new URL(raw,location.href), home=u.searchParams.get('home')||'', area=u.searchParams.get('area')||'';
    return /^n(?:[0-9a-f]{7}|[0-9a-f]{32})$/.test(home)&&/^[0-9]{5}$/.test(area)?{home,area,...(u.searchParams.getAll('size').length===1&&cleanSize(u.searchParams.get('size'))?{size:cleanSize(u.searchParams.get('size'))}:{})}:null
  };
  window.catalogLinkURL=(target,raw=location.href)=>{
    const u=new URL(raw,location.href);u.search='';u.hash='';
    if(target){u.searchParams.set('home',target.home);if(target.area)u.searchParams.set('area',target.area);if(cleanSize(String(target.size)))u.searchParams.set('size',String(target.size))}
    return u.href
  };
  let ended=false,ownsSession=null;
  const gate=html=>{if(ended)return;stopTicket();let g=document.getElementById('gate');if(!g){g=document.createElement('div');g.id='gate';document.body.appendChild(g)}if(html)document.getElementById('iosg')?.remove();g.innerHTML=html;g.scrollTop=0;window.hcGateBack=null;g.hidden=!html};
  const G='<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.5h7.1C42.7 36.8 45 31.2 45 24.5z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.7-.7-4.3s.3-3 .7-4.3V14H4.5C3 17 2 20.4 2 24s1 7 2.5 10z"/><path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.1 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>';
  const UA=navigator.userAgent,INAPP=/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|BAND\/|; wv\)/i.test(UA),
  outOpen=()=>{const u=continueURL();if(/KAKAOTALK/i.test(UA))location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(u);else if(/Android/i.test(UA))location.href='intent://'+u.replace(/^https?:\/\//,'')+'#Intent;scheme=https;package=com.android.chrome;end';else{addressHelp();$i('lgmsg').textContent='아래 주소를 복사해 사파리에서 열어 주세요.'}},
  lgErr=e=>{const c=(e&&e.code)||'',m=document.getElementById('lgmsg');if(!m)return;m.textContent=c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'?'로그인 창이 닫혔어요. 다시 눌러 주세요.':c==='auth/network-request-failed'?'인터넷 연결을 확인하고 다시 눌러 주세요.':c==='auth/unauthorized-domain'?'이 주소는 로그인이 허용되지 않았어요.':'로그인하지 못했어요. 다시 눌러 주세요. ('+(c||'알 수 없음')+')'};

  function addressHelp(){
    const button=$i('glogin');
    if(!button||$i('openURL'))return;
    const f=document.createElement('input'),cp=document.createElement('button');
    f.id='openURL';f.value=continueURL();f.readOnly=true;f.setAttribute('aria-label','브라우저에서 열 주소');
    f.style.cssText='width:min(360px,100%);font-size:16px;letter-spacing:0';f.onclick=()=>f.select();
    cp.id='copyURL';cp.textContent='앱 주소 복사';
    cp.onclick=async()=>{
      try{await navigator.clipboard.writeText(f.value);cp.textContent='주소를 복사했어요'}
      catch{f.focus();f.select();f.setSelectionRange(0,f.value.length);cp.textContent='선택한 주소를 길게 눌러 복사해 주세요'}
    };
    $i('lgmsg').after(f);f.after(cp)
  }
  function installLoginHelp(){
    const button=$i('glogin');if(!button)return;
    if(INAPP)addressHelp();
    if(!incoming&&!GUEST&&window.catalogLinkTarget()){
      const note=document.createElement('p');note.textContent='로그인 후 공유된 단지를 찾습니다.';
      button.before(note);
    }
    const help=document.createElement('details');
    help.style.cssText='width:min(360px,100%);line-height:1.65;font-size:15px;color:#354857';
    help.innerHTML='<summary style="padding:10px;cursor:pointer">로그인에 문제가 있나요?</summary><p>사파리와 홈 화면 앱은 로그인 상태가 달라요. 쓰려는 화면에서 한 번 로그인해 주세요. 카카오톡에서 열었다면 주소를 복사해 기본 브라우저에서 열어 주세요.</p><button id="envCheck" style="margin:12px auto">이 기기에서 로그인 환경 확인</button><p id="envResult" role="status"></p>';
    $i('gate').append(help);
    $i('envCheck').onclick=()=>{
      let popup=false,storage=false;
      try{const w=window.open('about:blank','_blank','width=340,height=420');popup=!!w;if(w)w.close()}catch{}
      try{const key='couple-test-'+Date.now();localStorage.setItem(key,'ok');storage=localStorage.getItem(key)==='ok';localStorage.removeItem(key)}catch{}
      const standalone=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches;
      $i('envResult').textContent=[INAPP?'앱 내부':standalone?'홈 화면':'브라우저',popup?'팝업 열림':'팝업 차단 또는 확인 불가',storage?'기기 저장 가능':'기기 저장 제한',navigator.onLine?'기기 온라인':'기기 오프라인'].join(' · ')+' · 구글 인증은 별도로 확인해야 합니다.';
      addressHelp()
    };
  }
  async function signIn(){
    if(INAPP){addressHelp();outOpen();return}
    const btn=$i('glogin'),m=$i('lgmsg');if(!btn||btn.disabled)return;
    btn.disabled=true;m.textContent='구글 계정을 선택해 주세요.';
    const returnNotice=()=>{
      if(!document.hidden&&btn.isConnected&&!realAuth.currentUser){
        m.textContent='로그인이 끝나지 않았다면 계정 선택 창을 확인하거나 다시 시도하세요.';
        addressHelp()
      }
    };
    document.addEventListener('visibilitychange',returnNotice);
    try{
      const provider=new firebase.auth.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
      const result=await timed(realAuth.signInWithPopup(provider),60000);
      if(btn.isConnected&&result?.user&&realAuth.currentUser?.uid===result.user.uid)resumeAuth(result.user)
    }catch(e){
      if(!btn.isConnected)return;
      if(realAuth.currentUser){resumeAuth(realAuth.currentUser);return}
      if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment','auth/popup-closed-by-user','auth/cancelled-popup-request','timeout','auth/web-storage-unsupported'].includes(e.code)){
        m.textContent=(e.code==='auth/popup-closed-by-user'?'로그인 창이 닫혔어요. ':'로그인을 확인하지 못했어요. ')+(/iPhone|iPad|iPod/.test(UA)?'사파리':'기본 브라우저')+'에서 이 주소를 열거나 다시 시도하세요.';
        addressHelp()
      }else lgErr(e)
    }finally{btn.disabled=false;document.removeEventListener('visibilitychange',returnNotice)}
  }
  let resumeAuth=()=>{};
  function timed(p,ms=12000){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Object.assign(Error(),{code:'timeout'})),ms)})]).finally(()=>clearTimeout(t))}

  let userP=null,CID=null,CPL=null,ME=null,INV='',OLDS=null;
  let notesPaused=false;
  const noteAudienceMatches=list=>Array.isArray(list)&&Array.isArray(CPL?.members)&&
    list.includes(ME?.uid)&&list.every(id=>typeof id==='string'&&id.length>0)&&
    (list.length===1&&CPL.members.length===1&&CPL.members[0]===ME.uid||samePair(CPL.members,list));
  function freezeNotes(){
    if(notesPaused)return;
    notesPaused=true;
    window.dispatchEvent(new Event('hc-notes-paused'))
  }
  window.hcNotesPaused=()=>notesPaused;
  window.hcPairMember=id=>!notesPaused&&!!window.hcOwnsDevice?.()&&CPL?.members?.length===2&&
    new Set(CPL.members).size===2&&CPL.members.includes(ME?.uid)&&CPL.members.includes(id);
  // 메모를 쓸 수 있는 사람: 연결된 두 사람, 또는 혼자 쓰는 본인.
  window.hcNoteWriter=id=>window.hcPairMember(id)||!notesPaused&&!!window.hcOwnsDevice?.()&&CPL?.members?.length===1&&CPL.members[0]===ME?.uid&&id===ME.uid;
  // 글과 사진은 한 묶음으로 지운다. 도중에 끊겨도 사진만 서버에 남지 않는다.
  async function dropSharedNote(cid,pics=[]){
    if(!GUEST&&!await KEEP().before(cid))return false;
    const base='couples/'+CID,w=fdb.batch();
    if(OLDS)await HcCarry.wipe(fdb,ME.uid,OLDS,CID,cid);
    await dropReplies((await fdb.collection(base+'/replies').where('to','==',cid).get()).docs.map(d=>d.ref));
    // 한 번에 지울 수 있는 수가 정해져 있어, 많으면 글을 남긴 채 사진부터 나눠 지운다.
    while(pics.length>400){const p=fdb.batch();for(const x of pics.slice(0,400))p.delete(fdb.doc(base+'/pics/'+x));await p.commit();pics=pics.slice(400)}
    for(const x of pics)w.delete(fdb.doc(base+'/pics/'+x));
    w.delete(fdb.doc(base+'/comments/'+cid));await w.commit();
    if(!GUEST)KEEP().after(cid)
  }
  // 휴지통, 파일로 받기, 이 휴대전화의 사본.
  let keepUi=null;
  const KEEP=()=>keepUi||=HcKeepUi.make({fdb,at:()=>!GUEST&&ME?.uid&&CID&&ownsSession?.()&&!notesPaused?{uid:ME.uid,cid:CID,members:CPL?.members||[ME.uid]}:null,name:u=>window.X_nm?.(u)||'',toast:(m,g)=>window.X_toast?.(m,g),ask:(a,b)=>window.X_ask(a,b),pull:(p,look)=>picGet(p,look)});
  // 사진 한 장은 따로 받는다. 글을 실시간으로 받는 길로 큰 사진을 함께 받으면 받을 때마다 앞서 받은 것까지 다시 읽어 화면이 멈춘다.
  // 저장 규칙과 읽기 횟수는 같다. 이 길이 안 되면 전에 쓰던 길로 받고, 없다는 답도 그 길로 한 번 더 확인한다. look이면 있는지만 본다.
  async function picGet(path,look){
    const u=auth.currentUser,db1=fdb;
    try{
      if(GUEST||!u?.getIdToken)throw 0;
      const r=await fetch('https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(cfg.projectId)+'/databases/(default)/documents/'+path+'?mask.fieldPaths='+(look?'uid':'d'),{headers:{Authorization:'Bearer '+await u.getIdToken()},cache:'no-store'});
      if(!r.ok)throw 0;
      const f=(await r.json()).fields||{};if(look)return true;
      const d=f.d?.stringValue;if(d)return d
    }catch{}
    if(auth.currentUser!==u||fdb!==db1)throw Error('session');
    const s=await db1.doc(path).get({source:'server'});return look?s.exists:s.data()?.d
  }
  window.hcPic=id=>!GUEST&&ME?.uid&&CID&&/^[a-z0-9]{6,40}$/.test(id)?picGet('couples/'+CID+'/pics/'+id):null;
  window.hcKeep=()=>!GUEST&&ME?.uid&&CID?KEEP():null;
  addEventListener('couple-ready',()=>setTimeout(()=>window.hcKeep()?.sync(),9000),{once:true});
  // 댓글도 상대가 그대로인지 확인한 뒤 한 번에 넣는다. 쓸 수 있는 양이 차면 기다리지 않고 바로 알린다.
  async function saveReply(rid,v){
    const space=CID,uid=ME?.uid,valid=()=>!!space&&space===CID&&!!uid&&v.uid===uid&&ME?.uid===uid&&window.hcOwnsDevice?.()&&!notesPaused;
    if(!valid())throw Error('session');
    await fdb.runTransaction(async tx=>{
      const g=await tx.get(fdb.doc('couples/'+space));if(!valid())throw Error('session');
      if(!g.exists||!noteAudienceMatches(g.data()?.members)){freezeNotes();throw Error('audience')}
      tx.set(fdb.doc('couples/'+space+'/replies/'+rid),window.hcRaw(v))
    })
  }
  async function dropReply(rid){if(OLDS)await HcCarry.wipeReply(fdb,OLDS,CID,rid);const w=fdb.batch();w.delete(fdb.doc('couples/'+CID+'/replies/'+rid));await w.commit()}
  // 기록에 달린 댓글은 기록보다 먼저 지운다. 기록이 있어야 상대 댓글까지 지울 수 있다.
  async function dropReplies(refs){for(let i=0;i<refs.length;i+=8){const w=fdb.batch();for(const r of refs.slice(i,i+8))w.delete(r);await w.commit()}}
  // 옮겨 온 목록: 이름과 자리만 있는 기록 여럿을 묶음으로 넣고, 되돌릴 때도 묶음으로 지운다. 읽는 사람이 그대로인지는 한 곳을 남길 때와 똑같이 확인한다.
  async function listWrite(L,put,step){
    const space=CID,uid=ME?.uid,base='couples/'+space,room=fdb.doc(base);
    const check=g=>{if(!space||space!==CID||!uid||ME?.uid!==uid||!window.hcOwnsDevice?.()||notesPaused)throw Error('session');if(g&&(!g.exists||!noteAudienceMatches(g.data()?.members))){freezeNotes();throw Error('audience')}};
    check();
    for(let i=0;i<L.length;i+=150){await fdb.runTransaction(async tx=>{check(await tx.get(room));for(const x of L.slice(i,i+150))put(tx,base,x,uid)});step?.(Math.min(L.length,i+150),L.length)}
  }
  const saveList=(L,step)=>listWrite(L,(tx,base,x,uid)=>{if(x.note.uid!==uid)throw Error('session');tx.set(fdb.doc(base+'/comments/'+x.id),window.hcRaw(x.note))},step);
  async function dropList(ids){
    if(OLDS&&!GUEST)for(const id of ids)await HcCarry.wipe(fdb,ME.uid,OLDS,CID,id);
    const at=Date.now();await listWrite(ids,(tx,base,id,uid)=>{tx.delete(fdb.doc(base+'/comments/'+id));if(!GUEST)tx.set(fdb.doc(base+'/gone/'+id),{by:uid,at})})
  }
  async function saveSharedNote(cid,note,pics=[],go={}){
    const sent=pics;
    const space=CID,uid=ME?.uid;
    const valid=()=>!!space&&space===CID&&!!uid&&note.uid===uid&&ME?.uid===uid&&window.hcOwnsDevice?.()&&!notesPaused;
    if(!valid())throw Error('session');
    const room=fdb.doc('couples/'+space),ref=fdb.doc('couples/'+space+'/comments/'+cid);
    const pic=p=>[fdb.doc('couples/'+space+'/pics/'+p.id),{uid,note:cid,at:note.at,d:p.d}];
    const check=group=>{
      if(!valid())throw Error('session');
      if(!group.exists||!noteAudienceMatches(group.data()?.members)){
        freezeNotes();throw Error('audience')
      }
    };
    // 한 번에 보낼 수 있는 크기가 정해져 있어 사진이 많으면 여덟 장씩 먼저 올린다. 글은 맨 마지막에 올려, 끊겨도 반쪽 기록이 보이지 않는다.
    const up=go.up||new Set(),all=pics.length;
    if(all>30){pics=pics.filter(p=>!up.has(p.id));
      while(pics.length>30){const L=pics.slice(0,8);go.step?.(all-pics.length,all);
        await fdb.runTransaction(async tx=>{check(await tx.get(room));for(const p of L)tx.set(...pic(p))});
        for(const p of L)up.add(p.id);pics=pics.slice(8)}
      go.step?.(all-pics.length,all)}
    await fdb.runTransaction(async tx=>{
      check(await tx.get(room));
      tx.set(ref,window.hcRaw(note));
      // 사진은 기록 목록과 따로 둔다. 목록을 받을 때마다 사진까지 내려받지 않게 한다.
      for(const p of pics)tx.set(...pic(p))
    });
    // 서버에서 다시 읽어 글과 사진이 모두 있는 것을 본 뒤에만 남겼다고 말한다.
    if(!GUEST)await HcKeep.ensure(fdb,space,cid,window.hcRaw(note),sent,{uid,alive:valid});
    if(OLDS&&!GUEST)HcCarry.wipe(fdb,uid,OLDS,space,cid,true).catch(()=>{});
    act('note')
  }

  const $i=id=>document.getElementById(id),head=t=>`<img src="icons/apple-180-brand-v67.png" alt=""><h2>${t}</h2>`,FV=()=>GUEST?guestDB.ops:firebase.firestore.FieldValue;
  const rnd=()=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';crypto.getRandomValues(new Uint8Array(8)).forEach(v=>c+=a[v%a.length]);return c};
  const ready=f=>document.readyState==='loading'?addEventListener('DOMContentLoaded',f):f();
  const showPreparing=()=>{if(!$i('hcBoot'))gate('<p id="hcBoot" role="status">앱을 준비하고 있어요</p>')};
  const copy=t=>navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{});
  // 1) 처음 접속: 로그인 창. 한 번 로그인하면 기기에 기억돼 다음부터 자동으로 열림
  // 카카오·네이버: 각 회사의 실제 로그인 화면으로 이동 → 돌아오면 우리 서버가 본인 확인 후 로그인 처리 (설정값이 있을 때만 단추 표시)
  const LC=window.LOGIN_CONFIG||{},RU=location.origin+location.pathname;
  const socialLabel={kakao:'카카오',naver:'네이버'};
  const server=LC.unified===true&&/^https:\/\/(?:[a-z0-9-]+\.cloudfunctions\.net|couple-signin\.[a-z0-9-]+\.workers\.dev)\/unified$/.test(LC.server)?LC.server:'';
  const providers=Object.keys(socialLabel).filter(k=>server&&(k==='kakao'?LC.kakaoRestKey:LC.naverClientId));
  const socialError=e=>({conflict:'이미 연결된 계정이에요. 기존 연결을 확인해 주세요.',unlinked:'먼저 구글로 가입하거나 로그인한 뒤 내 정보 관리에서 연결해 주세요.',reauth:'기존 구글 계정으로 다시 확인해 주세요.',callback:'인증 시간이 지났거나 요청이 달라요. 다시 시작해 주세요.',google_required:'처음 가입한 구글 계정을 확인해 주세요.'})[e.reason]||'인증을 마치지 못했어요. 연결 상태를 확인하고 다시 시도하세요.';
  const socFail=reason=>{throw Object.assign(Error(),{reason})};
  async function socialRequest(action,user,fields={}){
    if(!server)socFail('configuration');
    const headers={'Content-Type':'application/json'};
    if(user){
      const token=await user.getIdToken();
      if(user.uid!==auth.currentUser?.uid)socFail('reauth');
      headers.Authorization='Bearer '+token
    }
    const ctrl=new AbortController(),stop=setTimeout(()=>ctrl.abort(),24000);
    try{
      const response=await fetch(server,{credentials:'omit',redirect:'error',method:'POST',headers,referrerPolicy:'no-referrer',cache:'no-store',body:JSON.stringify({action,...fields}),signal:ctrl.signal});
      const r=await response.json();
      if(!response.ok)socFail(r.reason);
      if(user&&user.uid!==auth.currentUser?.uid)socFail('reauth');
      return r
    }finally{clearTimeout(stop)}
  }
  function socialStart(provider,user){
    if(!providers.includes(provider))socFail('provider');
    const state=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
    const kakao=provider==='kakao';
    const target=new URL(kakao?'https://kauth.kakao.com/oauth/authorize':'https://nid.naver.com/oauth2.0/authorize');
    target.search=new URLSearchParams({response_type:'code',client_id:kakao?LC.kakaoRestKey:LC.naverClientId,redirect_uri:RU,state});
    if(user)target.searchParams.set(kakao?'prompt':'auth_type',kakao?'login':'reprompt');
    sessionStorage.setItem('pending-social',JSON.stringify({state,provider,uid:user?.uid||null,at:Date.now(),invite:!!incoming,catalog:window.catalogLinkTarget()}));
    location.assign(target.href)
  }
  let socialNote='';
  async function backSoc(user){
    const q=new URLSearchParams(location.search),code=q.get('code'),state=q.get('state');
    if(!q.has('code')&&!q.has('error'))return false;
    history.replaceState(null,'',RU);
    try{
      const saved=JSON.parse(sessionStorage.getItem('pending-social')||'null');
      sessionStorage.removeItem('pending-social');
      const sameSession=saved&&providers.includes(saved.provider)&&saved.uid===(user?.uid||null)&&
        Date.now()-saved.at>=0&&Date.now()-saved.at<300000;
      if(sameSession&&state&&saved.state===state&&saved.invite){recallInvite();if(incoming)keepInvite(incoming)}
      const catalog=sameSession&&state&&saved.state===state&&window.catalogLinkTarget(window.catalogLinkURL(saved.catalog,RU));
      if(catalog&&!incoming)history.replaceState(null,'',window.catalogLinkURL(catalog,RU));
      if(!sameSession||!state||saved.state!==state||!code||q.has('error'))socFail('callback');
      const provider=saved.provider;
      if(user&&!await window.X_ask(socialLabel[provider]+' 계정을 현재 구글 계정의 로그인 수단으로 연결할까요? 같은 찜과 함께 쓰는 정보를 열 수 있어요.'))return false;
      const result=await socialRequest(user?'link':'login',user,{provider,code,state});
      if(user){socialNote=socialLabel[provider]+' 로그인을 연결했어요.';return false}
      if(auth.currentUser||!result.token)socFail('callback');
      await auth.signInWithCustomToken(result.token);return true
    }catch(e){socialNote=socialError(e);return false}
  }
  function loginControls(){
    if(socialNote){$i('lgmsg').textContent=socialNote;socialNote=''}
    for(const k of providers){
      const btn=$i(k[0]+'login');
      if(btn)btn.onclick=()=>{try{socialStart(k,null)}catch(e){$i('lgmsg').textContent=socialError(e)}}
    }
  }
  const socialSection=()=>providers.length?'<section class="socialBox"><h3>로그인 방법</h3><p>구글로 가입한 계정에 연결하면 같은 찜과 프로필을 사용해요.</p><div id="socialList"></div><p id="socialStatus" role="status"></p></section>':'';
  async function renderSocial(user){
    const list=$i('socialList'),note=$i('socialStatus');if(!list)return;
    note.textContent='연결 상태를 확인하고 있어요.';
    try{
      const status=await socialRequest('status',user);
      if(!list.isConnected)return;
      list.replaceChildren();note.textContent='';
      for(const provider of providers){
        const name=socialLabel[provider],linked=status[provider]===true;
        const b=document.createElement('button');b.type='button';b.dataset.social=provider;
        const text=document.createElement('span');text.textContent=name;
        const act=document.createElement('strong');act.textContent=linked?'연결 해제':'연결하기';
        b.append(text,act);list.append(b);
        b.onclick=async()=>{
          if(linked&&!await window.X_ask(name+'로 로그인할 수 없게 됩니다. 연결을 해제할까요?'))return;
          for(const el of list.children)el.disabled=true;
          try{
            note.textContent='처음 가입한 구글 계정을 확인해 주세요.';
            const current=await verifyOwner();
            if(!list.isConnected||current.uid!==user.uid)return;
            await current.getIdToken(true);
            if(linked){await socialRequest('unlink',current,{provider});await renderSocial(current)}
            else socialStart(provider,current)
          }catch(e){note.textContent=socialError(e)}
          finally{for(const el of list.children)el.disabled=false}
        }
      }
    }catch(e){note.textContent=socialError(e)}
  }
  const showLogin=(why='')=>initFailed?ready(()=>{
    gate(head('로그인을 준비하지 못했어요')+'<p>인터넷 연결을 확인하고 다시 눌러 주세요.</p><button id="reloadSDK">다시 불러오기</button>'+(GUEST?'<button type="button" id="browse" class="sub">로그인 없이 계속 보기</button>':''));
    $i('reloadSDK').onclick=()=>window.hcReload();if(GUEST)$i('browse').onclick=()=>gate('')
  }):ready(()=>{window.hcLoginWarm?.();gate(head(incoming?'같이 쓰자는<br>초대가 왔어요':'가보니')+`<p class="gateLede">${why||'오늘 간 곳부터<br>언젠가 살 집까지'}</p>`+`<div class="loginMethods"><p class="methodText">${incoming&&!providers.length?'':providers.length?'처음이라면 구글로 시작하세요. 연결한 계정은 아래에서 바로 로그인할 수 있어요.':'혼자여도, 둘이어도 좋아요.'}</p>${INAPP?'<p style="color:#CF3419">카카오톡·네이버 안에서 연 화면에서는 구글 로그인이 막혀 있어요.<br>아래 단추로 기본 브라우저에서 열어 주세요.</p><button id="glogin" class="pri">기본 브라우저로 열기</button>':`<button id="glogin">${G}구글로 로그인</button>`}${providers.includes('kakao')?'<button id="klogin" class="kko">카카오로 로그인</button>':''}${providers.includes('naver')?'<button id="nlogin" class="nvr">네이버로 로그인</button>':''}</div><p id="lgmsg" role="status" style="color:#CF3419;min-height:20px"></p>`);if(incoming)$i('gate').querySelector('.gateLede').textContent='연결하면 서로 찜한 집과 메모를 함께 봐요.';{const go=document.createElement('button');go.type='button';go.id='browse';go.className='sub';go.textContent=GUEST?'로그인 없이 계속 보기':'로그인 없이 둘러보기';$i('lgmsg').after(go);go.onclick=async()=>{parkInvite();if(GUEST){gate('');return}go.disabled=true;try{localStorage.removeItem('izip-member')}catch{}if(!await startGuest()){go.disabled=false;$i('lgmsg').textContent='이 브라우저에서는 저장할 수 없어 로그인이 필요해요.'}}}$i('glogin').onclick=signIn;installLoginHelp();loginControls()});

  addEventListener('hashchange',()=>{
    if(!isInvite()||ended)return;
    if(GUEST){receiveInvite();showLogin();return}
    if(ownsSession){
      if(CPL?.members?.length===1&&CPL.members[0]===ME?.uid){receiveInvite();if(incoming){window.hcReload();return}}
      history.replaceState(history.state,'',location.pathname+location.search);
      window.X_tell('현재 계정의 공간을 유지했어요. 다른 계정으로 연결하려면 로그아웃한 뒤 초대 링크를 다시 열어 주세요.');return
    }
    if($i('cjoin')?.disabled){history.replaceState(history.state,'',location.pathname+location.search);return}
    receiveInvite();
    if($i('glogin')&&!$i('glogin').disabled)showLogin();
    if($i('ccode')){
      $i('ccode').value=incoming;$i('cmsg').textContent=incoming?'새 초대를 받았어요. 번호를 확인한 후 직접 수락하세요.':'잘못된 초대 링크예요.';
      $i('ccode').readOnly=!!incoming;$i('cnew').hidden=!!incoming;$i('cancelInvite').hidden=!incoming;
      $i('cjoin').textContent=incoming?'초대 수락하고 연결':'초대 번호로 연결'
    }
  });
  // 이 기기에서 쓰던 방을 계정 확인과 나란히 미리 읽는다. 계정에 적힌 방과 같을 때만 쓰고, 확인하는 것은 그대로다.
  // 첫 장(boot-ahead)이 미리 물어 둔 답. 같은 계정이고 방금 물은 것일 때 한 번만 쓴다. 못 받았으면 null이라 다시 읽는다.
  const early=(k,u)=>{const a=window.hcAhead;if(!a||GUEST||a.uid!==u.uid||Date.now()-a.at>10000||!a[k])return null;const p=a[k];a[k]=null;return timed(p).catch(()=>null)};
  const roomAhead=u=>{try{const cid=localStorage.getItem('hc-account')===u.uid&&localStorage.getItem('hc-space');if(!cid)return null;return {cid,got:window.hcAhead?.cid===cid&&early('room',u)||timed(fdb.doc('couples/'+cid).get({source:'server'})).catch(()=>null)}}catch{return null}};
  async function loadCouple(u,seen,ahead){
    const us=seen||await timed(fdb.doc('users/'+u.uid).get({source:'server'})),cid=us.exists&&us.data().cid;
    if(!confirmed(us))throw Error('not-ready');
    if(!cid)return null;
    const c=ahead?.cid===cid&&await ahead.got||await timed(fdb.doc('couples/'+cid).get({source:'server'}));
    if(!confirmed(c)||!c.exists||!(c.data().members||[]).includes(u.uid))throw Error('connection');
    if(ME?.uid!==u.uid)throw Error('account');
    CID=cid;CPL=c.data();INV=us.data().inv||'';OLDS=us.data().olds||null;return cid
  }

  // 관리자가 이용을 멈춘 계정. 확인하지 못하면 평소처럼 연다. 쓰는 것은 저장 규칙이 막는다.
  const STOPS={spam:'광고나 도배로 확인됐어요.',abuse:'다른 사람에게 피해를 준 것으로 확인됐어요.',fake:'거짓 신고나 문의로 확인됐어요.'};let stopped=false;
  const stopOf=u=>GUEST?null:(async()=>await early('stop',u)||timed(fdb.doc('blocked/'+u.uid).get({source:'server'})))().then(s=>s.exists?s.data():null,()=>null);
  function showStop(x){
    stopped=true;
    gate(head('이용이 멈춰 있어요')+'<p>'+(STOPS[x.why]||'이용 약관을 지키지 않은 것으로 확인됐어요.')+' 적어 둔 내용은 그대로 있어요.</p><button id="stopAgain" class="pri">다시 확인하기</button><button id="stopOut">다른 계정으로 로그인</button><button id="stopSet" class="sub">계정 설정과 탈퇴</button>');
    $i('stopAgain').onclick=()=>window.hcReload();$i('stopOut').onclick=()=>auth.signOut();$i('stopSet').onclick=()=>settings(()=>showStop(x))
  }
  // Invitations never establish membership just by opening a URL.
  function existingSpace(u,res){
    const own=incoming&&(CPL?.code===incoming||INV===incoming)&&CPL.members[0]===u.uid,alone=!!incoming&&!own&&CPL?.members?.length===1&&CPL.members[0]===u.uid;
    if(alone){carrySpace(u,res);return}
    gate(head(own?'내 초대 링크예요':'이미 이용 중인 공간이 있어요')+
     '<p>새로 연결하지 않았어요. 기존 공간과 기록을 그대로 유지합니다.</p><button id="keepSpace" class="pri">기존 공간으로</button><button id="switchInvite">다른 계정으로 로그인</button><p role="status" id="inviteAccount"></p>');
    $i('keepSpace').onclick=()=>{keepInvite('');badLink=false;res(u)};
    $i('switchInvite').onclick=async()=>{
      const buttons=[$i('keepSpace'),$i('switchInvite')];buttons.forEach(b=>b.disabled=true);
      try{await auth.signOut()}
      catch{buttons.forEach(b=>b.disabled=false);if($i('inviteAccount'))$i('inviteAccount').textContent='로그아웃을 확인하지 못했어요.'}
    }
  }
  // 혼자 쓰던 사람이 초대를 받았을 때. 쌓은 기록을 두고 가지 않게 함께 이어 담는다.
  // 켜 둔 앱이 옛 판이면 서버 규칙과 맞지 않아 연결이 막힐 수 있다. 초대 번호를 그대로 들고 한 번 새로 연다.
  const joinFresh=(e,code)=>{if(e?.code!=='permission-denied')return false;try{if(sessionStorage.getItem('hc-join-retry')===code)return false;sessionStorage.setItem('hc-join-retry',code)}catch{return false}keepInvite(code);window.hcReload();return true};
  const joinSay=e=>e?.code==='permission-denied'?'연결하지 못했어요. 앱을 완전히 닫았다가 초대 링크를 다시 눌러 주세요.':'서버에서 연결을 확인하지 못했어요. 연결 상태를 확인하고 다시 시도하세요.';
  function carrySpace(u,res){
    gate(head('같이 쓰자는 초대가 왔어요')+'<p>아는 상대가 보낸 링크인지 확인하세요. 연결하면 이름, 찜, 기록, 사진과 소득·자산의 합계를 서로 봐요.</p><p><span id="carryN">지금까지 쌓은 기록</span>, 사진, 댓글, 찜과 출발 동네를 상대가 보게 돼요. 소득과 모은 돈은 옮기지 않으니 연결한 뒤 다시 넣어 주세요.</p>'+
     '<button id="cjoin" class="pri">내 기록도 가지고 연결하기</button><button id="keepSpace">지금처럼 혼자 쓰기</button><button id="switchInvite" class="sub">다른 계정으로 로그인</button><p role="status" id="cmsg"></p>');
    const B=['cjoin','keepSpace','switchInvite'].map($i),say=t=>{if($i('cmsg'))$i('cmsg').textContent=t},from=CID,code=incoming;
    const live=()=>!ended&&ME?.uid===u.uid&&auth.currentUser?.uid===u.uid&&CID===from;
    HcCarry.count(fdb,from,u.uid).then(n=>{if($i('carryN')&&n)$i('carryN').textContent='지금까지 쌓은 기록 '+n+'개'}).catch(()=>{});
    $i('keepSpace').onclick=()=>{keepInvite('');badLink=false;res(u)};
    $i('switchInvite').onclick=async()=>{B.forEach(b=>b.disabled=true);try{await auth.signOut()}catch{B.forEach(b=>b.disabled=false);say('로그아웃을 확인하지 못했어요.')}};
    $i('cjoin').onclick=async()=>{
      if(!live())return;B.forEach(b=>b.disabled=true);say('서버에서 확인하고 있어요…');
      try{
        await timed(HcCarry.join(fdb,{uid:u.uid,name:u.displayName||'',from,code,ticketOf:validTicket,FV:FV(),alive:live}),18000);
        keepInvite('');act('joined');try{sessionStorage.setItem('mate-join',u.uid)}catch{}window.hcReload()
      }catch(e){
        if(joinFresh(e,code))return;
        B.forEach(b=>b.disabled=false);
        say(e.message==='missing'?'만료됐거나 사용한 번호예요. 새 링크를 요청하세요.':joinSay(e));
        if(e.message==='missing')$i('cjoin').hidden=true
      }
    }
  }
  function showLink(u,res){ready(()=>{
    gate(head(incoming?'같이 쓰자는 초대가 왔어요':'어떻게 시작할까요?')+
     (incoming?'<p>아는 상대가 보낸 링크인지 확인하세요. 수락하면 이름, 찜, 기록, 사진과 소득·자산의 합계를 서로 봐요.</p>':
       '<p>혼자서도 전부 쓸 수 있어요. 초대는 나중에 해도 돼요.</p>')+
     '<button id="cnew" class="pri">혼자 시작하기</button>'+
     '<label for="ccode">'+(incoming?'초대 번호':'초대 번호를 받았다면')+'</label><input id="ccode" placeholder="8자리 번호" maxlength="8" autocapitalize="characters">'+
     '<button id="cjoin">초대 번호로 연결</button><button id="cancelInvite" hidden>초대 닫기</button>'+
     '<p id="cmsg" role="status"></p><button id="gout" class="sub">다른 계정으로 로그인</button><button id="accountBefore" class="sub">계정 설정</button>');
    const field=$i('ccode'),join=$i('cjoin'),create=$i('cnew'),out=$i('gout'),status=$i('cmsg'),cancel=$i('cancelInvite');
    field.setAttribute('aria-label','초대 번호 8자리');field.autocomplete='one-time-code';field.spellcheck=false;
    if(incoming){
      field.value=incoming;field.readOnly=true;create.hidden=true;cancel.hidden=false;
      join.className='pri';join.textContent='초대 수락하고 연결';
    }else if(badLink){status.textContent='초대 링크를 확인할 수 없어요. 새 링크나 8자리 번호를 요청하세요.';badLink=false}
    cancel.onclick=()=>{keepInvite('');showLink(u,res)};
    field.oninput=()=>{field.value=field.value.toUpperCase().replace(/\s/g,'')};
    field.onkeydown=e=>{if(!field.readOnly&&e.key==='Enter'&&!e.isComposing)join.click()};
    out.onclick=()=>auth.signOut();$i('accountBefore').onclick=()=>settings(()=>showLink(u,res));
    const lock=v=>[field,join,create,cancel,out,$i('accountBefore')].forEach(b=>b.disabled=v);
    const current=()=>join.isConnected&&!ended&&ME?.uid===u.uid&&auth.currentUser?.uid===u.uid;
    async function link(fresh){
      if(!current()||join.disabled||fresh&&incoming)return;
      const code=fresh?rnd():field.value.trim().toUpperCase();
      if(!codeOK(code)){status.textContent='초대 번호 8자리를 확인해 주세요.';field.focus();return}
      lock(true);status.textContent='서버에서 확인하고 있어요…';
      const slow=setTimeout(()=>{status.textContent='서버 응답을 기다리고 있어요. 네트워크를 확인해 주세요.'},8000);
      try{
        const userRef=fdb.doc('users/'+u.uid),codeRef=fdb.doc('codes/'+code);
        const result=await timed(fdb.runTransaction(async tx=>{
          const user=await tx.get(userRef);
          if(!current())throw Error('account');
          if(user.exists&&user.data().cid)return 'existing';
          const invite=await tx.get(codeRef);
          if(!current())throw Error('account');
          if(fresh){
            if(invite.exists)throw Error('collision');
            const ref=fdb.collection('couples').doc();
            tx.set(ref,{members:[u.uid],names:{[u.uid]:u.displayName||''},code,at:Date.now()});
            tx.set(codeRef,{cid:ref.id,owner:u.uid,issuedAt:FV().serverTimestamp()});tx.set(userRef,{cid:ref.id},{merge:true});
          }else{
            const ticket=validTicket(invite);
            if(!ticket||ticket.owner===u.uid)throw Error('missing');
            const cid=ticket.cid;
            tx.update(fdb.doc('couples/'+cid),{members:FV().arrayUnion(u.uid),['names.'+u.uid]:u.displayName||'',via:code});
            tx.set(userRef,{cid},{merge:true});tx.delete(codeRef);
          }
          return fresh?'new':'joined'
        }),18000);
        if(!current())return;
        if(!await loadCouple(u))throw Error('not-ready');if(!current())return;
        if(result==='existing'){existingSpace(u,res);return}
        keepInvite('');act(result==='joined'?'joined':'space');
        if(result==='joined'){try{sessionStorage.setItem('mate-join',u.uid)}catch{}res(u);return}
        if(guestLoad().any){res(u);return}
        gate(head('준비됐어요')+'<p>이제 하나씩 채워 봐요.</p><button id="cgo" class="pri">시작하기</button><button id="cbud">집 예산부터 입력</button>'+(window.ListIn?.ON?'<button id="cnv">네이버 맛집 목록 가져오기</button>':'')+'<details class="callMate"><summary>함께 볼 사람 초대 (선택)</summary><p>연결하면 소득과 모은 돈의 합계, 찜, 기록, 사진을 서로 봐요.</p><div id="ticket"></div></details>');
        $i('cgo').onclick=()=>res(u);
        // 저장해 둔 맛집부터 옮기고 싶은 사람은 앱이 열리면 바로 가져오기 창에서 시작한다.
        if($i('cnv'))$i('cnv').onclick=()=>{try{sessionStorage.setItem('nv-go',u.uid)}catch{}res(u)};
        // 돈 이야기부터 꺼내지 않는다. 집 예산을 먼저 고른 사람만 내 정보 칸에서 시작한다.
        $i('cbud').onclick=()=>{try{localStorage.setItem('hc-first',u.uid);localStorage.setItem('hc-tab','"apt"');localStorage.setItem('hc-avw','"list"')}catch{}res(u)};
        showTicket(code)
      }catch(e){
        if(!current())return;
        if(!fresh&&joinFresh(e,code))return;
        if(e.message==='missing'){
          status.textContent='만료됐거나 사용한 번호 또는 잘못된 초대예요. 새 링크를 요청하세요.';
          keepInvite('');field.readOnly=false;field.value='';cancel.hidden=true;create.hidden=false;join.textContent='초대 번호로 연결';join.className=''
        }else status.textContent=joinSay(e);
        lock(false)
      }finally{clearTimeout(slow)}
    }
    create.onclick=()=>link(true);join.onclick=()=>link(false)
  })}

  // 1.5) 약관 동의: 필수 항목에 동의해야 넘어간다. 고객 지원용 요약도 동의 문서와 함께 저장한다
  const AGV='2026-12-31-1',AGOLD=['2026-12-30-2','2026-12-30-1','2026-12-29-2','2026-12-29-1','2026-12-23-2'],AGFROM=Date.parse('2027-01-31T00:00:00+09:00');
  const AG=[['tos','이용약관',1,`<b>시행일</b> 2027년 1월 31일. 그 전까지는 아래 지금 약관이 적용됩니다.<br><b>제1조 목적</b> 이 약관은 근혁(이하 "운영자")이 제공하는 가보니(이하 "서비스")의 이용 조건과 운영자와 이용자의 권리와 의무를 정합니다.<br><b>제2조 서비스 내용</b> 서비스는 다음을 제공합니다.<br>1. 맛집, 카페, 나들이 장소를 지도와 목록으로 찾고 점수와 순위를 보는 기능<br>2. 다녀온 곳, 글, 사진을 기록하고, 직접 고른 것만 다른 이용자에게 보이는 기능. 다녀온 맛집을 추천하거나 열어 주고, 다른 사람의 추천과 순위를 보는 기능<br>3. 일정과 데이트 순서를 짜고, 연결한 사람과 함께 보는 기능<br>4. 공공기관이 공개한 실거래가, 청약 공고, 지원 제도를 보여 주는 기능<br>5. 이용자가 넣은 값으로 대출 한도, 세금, 출퇴근 시간을 계산하는 기능<br><b>제3조 정보의 성격</b> 점수, 순위, 가격, 한도, 세금, 자격은 참고용입니다. 서비스는 부동산 중개, 대출 판매나 중개, 투자 자문을 하지 않습니다. 계약이나 신청 전에는 공인중개사, 금융기관, 담당 기관에서 다시 확인해 주세요.<br><b>제4조 가입과 계정</b> 만 14세 이상만 가입할 수 있습니다. 구글 등 외부 계정으로 로그인하며, 다른 사람의 계정이나 정보를 쓰면 안 됩니다.<br><b>제5조 함께 볼 사람 연결</b> 두 사람이 모두 동의해야 연결됩니다. 연결하면 입력한 소득, 자산, 관심 집 등의 정보를 함께 봅니다. 어느 쪽이든 언제든 끊을 수 있습니다. 상대의 정보를 대신 적으면 상대가 승인해야 반영됩니다.<br><b>제6조 게시물</b> 글과 사진의 권리와 책임은 올린 사람에게 있습니다. 운영자는 서비스 안에서 보여 주는 데만 씁니다. 남의 글과 사진, 다른 사람의 얼굴을 허락 없이 올리면 안 됩니다. 돈, 물건, 할인을 받고 쓴 글은 맨 앞에 "광고"라고 적어야 합니다. 추천 맛집에는 직접 다녀온 가게만 올립니다. 돈, 물건, 할인을 받은 가게는 올릴 수 없습니다. 새 추천은 하루 열 곳까지입니다.<br><b>제7조 삭제와 임시조치</b> 권리를 침해당한 사람은 신고, 문의 또는 메일로 삭제를 요청할 수 있습니다. 운영자는 지체 없이 지우거나 가리고, 요청한 사람과 올린 사람에게 알립니다. 다툼이 예상되면 30일 안에서 가려 둡니다. 올린 사람은 다시 보이게 해 달라고 요청할 수 있습니다. 추천 맛집은 집이나 개인 정보가 드러났다는 신고가 들어오면 바로 가립니다. 광고라는 신고는 서로 다른 세 사람에게서 들어오면 가립니다. 가린 뒤에는 운영자가 확인합니다.<br><b>제8조 금지 행위</b> 거짓 정보 입력, 정보 도용, 자동으로 긁어 가기, 서비스 방해, 불법이거나 음란하거나 비방하는 글, 여러 계정으로 추천 수를 늘리는 일, 허락 없는 영리 이용을 금지합니다. 어기면 이유를 알리고 글을 가리거나 이용을 제한할 수 있습니다. 급한 피해를 막아야 하면 먼저 제한하고 바로 알립니다.<br><b>제9조 요금과 광고</b> 서비스는 무료입니다. 유료 기능이 생기면 쓰기 전에 값과 조건을 알립니다. 광고가 실릴 수 있고, 광고에는 광고라고 적습니다. 광고 상품의 내용과 거래 책임은 광고주에게 있습니다.<br><b>제10조 중단과 변경</b> 점검, 장애, 자료를 주는 기관의 사정으로 서비스가 멈추거나 바뀔 수 있습니다. 미리 알 수 있으면 앞서 알립니다.<br><b>제11조 책임의 범위</b> 운영자는 고의나 과실로 생긴 손해를 관련 법에 따라 책임집니다. 천재지변이나 이용자의 잘못으로 생긴 손해는 책임지지 않습니다.<br><b>제12조 탈퇴</b> 마이 → 내 정보 관리 → 회원 탈퇴에서 언제든 탈퇴할 수 있습니다. 함께 쓰던 공간의 자료는 상대에게 남을 수 있습니다.<br><b>제13조 약관 변경</b> 바뀌면 시행 7일 전에, 이용자에게 불리하면 30일 전에 앱에서 알리고 다시 동의를 받습니다.<br><b>제14조 분쟁</b> 대한민국 법을 따르고, 법원은 민사소송법에 따라 정합니다.<br><b>운영자</b> 근혁 · 문의 geunhyukyang@gmail.com<details class="lawOld"><summary>지금 약관 (2027년 1월 30일까지)</summary><p><b>제1조 목적</b> 이 약관은 가보니(옛 이름 우리터, 이하 "서비스")의 이용 조건과 운영자·이용자의 권리와 의무를 정합니다.<br><b>제2조 서비스 내용</b> 공공기관이 공개한 실거래가·청약 공고·지원 제도를 모아 보여 주고, 이용자가 넣은 소득·자산·직장 위치로 대출 한도·세금·출퇴근·추천 순위를 계산해 보여 줍니다.<br><b>제3조 정보의 성격</b> 서비스가 보여 주는 가격·한도·세금·자격은 참고용 계산값이며 투자 권유나 중개·대출 상담이 아닙니다. 실제 가격·한도·자격은 계약·신청 전에 공인중개사, 금융기관, 해당 기관 공고로 반드시 확인해야 하며, 이를 확인하지 않아 생긴 손해는 운영자가 책임지지 않습니다.<br><b>제4조 계정</b> 구글 등 외부 계정으로 로그인합니다. 계정 관리 책임은 이용자에게 있으며, 다른 사람의 계정이나 정보를 쓰면 안 됩니다.<br><b>제5조 함께 볼 사람 연결</b> 초대 번호로 연결한 두 사람은 서로의 소득·자산·관심 단지 등 입력한 정보를 함께 봅니다. 연결은 어느 쪽이든 언제든 끊을 수 있습니다. 상대의 정보를 대신 적으면 상대가 승인해야 반영됩니다.<br><b>제6조 금지 행위</b> 거짓 정보 입력, 타인 정보 도용, 자동 수집(긁어 가기), 서비스 방해·과도한 접속, 불법·음란·비방 글 게시, 영리 목적의 무단 이용을 금지합니다. 위반 시 사전 알림 없이 이용을 제한하거나 글을 지울 수 있습니다.<br><b>제7조 게시물</b> 후기·댓글의 책임은 작성자에게 있습니다. 권리 침해 신고가 들어오면 가리거나 지울 수 있습니다.<br><b>제8조 광고</b> 서비스는 무료이며 광고가 실릴 수 있습니다. 광고 상품의 내용과 거래 책임은 광고주에게 있습니다.<br><b>제9조 중단·변경</b> 점검, 자료 제공 기관의 사정, 천재지변 등으로 서비스가 멈추거나 바뀔 수 있으며, 무료 서비스의 중단·오류로 인한 손해는 고의나 중대한 과실이 없는 한 책임지지 않습니다.<br><b>제10조 탈퇴</b> 마이 → 내 정보 관리 → 회원 탈퇴에서 요청할 수 있습니다. 현재 공간의 개인 기록과 계정은 별도로 삭제하며, 공동 자료와 이전 공간의 기록이 남을 수 있습니다.<br><b>제11조 약관 변경</b> 바뀌면 시행 7일 전(불리한 변경은 30일 전) 앱 안에서 알리고, 다시 동의를 받습니다.<br><b>제12조 분쟁</b> 대한민국 법을 따르며, 관할 법원은 민사소송법에 따릅니다.<br><b>제13조 게시글 삭제·임시조치 요청</b> 사생활 침해나 명예훼손 등 권리를 침해하는 글·사진은 피드의 신고, 마이 → 문의와 답변, 또는 개인정보 보호책임자 메일로 침해 사실을 소명해 삭제나 반박 내용의 게재를 요청할 수 있습니다. 요청을 받으면 지체 없이 삭제·임시조치를 하고 요청한 사람과 글을 올린 사람에게 알리며, 다툼이 예상되면 30일 이내로 임시조치합니다. 올린 사람은 같은 방법으로 다시 보이게 해 달라고 요청할 수 있습니다.<br><b>2027년 1월 31일부터 바뀔 게시물 약속</b> 글과 사진의 권리와 책임은 올린 사람에게 있습니다. 모두에게 보이기로 고른 것만 가보니 안에서 보여 줍니다. 남의 사진이나 글, 다른 사람의 얼굴을 허락 없이 올리면 안 됩니다. 돈, 물건, 할인을 받고 쓴 글은 맨 앞에 '광고'라고 적어야 합니다. 권리를 침해당한 사람은 신고나 문의로 삭제를 요청할 수 있습니다. 확인하는 동안 길게 30일까지 가릴 수 있고, 올린 사람은 문의로 다시 보이게 해 달라고 할 수 있습니다.<br><b>운영자</b> 가보니 운영자 · 마이 → 문의와 답변</p></details>`],
   ['pri','개인정보 수집·이용 동의',1,`<b>수집 항목</b><br>· 선택한 간편 로그인 연결 시 제공사별 식별자의 해시와 내 계정의 연결 정보를 저장합니다. 내 정보 관리에서 해제하거나 탈퇴하면 이 연결을 삭제합니다.<br>· 혼자 쓰다 상대와 연결하면 내가 쌓은 기록, 사진, 댓글, 찜, 데이트 출발 동네를 함께 쓰는 공간에 옮겨 담습니다. 원본은 나만 볼 수 있게 두며, 옮긴 기록을 지우면 원본도 지우고 탈퇴하면 모두 지웁니다.<br>· 로그인: 이름(별명), 이메일, 계정 고유 번호, 프로필 사진 주소<br>· 직접 입력: 세전 연봉, 자산·저축액, 생년월일, 입사일·재직 정보, 직장 위치, 사는 곳(동까지), 사는 형태, 데이트 출발 동네(고르면 연결한 상대에게도 보여요), 점심과 저녁에 고른 음식(연결한 상대에게도 보여요), 취향 게임에서 고른 답(둘 다 고르면 연결한 상대에게도 보여요), 상대에게 보낸 데이트 코스와 받은 코스에 한 답(날짜와 시간, 동네, 가게 번호와 찾는 말, 고른 장소의 위치, 예상 비용, 한마디. 연결한 상대에게만 보이고, 약속을 잡거나 그날이 지나면 앱을 열 때 지워요), 청약통장 가입·납입 월, 결혼·무주택 여부, 함께 사는 미성년 자녀 수와 2년 안에 태어난 아이가 있는지(답한 경우), 사귄 날·결혼한 날·혼인신고일(적은 경우), 집 계약일·잔금일·이사일과 은행 상담 내용(은행 이름, 들은 한도와 금리, 메모, 적은 경우), 전월세 방문 체크(집 별명, 확인한 항목, 메모)와 고른 특약(적은 경우), 지출 항목별 합계, 보험 가입 내용, 관심 단지·메모·후기·댓글·문의 내용, 둘만의 기록에 올린 글·사진·하트와 붙인 장소·링크, 서로 남긴 댓글, 짜 둔 데이트 순서, 별명과 모두에게 보이기로 고른 글·사진·별점·가게, 팔로우·안 보기·신고 내용<br>· 추천 맛집을 쓰는 경우: 추천하거나 열어 준 가게의 이름, 동네(구까지), 음식 종류, 한마디, 하루에 추천한 수, 추천 신고 내용<br>· 나만의 맛집을 등록하는 경우: 가게 이름, 핀으로 맞춘 가게 위치, 음식 종류, 한마디. 승인 전에는 본인과 관리자만 보고, 승인하면 올린 사람 표시 없이 가보니에 로그인한 사람에게 보입니다. 내려 달라고 하거나 탈퇴하면 관리자가 확인하고 내립니다.<br>· 선택 입력(따로 동의할 때만): 갚고 있는 대출의 한 달 합계, 또는 대출의 종류·금액·금리·매달 내는 돈. 동의한 범위만 서버에 저장해 연결한 상대에게 보이고, 끄거나 탈퇴하면 지웁니다. 동의하지 않으면 기기에만 남습니다<br>· 자동 생성: 접속 일시, 연결한 상대에게 보이는 접속 상태(마이에서 끌 수 있음), 기기·브라우저 정보, 오류 기록<br>· 활동 이력: 가린 이름, 로그인 이메일(마케팅 수신에 동의하면 전체, 아니면 일부를 가림), 마케팅 수신 여부, 가입일, 접속한 날과 시각, 지금 접속 중인지, 이용 시간, 처음 들어온 경로, 기종과 운영체제, 집 찾기 단계, 정보를 바꾼 시각과 항목 이름. 바꾼 값(금액, 주소, 집 이름 등)은 이력에 넣지 않습니다.<br>· 이용 통계: 누른 메뉴와 본 지역·단지, 찜한 집의 횟수, 앱 오류. 누구인지는 남기지 않습니다.<br>· 가게 사장님이 가게 등록을 신청한 경우: 가게 이름과 주소, 업종, 직접 적은 영업시간·메뉴·사진·소개·가게 전화·예약 주소, 사업자등록번호와 사업자등록증 사진. 식당과 카페는 영업신고증 사진을, 부동산은 중개사무소 등록번호와 공인중개사 자격증 사진을 함께 받습니다. 사업자등록번호와 서류 사진은 사장님인지 확인하는 데만 쓰고 관리자만 보며, 승인하거나 돌려보내면 바로 지웁니다. 신청을 취소하거나 탈퇴해도 지웁니다. 승인한 가게 정보(부동산은 중개사무소 등록번호 포함)는 가보니에 로그인한 사람에게 보입니다. 내려 달라고 신청하거나 탈퇴하면 관리자가 확인하고 내립니다.<br>· 받지 않는 것: 주민등록번호, 계좌번호, 카드번호, 상세 주소(번지·호수), 가맹점별 결제 내역<br><b>이용 목적</b> 본인 확인과 로그인 유지, 연결한 사람과의 정보 공유, 대출 한도·세금·출퇴근·청약 자격·추천 순위 계산, 추천 맛집과 자주 가는 맛집 순위 만들기, 알림 제공, 문의 응대, 부정 이용 방지, 서비스 제공 및 개선<br><b>보유 및 삭제</b> 가입 중 서버와 기기에 정보를 저장합니다. 탈퇴할 때 현재 계정의 지출·관심 내역, 현재 공간의 내 댓글·기록·사진과 활동 이력, 모두에게 보인 글과 사진, 별명, 팔로우와 안 보기 목록, 보낸 문의 삭제를 요청합니다. 탈퇴가 있었다는 사실은 이름 없이 날짜만 남습니다. 접속 기록은 최근 100일, 활동은 최근 80건까지만 보관합니다. 지운 기록과 사진은 되돌릴 수 있게 나만 볼 수 있는 자리에 30일 두고, 그 뒤 앱을 열 때 지웁니다. 탈퇴하면 바로 지웁니다. 볼 수 있는 기록과 사진의 사본을 쓰는 기기에도 두며, 로그아웃하거나 탈퇴하면 지웁니다. 연결을 끊으면 내 기록과 사진을 나만 쓰는 새 공간에 옮겨 담고, 함께 쓰던 공간의 것은 상대에게 남습니다. 상대가 남은 경우 공동 소득·자산·위치 등의 자료와 이전 공간에 남긴 글은 자동 삭제되지 않을 수 있습니다. 다른 사람의 글이나 추천을 신고한 내용은 운영자가 확인을 마칠 때까지 남습니다. 추천과 열어 준 맛집은 본인이 닫거나 연결을 끊거나 탈퇴하면 바로 지우고 순위에서도 빠집니다. 하루에 추천한 수는 다음 날부터 앱을 열 때 지웁니다. 신고로 가려진 가게의 표시는 다시 올리는 것을 막으려고 탈퇴할 때까지 남깁니다. 탈퇴할 때까지 보관합니다.<br><b>공동 자료</b> 연결된 두 사람은 공동 프로필 원본을 읽을 수 있으며, 내 정보는 바로 저장하고 상대 정보와 함께 정한 값은 상대의 승인을 받아 바꿉니다. 화면에는 두 사람의 합계만 보이고, 자세한 내용은 본인이 켰을 때만 상대 화면에 보입니다. 화면 표시를 끄더라도 서버의 접근 권한이 사라지지 않습니다.<br><b>모두에게 보이는 글</b> 직접 고른 기록만 가보니에 로그인한 사람에게 별명으로 보입니다. 글, 사진, 별점과 직접 적은 가게 이름, 가게 번호가 보이고 이름, 이메일, 집 이름, 주소는 넣지 않습니다. 둘이 쓰는 기록은 두 사람이 모두 좋다고 해야 보입니다. 언제든 내릴 수 있고, 내리거나 연결을 끊거나 탈퇴하면 지웁니다. 신고를 받은 글은 운영자가 볼 수 있습니다. 추천 맛집은 본인이 추천하거나 열어 준 음식점과 카페만 가보니에 로그인한 사람에게 보입니다. 가게 이름, 동네, 음식 종류, 별명, 한마디만 보이고 사진, 간 날, 점수, 함께 간 사람은 보이지 않습니다. 처음에는 모두 닫혀 있습니다. 상대가 쓴 기록은 상대만 열 수 있습니다. 다섯 명 이상이 추천하거나 열어 준 가게는 다녀온 사람 수로 순위에 나옵니다.<br><b>다녀온 곳 모으기 (선택)</b> 켠 동안 읽은 내 위치와 20분 넘게 머문 자리, 시각을 씁니다. 다녀온 곳을 고르게 돕고, 고른 곳의 종류·머문 시간·차례를 다음 코스에 맞추기 위해서입니다. 내 휴대전화에만 두고 가보니 서버에는 저장하지 않으며, 기록 쓰기로 직접 저장한 것만 예외입니다. 고르지 않은 자리는 7일, 고른 가게는 지울 때까지(가장 최근 200곳) 두고, 로그아웃하면 모두 지웁니다. 가까운 가게 보기를 누를 때 그 자리를 카카오에 보내며, 이름과 계정은 함께 보내지 않습니다. 거절해도 다른 기능은 그대로 쓸 수 있습니다.<br><b>처리 위탁·국외 이전</b> 자료 보관과 로그인 처리를 위해 Google LLC(파이어베이스)에 맡깁니다. 적은 자료와 사진은 서울 서버에 두는 것으로 알고 있고, 로그인 정보(이름, 이메일, 계정 번호, 프로필 사진 주소, 아이피 주소)는 미국에 둡니다. 로그인할 때 인터넷으로 보내고 탈퇴할 때까지 둡니다. 아이피 주소는 몇 주, 탈퇴한 뒤 남은 사본은 길게 180일 안에 구글이 지웁니다(firebase.google.com/support/privacy, 2026년 12월 27일 확인). 화면 제공은 GitHub, Inc.(미국), 지도와 장소 검색은 (주)카카오를 이용하며 이때 접속 정보(아이피 주소 등), 검색어, 보고 있는 지도 자리가 전달됩니다. 자동 접속·도배를 막는 앱 체크를 켜면 사람에 의한 접속인지 확인하는 신호가 구글(reCAPTCHA)에 전달됩니다. 위치 사용을 허용하면 앱을 열 때와 내 위치를 누를 때 좌표를 읽어 가까운 곳을 찾습니다. 이때 좌표도 이름 없이 카카오에 전달되고, 마지막 위치는 이 기기에만 남기며 가보니 서버에는 저장하지 않습니다. 기기나 브라우저 설정에서 위치 사용을 끌 수 있습니다. 실제 이동 시간을 켜면 집, 직장, 사는 동네의 위치 좌표만 (주)카카오모빌리티에 전달하고, 이름과 계정 정보는 보내지 않으며 결과는 저장하지 않습니다. 걷는 시간과 대중교통 시간은 Cloudflare, Inc.(미국)의 서버에 둔 가보니 중계 프로그램을 거쳐 (주)카카오에 묻습니다. 이때 출발할 곳과 도착할 곳의 좌표, 접속 정보(아이피 주소)가 그 서버를 거칩니다. 내 위치에서 출발하면 100m쯤으로 뭉뚱그린 좌표만 보냅니다. 이름과 계정은 보내지 않고, 좌표와 결과는 저장하지 않습니다. 버스·지하철 도착, 응급실·약국, 가게 사진과 점수를 찾을 때도 같은 회사의 서버를 거칩니다. 기록에 담은 영상은 재생을 누를 때만 유튜브(Google LLC, YouTube API 서비스 사용)나 틱톡(TikTok)에서 불러오며, 이때 접속 정보가 그곳에 전달됩니다. 데이트 화면에 맛집 영상이나 장소 사진이 있으면 그 그림은 누르기 전에도 유튜브와 한국관광공사 서버에서 불러오며 접속 정보가 그곳에 전달됩니다. 구글 개인정보처리방침은 policies.google.com/privacy, 유튜브 약관은 youtube.com/t/terms에서 볼 수 있습니다.<br><b>국외 이전을 거부하는 방법</b> 로그인 정보는 미국에 있는 구글 서버에 보관됩니다. 원하지 않으면 가입하지 않거나, 마이 → 내 정보 관리 → 회원 탈퇴에서 멈출 수 있습니다. 거부하면 로그인이 필요한 기능은 쓸 수 없습니다.<br><b>국외 이전의 근거</b> 로그인과 자료 보관을 맡기기 위한 것으로, 계약을 맺고 지키는 데 필요한 처리 위탁과 보관입니다(개인정보 보호법 제28조의8).<br><b>자동으로 모으는 정보와 거부 방법</b> 로그인을 유지하고 화면을 빨리 열려고 브라우저 저장 공간을 씁니다. 브라우저 설정에서 지우거나 막을 수 있고, 막으면 로그인이 풀릴 수 있습니다.<br><b>이용자의 권리</b> 내 정보를 보거나, 고치거나, 지우거나, 처리를 멈춰 달라고 요청할 수 있습니다. 앱의 문의나 아래 연락처로 요청하면 됩니다. 대리인도 위임장을 내고 요청할 수 있습니다. 마이에서 내용을 확인·수정하고, 계정 설정에서 마케팅 수신 철회 및 탈퇴를 진행할 수 있습니다. 만 14세 미만은 가입할 수 없습니다.<br><b>동의를 거부할 권리</b> 동의를 거부할 수 있으나, 필수 항목에 동의하지 않으면 서비스를 이용할 수 없습니다.<br><b>안전 조치</b> 운영자와 권한을 받은 사람만 맡은 범위 안에서 볼 수 있게 하고, 권한을 주고 거둔 일을 기록합니다. 관리자와, 관리자가 권한을 준 운영자·부운영자가 맡은 권한 안에서만 문의와 답변, 활동 이력과 이용 통계를 확인합니다. 회원 목록은 관리자만 파일로 받을 수 있습니다. 권한을 주고 거둔 일과 파일을 받은 때는 기록에 남습니다. 소득·자산·위치와 찜 목록은 운영자가 볼 수 없습니다. 연결한 상대는 공동 저장 자료를 볼 수 있습니다. 화면의 비공개 설정만으로 공동 저장 원본에 대한 접근이 차단되지는 않습니다.<br><b>운영자와 개인정보 보호책임자</b> 운영자는 근혁입니다. 개인정보 보호책임자는 운영자 근혁이고 연락처는 <a href="mailto:geunhyukyang@gmail.com">geunhyukyang@gmail.com</a>입니다.<br>내 정보나 사진, 글을 지워 달라는 요청은 로그인하지 않아도 이 메일로 보낼 수 있습니다. 앱에서는 마이 → 문의와 답변으로도 받습니다.<br><b>침해 신고·상담</b> 개인정보침해 신고센터, 개인정보 분쟁조정위원회에 상담이나 조정을 신청할 수 있습니다. 개인정보침해신고센터 118 · 개인정보분쟁조정위원회 1833-6972 · 경찰청 182`],
   ['age','만 14세 이상입니다',1,''],
   ['mkt','광고성 정보(마케팅) 수신 동의',0,`새 기능, 조건에 맞는 단지·청약 소식, 이벤트·제휴 혜택을 앱 알림, 이메일 등으로 보내 드립니다. 동의하지 않아도 서비스를 이용할 수 있고, 언제든 메뉴에서 끌 수 있습니다. 수신 동의 여부와 일시를 기록합니다.`],
   ['night','야간 광고성 정보 수신 동의',0,`위 수신 동의와 따로 받는 동의입니다. 밤 9시부터 다음 날 아침 8시 사이에도 앱에서 광고 소식을 보여 드립니다. 동의하지 않으면 그 시간에는 보이지 않습니다.`]];
  ready(()=>{const el=document.getElementById('policy-text');if(el)el.innerHTML=AG.find(x=>x[0]==='pri')[3];const t=document.getElementById('terms-text');if(t)t.innerHTML=AG[0][3]});
  let answers=null,userSeen=null;
  async function needAgree(u){
    userSeen=null;
    if(GUEST){answers={uid:u.uid,a:{}};return false}
    const d=await early('user',u)||await timed(fdb.doc('users/'+u.uid).get({source:'server'}));
    if(auth.currentUser?.uid!==u.uid)throw Error('session');
    const a=d.data()?.agree||{};
    answers={uid:u.uid,a};userSeen={uid:u.uid,s:d};
    return !(a.ver===AGV&&a.age===true&&a.tos===true&&a.pri===true)
  }
  // 연결 상대의 이름과 접속 표시. 자료는 couples/{방}/presence/{계정}에 두고 시각은 서버 시각만 쓴다.
  // 무료 한도를 아끼려고 열 때, 나갈 때, 열어 둔 동안 5분마다만 적는다.
  const PEER_BEAT=300000,PEER_LIVE=390000;
  function startPresence({space,uid,peerOf,nameOf,alive}){
    const spot=id=>fdb.doc('couples/'+space+'/presence/'+id);
    const linked=()=>alive()&&!!peerOf(),seenNow=()=>document.visibilityState==='visible';
    let stop=null,watching=null,mine,theirs,known=false,failed=false,skew=0,last=0,shown=null,saving=false;
    const paint=()=>{for(const el of document.querySelectorAll('[data-peer-live]')){
      const p=window.hcPeer();if(!p)continue;
      el.dataset.on=p.on?'1':'0';if(el.textContent!==p.text)el.textContent=p.text}
      window.dispatchEvent(new Event('hc-presence'))};
    const send=async on=>{
      if(!linked()||!known||busy||mine?.show===false&&on||shown===on&&on&&Date.now()-last<PEER_BEAT-5000)return;
      shown=on;last=Date.now();
      try{await spot(uid).set({on,show:mine?.show!==false,at:FV().serverTimestamp()})}catch{shown=null}
    };
    function watch(){
      const peer=linked()?peerOf():null;
      if(peer===watching)return;
      stop?.();stop=null;watching=peer;mine=theirs=undefined;known=failed=false;shown=null;
      if(!peer){paint();return}
      const offs=[uid,peer].map(id=>spot(id).onSnapshot({includeMetadataChanges:true},s=>{
        if(watching!==peer||s.metadata?.hasPendingWrites||s.metadata?.fromCache)return;
        const v=s.exists?s.data():null;
        if(id===peer){theirs=v;failed=false;paint();return}
        const before=mine?.at?.toMillis?.(),at=v?.at?.toMillis?.(),first=!known;
        if(!first&&at&&at!==before)skew=at-Date.now();
        mine=v;known=true;
        if(first||shown&&v?.on===false&&v.show!==false)shown=null;
        if(seenNow()&&!shown)send(true);
        paint()
      },()=>{if(watching===peer&&id===peer){failed=true;paint()}}));
      stop=()=>offs.forEach(off=>off())
    }
    window.hcPeer=()=>{
      if(!linked())return null;
      const name=window.hcSafe(String(nameOf(peerOf())||'').trim()),v=theirs,at=v?.at?.toMillis?.(),age=at?Math.max(0,Date.now()+skew-at):null;
      const on=!failed&&navigator.onLine!==false&&v?.show!==false&&v?.on===true&&age!=null&&age<PEER_LIVE;
      const min=age==null?0:Math.floor(age/60000),ago=min<1?'방금':min<60?min+'분 전':min<1440?Math.floor(min/60)+'시간 전':Math.floor(min/1440)+'일 전';
      return {name,on,text:failed||navigator.onLine===false?'접속 상태를 확인하지 못했어요':v===undefined?'접속 상태 확인 중':v===null?'아직 접속 기록이 없어요':v.show===false?'접속 표시를 꺼 두었어요':on?'지금 접속 중':'마지막 접속 '+ago}
    };
    window.hcMyPresence=()=>linked()&&known?mine?.show!==false:null;
    window.hcShowPresence=async show=>{
      if(!linked()||!known||saving)throw Error('session');
      saving=true;
      try{await timed(spot(uid).set(show?{on:true,show:true,at:FV().serverTimestamp()}:{on:false,show:false}));mine={...mine,show};shown=show;last=Date.now()}
      finally{saving=false;paint()}
    };
    window.hcAway=()=>shown?send(false):Promise.resolve();
    document.addEventListener('visibilitychange',()=>seenNow()?send(true):window.hcAway());
    addEventListener('pagehide',()=>window.hcAway());
    for(const e of ['online','offline'])addEventListener(e,paint);
    addEventListener('hc-calendar-scope',watch);
    setInterval(()=>{if(!seenNow())return;if(Date.now()-last>=PEER_BEAT)send(true);paint()},30000);
    watch()
  }
  // On a slow reload, #gate is the one visible surface. Retire the previous account first.
  function retireSession(clearLocal){
    if(ended)return;
    lock();
    gate(`<div style="margin:auto 0;padding:12px 0"><img src="icons/apple-180-brand-v67.png" alt=""><h2>가보니</h2><p role="status">계정 상태를 다시 확인하고 있어요.</p><button type="button" id="resumeGate" class="pri" style="margin-top:18px">다시 불러오기</button></div>`);
    ended=true;answers=null;
    $i('resumeGate').onclick=()=>window.hcReload();
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
    try{
      if(clearLocal&&ownsSession?.())purgeDevice();
    }finally{window.hcReload()}
  }
  window.mySession=()=>{
    if(ended)return null;
    const u=auth.currentUser;
    if(!u||ME?.uid!==u.uid||answers?.uid!==u.uid)return null;
    const google=u.providerData?.find(x=>x.providerId==='google.com');
    const email=String(google?.email||u.email||'');
    return {kind:google?'구글 계정':'로그인 중',email:email.includes('@')?email[0]+'•••'+email.slice(email.lastIndexOf('@')):'',mkt:answers.a.mkt,night:answers.a.night===true}
  };
  async function saveAgreement(uid,a){
    const ref=fdb.doc('users/'+uid);
    const result=await fdb.runTransaction(async tx=>{
      const prior=(await tx.get(ref)).data()?.agree||{};
      if(auth.currentUser?.uid!==uid)throw Error('session');
      const merged={...prior,...a};
      if(typeof prior.mkt==='boolean'){
        merged.mkt=prior.mkt;
        if(prior.mktAt!=null)merged.mktAt=prior.mktAt;else delete merged.mktAt
      }
      if(typeof prior.night==='boolean'){merged.night=prior.night;merged.nightAt=prior.nightAt??a.nightAt}
      if(!merged.mkt)merged.night=false;
      tx.set(ref,{agree:merged},{merge:true});return merged
    });
    if(auth.currentUser?.uid===uid)answers={uid,a:result}
  }
  // 활동 이력: stats/{계정}에 언제 어떤 항목을 했는지만 남긴다. 금액, 주소, 집 이름 같은 값은 넣지 않는다.
  // 같은 일을 10분 안에 또 하면 줄을 늘리지 않고 횟수만 더한다.
  const DAY=864e5,kst=t=>new Date(t+324e5),dayKey=t=>kst(t).toISOString().slice(0,10).replace(/-/g,''),dayStart=t=>Math.floor((t+324e5)/DAY)*DAY-324e5;
  // 처음 들어온 길: 홍보 주소에 ?from=이름 을 붙이면 그 이름으로 센다. 전체 주소는 남기지 않는다.
  try{
    const u=new URL(location.href),tag=(u.searchParams.get('from')||'').replace(/[^\w가-힣-]/g,'').slice(0,20);
    if(u.searchParams.has('from')){u.searchParams.delete('from');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}
    if(tag||!sessionStorage.getItem('come-from')){
      const h=document.referrer?new URL(document.referrer).hostname:'';
      const site=[[/kakao/i,'카카오'],[/naver/i,'네이버'],[/google/i,'구글'],[/instagram/i,'인스타그램'],[/facebook|fb\./i,'페이스북'],[/youtube|youtu\.be/i,'유튜브'],[/daum/i,'다음']].find(([x])=>x.test(h));
      const app=/KAKAOTALK/i.test(UA)?'카카오':/Instagram/i.test(UA)?'인스타그램':/NAVER\(/i.test(UA)?'네이버':'';
      sessionStorage.setItem('come-from',tag?'홍보: '+tag:incoming?'커플 초대':app||(site?site[1]:h&&h!==location.hostname?h.slice(0,40):matchMedia('(display-mode: standalone)').matches?'설치한 앱':'주소로 바로'))
    }
  }catch{}
  const device={os:/iPhone|iPad|iPod/.test(UA)?'아이폰·아이패드':/Android/i.test(UA)?'안드로이드':/Windows/i.test(UA)?'윈도우':/Mac/i.test(UA)?'맥':'그 밖',ver:(UA.match(/Android (\d+)/)||UA.match(/OS (\d+)[_\d]* like Mac/)||[])[1]||'',model:/iPad/.test(UA)?'아이패드':/iPhone/.test(UA)?'아이폰':''};
  try{navigator.userAgentData?.getHighEntropyValues(['model','platformVersion']).then(v=>{if(v.model)device.model=String(v.model).slice(0,30);if(device.os==='안드로이드'&&v.platformVersion)device.ver=v.platformVersion.split('.')[0]}).catch(()=>{})}catch{}
  let actStep=null;
  // 매매는 숫자, 전세와 월세는 앞에 종류를 붙여 적는다(jeon1). 종류를 바꿔 본 것은 단계가 넘어간 것이 아니다.
  window.hcStep=(i,kind='')=>{const v=kind?kind+i:i;if(!Number.isInteger(i)||v===actStep||!mayAct())return;const same=actStep!==null&&String(actStep).replace(/\d+$/,'')===kind;actStep=v;if(same)act('step')};
  let actQ=[],actSec=0,actOff=false,actTimer=0,actRun=Promise.resolve(),actSeen=0,actTouch=Date.now(),actOn=false,actNow=false,actLeft=false;
  const mayAct=()=>on&&!actOff&&!!ME&&auth.currentUser?.uid===ME.uid&&answers?.uid===ME.uid&&answers.a.ver===AGV;
  function act(k,f){
    if(!mayAct())return;
    actQ.push({t:Date.now(),k,...(f?.length?{f}:{})});if(actQ.length>40)actQ.shift();
    clearTimeout(actTimer);actTimer=setTimeout(flushAct,2500)
  }
  // 광고 수신에 동의한 회원만 이메일 전체를 남기고, 아니면 가린 것만 남긴다. 거두면 바로 다시 가린다.
  function mailFor(all){
    const u=auth.currentUser,m=String(u?.providerData?.find(x=>x.providerId==='google.com')?.email||u?.email||'');
    return !m.includes('@')?'':all?m.slice(0,120):m[0]+'***'+m.slice(m.lastIndexOf('@'))
  }
  function flushAct(){
    clearTimeout(actTimer);
    return actRun=actRun.then(async()=>{
      // 지금 접속 중 표시: 화면을 보면 켜고, 나가거나 끄면 끈다. 켜 둔 동안은 이용 5분마다 새로 적힌다.
      const now=!document.hidden&&!actLeft;
      if(!mayAct()||!actQ.length&&actSec<15&&now===actNow)return;
      actNow=now;
      const uid=ME.uid,list=actQ,sec=actSec,ref=fdb.doc('stats/'+uid);actQ=[];actSec=0;
      try{
        await timed(fdb.runTransaction(async tx=>{
          const s=await tx.get(ref),old=s.exists?s.data():{};
          if(!mayAct()||ME.uid!==uid)throw Error('session');
          const log=(Array.isArray(old.log)?old.log:[]).map(x=>({...x})),days={...old.days};
          const day=t=>{const d=dayKey(t);return days[d]={n:0,s:0,...days[d],h:{...days[d]?.h}}};
          for(const x of list){
            if(x.k==='visit'){const d=day(x.t),h=kst(x.t).getUTCHours();d.n++;d.h[h]=(d.h[h]||0)+1}
            const last=log.at(-1);
            if(last&&last.k===x.k&&x.t-last.t<600000){last.t=x.t;last.n=(last.n||1)+1;if(x.f)last.f=[...new Set([...(last.f||[]),...x.f])]}
            else log.push(x)
          }
          if(sec)day(Date.now()).s+=sec;
          for(const k of Object.keys(days).sort().slice(0,-100))delete days[k];
          const made=Date.parse(auth.currentUser.metadata?.creationTime||'')||answers.a.at||Date.now();
          tx.set(ref,{...old,name:acctMask(),mkt:answers.a.mkt===true,mail:mailFor(answers.a.mkt===true),since:made,pair:(CPL?.members?.length||0)>1,at:FV().serverTimestamp(),now,log:log.slice(-80),days,
            os:device.os,ver:device.ver,model:device.model,...(actStep===null?{}:{step:actStep}),
            ...(!old.from&&list.some(x=>x.k==='join')?{from:sessionStorage.getItem('come-from')||'모름'}:{})})
        }),15000)
      }catch{if(ME?.uid===uid){actQ=[...list,...actQ].slice(-40);actSec+=sec}}
    }).catch(()=>{})
  }
  window.hcAct=act;
  // 광고 수신 동의를 켜고 끈다. '그만 받기'는 다른 화면을 거치지 않고 바로 거둔다. 낮 수신을 거두면 야간도 함께 거둔다.
  window.hcMkt=async(kind,on)=>{
    const u=ME.uid,at=Date.now(),v=kind==='night'?{night:on,nightAt:at}:{mkt:on,mktAt:at,...(on?{}:{night:false,nightAt:at})};
    const b=fdb.batch();b.update(fdb.doc('users/'+u),Object.fromEntries(Object.entries(v).map(([k,x])=>['agree.'+k,x])));await timed(b.commit());
    if(answers?.uid===u)Object.assign(answers.a,v);act('mkt',[(kind==='night'?'야간 ':'')+(on?'동의':'거부')]);window.updateMySummary?.()
  };
  const FIELD={inc:'소득',net:'소득',work:'직장',wll:'직장',wt:'출퇴근',lim:'출퇴근',noJob:'직장',join:'직장',career:'직장',home:'사는 곳',live:'사는 곳',birth:'생년월일',acct:'청약통장',acctPaid:'청약통장',money:'돈 정보',survey:'집 찾기 설문',cond:'집 찾는 조건',own:'우리 집',spend:'지출',who:'이름',share:'공개 범위',pend:'상대 정보 요청'};
  // 빈 칸이 빈 칸으로 저장된 것과 처음 저장할 때 앱이 채운 값은 회원이 바꾼 것이 아니므로 남기지 않는다.
  const filled=v=>{
    if(v==null||v===''||v===0||v===false)return;
    if(typeof v!=='object')return v;
    const L=Object.entries(v).map(([k,x])=>[k,filled(x)]).filter(([,x])=>x!==undefined);
    return L.length?Array.isArray(v)?L.map(([,x])=>x):Object.fromEntries(L):undefined
  };
  const AUTO=['who','wt','lim','share','cond'];
  const changed=(a={},b={})=>[...new Set([...Object.keys(a),...Object.keys(b)].filter(k=>{
    if(['at','by','_rev','wlu'].includes(k))return false;
    const x=filled(a[k]),y=filled(b[k]);
    return stable(x??null)!==stable(y??null)&&!(x===undefined&&AUTO.includes(k))
  }).map(k=>FIELD[k]||'그 밖의 정보'))];
  // 이용 통계: 메뉴, 지역, 단지의 횟수만 센다. 계정 번호를 넣지 않고, 시각은 날짜까지만 남긴다.
  const useRead=()=>{try{const b=JSON.parse(localStorage.getItem('hc-use')||'null');return b&&b.id&&b.d?b:null}catch{return null}};
  let useSending=false;
  window.hcUse=(kind,key,extra)=>{
    if(!mayAct()||!key)return;
    try{
      let b=useRead();
      if(b&&b.d!==dayKey(Date.now())){sendUse(true);if(useRead())return;b=null}
      if(!b){b={id:rnd()+rnd(),d:dayKey(Date.now()),t:Date.now(),m:{},r:{},a:{},e:{}};
        // 쓰고 있는 앱 판: 기기 한 대가 하루에 한 번, 누구인지 없이 센다.
        try{b.m['v:'+installed.split('.').slice(0,2).join('.')]=1}catch{}}
      if(kind==='a'||kind==='h'){
        const x=b.a[key]||[0,0,String(extra?.n||'').slice(0,40),String(extra?.rg||'').slice(0,40)];
        if(!b.a[key]&&Object.keys(b.a).length>=60)return;
        x[kind==='a'?0:1]++;b.a[key]=x
      }else{b[kind]=b[kind]||{};if(!b[kind][key]&&Object.keys(b[kind]).length>=60)return;b[kind][key]=(b[kind][key]||0)+1}
      localStorage.setItem('hc-use',JSON.stringify(b))
    }catch{}
  };
  // 두 화면 비교: 같은 회원은 어느 기기에서나 같은 쪽을 본다.
  window.hcHalf=id=>{let n=0;for(const c of (ME?.uid||'')+id)n=(n*31+c.charCodeAt(0))>>>0;return (n^n>>>15)&1?'b':'a'};
  function sendUse(force){
    const b=useRead();
    if(!b||useSending||!mayAct()||!force&&Date.now()-b.t<600000)return;
    useSending=true;
    const done=()=>{try{if(useRead()?.id===b.id)localStorage.removeItem('hc-use')}catch{}};
    const y=b.d,at=Date.parse(y.slice(0,4)+'-'+y.slice(4,6)+'-'+y.slice(6)+'T00:00:00+09:00');
    // 보낸 뒤 답을 못 받아 다시 보내면 같은 번호라 서버가 거절한다. 이때도 이미 들어간 것이라 지운다.
    fdb.doc('reports/use_'+b.id).set({ev:'use',at,m:b.m,r:b.r,a:b.a,e:b.e||{}}).then(done,e=>{if(e?.code==='permission-denied')done()}).finally(()=>{useSending=false});
    done()
  }
  function startActs(){
    if(actOn)return;actOn=true;
    const touch=()=>{actTouch=Date.now()};
    for(const e of ['pointerdown','keydown','scroll'])addEventListener(e,touch,{capture:true,passive:true});
    actSeen=Date.now();act('visit');sendUse(true);
    setInterval(()=>{
      if(document.hidden||Date.now()-actTouch>120000)return;
      actSec+=15;actSeen=Date.now();if(actSec>=300)flushAct()
    },15000);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){flushAct();sendUse(false);return}
      touch();if(Date.now()-actSeen>1800000)act('visit');actSeen=Date.now();
      clearTimeout(actTimer);actTimer=setTimeout(flushAct,actQ.length?2500:10000)
    })
  }
  function showAgree(u){return new Promise(res=>ready(()=>{
    const prior=answers?.uid===u.uid?answers.a:{},existing=typeof prior.mkt==='boolean',same=prior.ver===AGV,later=AGOLD.includes(prior.ver)&&prior.tos===true&&prior.pri===true&&prior.age===true&&Date.now()<AGFROM;
    const fields=AG.filter(([k])=>k==='mkt'?!existing:k==='night'?typeof prior.night!=='boolean'&&prior.mkt!==false:k==='age'?prior.age!==true:!same||prior[k]!==true);
    gate(head(prior.ver?'변경된 약관 확인':'약관 동의')+`<p class="policyIntro">${prior.ver?'<b>바뀐 점</b> 상대에게 데이트 코스를 물어보는 기능이 생겨 개인정보 안내에 더했어요. 보낸 코스와 답은 연결한 상대에게만 보여요.'+(prior.ver===AGOLD[0]?'':'<br>걷는 시간과 대중교통 시간을 찾을 때 거치는 서버를 개인정보 안내에 적었어요.')+(AGOLD.slice(0,2).includes(prior.ver)?'':'<br>나만의 맛집 등록이 생겨 개인정보 안내에 더했어요. 등록한 가게는 관리자가 승인하면 이름, 위치, 음식 종류, 한마디만 보여요.')+(AGOLD.slice(0,3).includes(prior.ver)?'':'<br>추천 맛집이 생겨 약관과 개인정보 안내에 더했어요. 내가 추천하거나 연 가게만 가게 이름, 동네, 음식 종류, 별명, 한마디로 보여요. 새 약관은 2027년 1월 31일부터 적용돼요.')+(AGOLD.slice(0,4).includes(prior.ver)?'':'<br>이용약관을 한 벌로 고쳤고, 개인정보 안내에 운영자와 문의 메일, 국외 이전을 거부하는 방법을 더했어요.')+(AGOLD.includes(prior.ver)?'':'<br>접속과 이용 기록을 모아 앱 운영에 써요. 소득, 자산, 위치와 찜 목록은 운영자가 볼 수 없어요.'):'필수 항목에 동의하면 시작할 수 있어요.'}${existing?'<br>마케팅 수신 '+(prior.mkt?'동의':'거부')+'는 그대로 유지돼요.':''}</p><div class="agr"><label class="all"><input type="checkbox" id="agall">필수 항목 모두 동의</label>${fields.map(([k,t,req,body])=>`<label><input type="checkbox" data-ag="${k}"${req?' data-req="1"':''}><span>${t} ${req?'<em>(필수)</em>':'<i>(선택)</i>'}</span></label>${body?`<details><summary>내용 보기</summary><div>${body}</div></details>`:''}`).join('')}</div><button id="aggo" class="pri" style="opacity:.4">동의하고 시작하기</button>${later?'<button id="aglater" class="sub">나중에 하기</button>':''}<button id="agout" class="sub">동의하지 않고 나가기</button><p id="agmsg" style="color:#CF3419;min-height:20px"></p>`);
    const bs=[...document.querySelectorAll('#gate [data-ag]')],go=$i('aggo'),all=$i('agall'),okAll=()=>bs.filter(b=>b.dataset.req).every(b=>b.checked),up=()=>{go.style.opacity=okAll()?1:.4;all.checked=okAll();if(okAll())$i('agmsg').textContent=''};
    all.onchange=()=>{bs.filter(b=>b.dataset.req).forEach(b=>b.checked=all.checked);up()};bs.forEach(b=>b.onchange=up);// 새 약관은 시행일부터 적용하므로, 예전 약관에 동의한 사람은 그날 전까지 미룰 수 있다.
    if(later)$i('aglater').onclick=()=>{if(go.disabled||ME?.uid!==u.uid)return;res()};$i('agout').onclick=()=>auth.signOut();
    let uncertain=false;go.onclick=async()=>{if(go.disabled||!go.isConnected)return;if(!okAll()){$i('agmsg').textContent='필수 항목을 확인해 주세요.';return}go.disabled=true;for(const b of [all,...bs])b.disabled=true;go.textContent='저장하는 중…';const at=Date.now(),v=k=>bs.find(b=>b.dataset.ag===k)?.checked??prior[k]===true;try{
      if(uncertain){
        const old=(await timed(fdb.doc('users/'+u.uid).get({source:'server'}))).data()?.agree;
        if(old?.ver===AGV&&old.age&&old.pri&&old.tos&&typeof old.mkt==='boolean'){answers={uid:u.uid,a:old};if(go.isConnected)res();return}
      }
      if(!go.isConnected||ME?.uid!==u.uid)return;
      await timed(saveAgreement(u.uid,{ver:AGV,at,tos:v('tos'),pri:v('pri'),age:v('age'),mkt:v('mkt'),mktAt:at,night:v('mkt')&&v('night'),nightAt:at}));act(prior.ver?'agree':'join');if(go.isConnected&&ME?.uid===u.uid)res()}catch(e){
      if(!go.isConnected||ME?.uid!==u.uid)return;
      uncertain=e?.code==='timeout';for(const b of [all,...bs])b.disabled=false;go.disabled=false;go.textContent='동의하고 시작하기';$i('agmsg').textContent='저장 완료를 확인하지 못했어요. 연결을 확인한 뒤 다시 눌러 주세요. ('+((e&&e.code)||'알 수 없음')+')'}}}))}

  // 묶음 코드는 파일로 나누어 두었다. 먼저 받아 둔 것을 차례대로 실행한다. 파일로 부르면 브라우저가 전에 풀어 둔 것을 다시 쓴다.
  let privP=null;
  const privRun=()=>privP||=Promise.all([...document.querySelectorAll('script[type="application/x-hc-private"]')].map(node=>new Promise(ok=>{
    const live=document.createElement('script');live.async=false;
    if(node.dataset.src){live.onload=()=>ok(true);live.onerror=()=>ok(false);live.src=node.dataset.src}else{live.textContent=node.textContent;ok(true)}
    node.replaceWith(live)
  })));
  const mediaName=(uid,space)=>n=>n+'/'+encodeURIComponent(uid)+'/'+encodeURIComponent(space);
  // 로그인이 확인된 사람이 이 휴대전화에서 쓰던 그 사람이면, 방과 이용 상태를 서버에 묻는 동안 화면 코드를 먼저 돌려 둔다. 확인이 끝나기 전에는 여는 그림이 덮고 있고 자료도 받지 않는다.
  const privSoon=u=>{try{const space=localStorage.getItem('hc-space');if(GUEST||incoming||badLink||!space||localStorage.getItem('hc-account')!==u.uid||location.search||location.hash)return;window.hcMediaName=mediaName(u.uid,space);privRun()}catch{}};
  function waitUser(){
    if(userP)return userP;
    userP=new Promise(res=>{
      let generation=0,entered=false;
      const fail=()=>ready(()=>{
        gate(head('접속 확인이 필요해요')+'<p>로그인이나 기존 연결 정보를 확인하지 못했어요. 새로 가입하지 않아도 됩니다.</p><button id="again" class="pri">연결 다시 확인</button><button id="switchUser">다른 계정으로 로그인</button>');
        $i('again').onclick=()=>window.hcReload();
        $i('switchUser').onclick=()=>auth.signOut().then(()=>window.hcReload()).catch(fail)
      });
      ready(showPreparing);
      const timeout=setTimeout(fail,15000);
      // During a cold start the provider may request a fresh sign-in. Hold
      // only the two existing price maps, in this page, until identity is proven.
      // Explicit sign-out and space changes still use retireSession/purgeDevice.
      let heldPrices=null;
      function discardPrices(){
        if(!heldPrices)return;
        clearTimeout(heldPrices.timer);heldPrices=null;
        removeEventListener('storage',invalidatePrices);
        removeEventListener('pagehide',discardPrices)
      }
      function invalidatePrices(e){
        if(e.key===null||e.key.startsWith('hc-'))discardPrices()
      }
      function holdPrices(){
        try{
          const uid=localStorage.getItem('hc-account'),space=localStorage.getItem('hc-space');
          if(!uid||!space)return;
          const maps=[];
          for(const k of ['hc-aap','hc-akb']){
            const raw=localStorage.getItem(k);
            if(!raw)continue;
            const data=JSON.parse(raw);
            if(!data||typeof data!=='object'||Array.isArray(data))return;
            maps.push([k,raw])
          }
          if(!maps.length)return;
          heldPrices={uid,space,maps,until:Date.now()+300000,timer:setTimeout(discardPrices,300000)};
          addEventListener('storage',invalidatePrices);
          addEventListener('pagehide',discardPrices)
        }catch{discardPrices()}
      }
      function resumePrices(uid,space,owns){
        const copy=heldPrices;discardPrices();
        if(!copy||copy.uid!==uid||copy.space!==space||Date.now()>=copy.until||!owns())return;
        if(!CPL?.members?.includes(uid)||copy.maps.some(([key])=>localStorage.getItem(key)!==null))return;
        for(const [key,raw] of copy.maps){
          if(!owns()||localStorage.getItem(key)!==null)return;
          localStorage.setItem(key,raw)
        }
      }
      let firstAuth=true;
      resumeAuth=async u=>{
        if(ended)return;
        if(GUEST&&entered){if(!u||u.uid===GU.uid)return;keepGuestDevice();retireSession(true);return}
        clearTimeout(timeout);
        if(u&&ME?.uid===u.uid)return; if(!u&&!entered){ME=null;CID=null;CPL=null} const seq=++generation;
        if(entered){if(!u||ME?.uid!==u.uid)retireSession(true);return}
        try{
          const cold=firstAuth;
          if(heldPrices&&u&&heldPrices.uid!==u.uid)discardPrices();
          if(firstAuth){
            firstAuth=false;
            if(await backSoc(u)||seq!==generation)return;
          }
          if(!u){if(guestFirst()&&await startGuest())return;if(seq!==generation)return;if(cold)holdPrices();purgeDevice();showLogin();return}
          ME=u;
          showPreparing();
          const ahead=roomAhead(u),stop=stopOf(u);privSoon(u);const must=await needAgree(u);if(seq!==generation)return;
          // 방금 받은 계정 문서는 다시 받지 않는다. 동의를 새로 적었으면 바뀌었으니 다시 받는다.
          const seen=!must&&userSeen?.uid===u.uid?userSeen.s:null;userSeen=null;
          if(must)await showAgree(u);
          if(seq!==generation)return;
          const linked=await loadCouple(u,seen,ahead);if(seq!==generation)return;
          const held=await stop;if(seq!==generation)return;
          if(held){showStop(held);return}
          const finish=v=>{if(seq!==generation)return;if(entered||!CID||ME?.uid!==u.uid||auth.currentUser?.uid!==u.uid)return;
            const space=CID,uid=u.uid;
            const owns=()=>localStorage.getItem('hc-account')===uid&&localStorage.getItem('hc-space')===space;
            let same=true;
            try{
              same=owns();
              if(heldPrices&&(localStorage.getItem('hc-account')||localStorage.getItem('hc-space')))discardPrices();
              if(!owns()){
                if(localStorage.getItem('hc-account')===uid&&!localStorage.getItem('hc-space')){
                  // Preserve unassigned legacy drafts outside the live app until logout.
                  for(const k of Object.keys(localStorage).filter(k=>k.startsWith('hc-')&&!k.startsWith('hc-retired:')&&k!=='hc-account')){
                    localStorage.setItem('hc-retired:'+k,localStorage.getItem(k));localStorage.removeItem(k)
                  }
                }else{
                  // 방금 가입했다는 표시는 이 계정 것이면 남긴다. 지우면 첫 입력 화면을 건너뛴다.
                  const first=localStorage.getItem('hc-first')===uid;
                  purgeDevice();
                  if(first){localStorage.setItem('hc-first',uid);localStorage.setItem('hc-tab','"apt"');localStorage.setItem('hc-avw','"list"')}
                }
                localStorage.setItem('hc-account',uid);localStorage.setItem('hc-space',space)
              }
              if(!owns())throw Error('storage');
            }catch{fail();return}
            if(heldPrices){
              try{resumePrices(uid,space,owns)}
              catch{discardPrices();ready(()=>window.X_tell('이 기기의 이전 매수가와 KB시세를 불러오지 못했어요. 계산 전에 직접 입력값을 확인해 주세요.'))}
            }
            // 먼저 돌린 화면이 다른 계정이나 다른 방의 것이면 쓰지 않고 새로 연다.
            if(privP&&!same){window.hcReload();return}
            ownsSession=owns;
            addEventListener('storage',e=>{
              if(ended||e.storageArea!==localStorage)return;
              if(e.key==='hc-erase-event'&&e.newValue==='1'&&owns())retireSession(false);
              else if([null,'hc-account','hc-space'].includes(e.key)&&!owns())retireSession(false)
            });
            window.hcMediaName=mediaName(uid,space);
            window.hcOwnsDevice=()=>!busy&&!ended&&owns()&&auth.currentUser?.uid===uid&&ME?.uid===uid&&CID===space;
            function closeSpace(){if(!busy)retireSession(true)}
            function guard(ref,valid){
              fdb.doc(ref).onSnapshot(snap=>{
                if(snap.metadata?.hasPendingWrites||snap.metadata?.fromCache)return;
                if(!snap.exists||!valid(snap.data()))closeSpace()
              },e=>{if(['permission-denied','unauthenticated'].includes(e?.code))closeSpace()})
            }
            guard('users/'+uid,a=>a.cid===space);
            const visitMembers=Array.isArray(CPL?.members)?CPL.members.slice():[];
            const goodGroup=visitMembers.includes(uid)&&visitMembers.length<=2&&
             new Set(visitMembers).size===visitMembers.length&&visitMembers.every(x=>typeof x==='string'&&x.trim());
            let visitChanged=!goodGroup;
            window.hcVisitScope=()=>({uid,changed:visitChanged,partner:visitChanged?null:window.hcSafe(visitMembers.find(x=>x!==uid))});
            window.hcVisitMatches=members=>{
              const ok=!visitChanged&&Array.isArray(members)&&members.length===visitMembers.length&&
               visitMembers.every(x=>members.includes(x));
              if(!ok&&!visitChanged){
                visitChanged=true;
                window.dispatchEvent(new Event('hc-visit-scope'))
              }
              return ok
            };

            const goalMembers=Array.isArray(CPL?.members)?CPL.members.slice():[];
            const goalPeer=goalMembers.length===2&&goalMembers.includes(uid)&&goalMembers.find(id=>typeof id==='string'&&id&&id!==uid);
            let goalChanged=false;
            window.hcGoalScope=()=>({uid,peer:window.hcSafe(goalPeer),changed:goalChanged});
            function checkGoalMembers(members){
              const stable=goalMembers.length===1&&members.length===1&&members[0]===uid||samePair(goalMembers,members);
              if(!goalChanged&&!stable){
                goalChanged=true;
                window.dispatchEvent(new Event('hc-goals-update'))
              }
            }
            const heartMembers=Array.isArray(CPL?.members)?CPL.members.slice():[];
            let heartsChanged=false;
            window.hcHeartPeer=()=>window.hcSafe(heartMembers.length===2&&heartMembers.includes(uid)&&heartMembers.find(id=>id!==uid&&typeof id==='string'&&id));
            window.hcHeartsChanged=()=>heartsChanged;
            function checkHearts(members){
              const stable=members.length===1&&heartMembers.length===1&&heartMembers[0]===uid||samePair(heartMembers,members);
              if(!stable&&!heartsChanged){
                heartsChanged=true;
                window.dispatchEvent(new Event('hc-heart-scope'))
              }
            }
            // Restrict calendar display to the latest server-confirmed pair.
            const peerFor=members=>{
              if(!Array.isArray(members)||members.length!==2||!members.includes(uid))return null;
              return members.find(id=>typeof id==='string'&&id&&id!==uid)||null
            };
            let calendarPeer=peerFor(CPL?.members);
            window.hcLinked=()=>window.hcOwnsDevice()&&!!calendarPeer;
            window.hcPairKey=()=>CID||'';
            window.hcCalendarMember=id=>window.hcOwnsDevice()&&(id===uid||!!calendarPeer&&id===calendarPeer);
            window.hcCalendarMatches=members=>Array.isArray(members)&&members.includes(uid)&&
              (members.length===1&&!calendarPeer||!!calendarPeer&&peerFor(members)===calendarPeer);
            let peerNames=CPL?.names||{};
            guard('couples/'+space,c=>{
              if(!Array.isArray(c.members)||!c.members.includes(uid))return false;
              peerNames=c.names||{};
              if(!noteAudienceMatches(c.members))freezeNotes();
              window.hcVisitMatches(c.members);
              checkGoalMembers(c.members);
              checkHearts(c.members);
              const next=peerFor(c.members);
              if(calendarPeer!==next){
                calendarPeer=next;
                window.dispatchEvent(new Event('hc-calendar-scope'))
              }
              return true
            });
            startPresence({space,uid,peerOf:()=>calendarPeer,nameOf:id=>peerNames[id],alive:()=>window.hcOwnsDevice()});
            entered=true;gate('');res(v);ready(()=>{const b=$i('mnlogin');if(b)b.hidden=!GUEST});
            if(!GUEST&&OLDS&&Object.values(OLDS).some(v=>!v?.done))addEventListener('couple-ready',()=>setTimeout(()=>{
              HcCarry.run(fdb,{uid,to:space,alive:()=>!!window.hcOwnsDevice?.()&&CID===space}).then(n=>{for(const v of Object.values(OLDS||{}))v.done=true;if(n)window.X_toast?.('쌓아 둔 기록 '+n+'개를 가져왔어요')},()=>{if(window.hcOwnsDevice?.())window.X_toast?.('기록을 다 옮기지 못했어요. 앱을 다시 열면 이어서 옮겨요. 원본은 그대로예요.')})
            },800),{once:true});
            if(!GUEST){try{localStorage.setItem('izip-member','1')}catch{}addEventListener('couple-ready',()=>setTimeout(()=>moveGuest(uid,space).catch(()=>{}),1200),{once:true})}
            privRun().then(done=>{
              // 하나라도 못 받았으면 빈 화면으로 두지 않고 한 번만 다시 연다(boot-watch와 같은 표시를 쓴다).
              if(done.includes(false)&&!location.search&&!location.hash)try{const K='hc-boot-again';if(Date.now()-(+sessionStorage.getItem(K)||0)>300000){sessionStorage.setItem(K,String(Date.now()));location.reload();return}}catch{}
              document.documentElement.removeAttribute('data-hc-pending');
              ready(addMenu);ready(startPairRestore);startActs();
              if(socialNote){const message=socialNote;socialNote='';ready(()=>window.X_tell(message))}
              window.dispatchEvent(new Event('couple-ready'))
            })};
          if(linked&&!GUEST&&(incoming||badLink))existingSpace(u,finish);
          else if(linked)finish(u);else showLink(u,finish)
        }catch(e){if(seq===generation){ME=null;fail()}}
      };
      auth.onAuthStateChanged(resumeAuth,()=>{clearTimeout(timeout);fail()});
      const reconcile=()=>{
        if(ended||document.hidden)return;
        if(entered&&ownsSession&&!ownsSession()){retireSession(false);return}
        if((entered||auth.currentUser)&&auth.currentUser?.uid!==ME?.uid)resumeAuth(auth.currentUser)
      };
      addEventListener('pageshow',reconcile);document.addEventListener('visibilitychange',reconcile)
    });return userP
  }

  // 3) 끊기: 나 또는 상대 누구든 스스로 끊을 수 있음
  // Do not discard unassigned device data on a first upgrade.
  const protectLegacy=()=>{try{
    if(localStorage.getItem('hc-account')||localStorage.getItem('hc-space'))return;
    const keys=Object.keys(localStorage).filter(k=>k.startsWith('hc-'));
    for(const key of keys){
      const name='legacy-v100:'+key;
      if(localStorage.getItem(name)===null)localStorage.setItem(name,localStorage.getItem(key));
      if(localStorage.getItem(name)===localStorage.getItem(key))localStorage.removeItem(key)
    }
  }catch{}};
  protectLegacy();
  const purgeDevice=()=>{try{if(ownsSession&&!ownsSession())return;Object.keys(localStorage).filter(k=>k.startsWith('hc-')).forEach(k=>localStorage.removeItem(k))}catch{}};
  let busy=false;
  async function detach(wipe,quitAccount,reason){
    const u=ME.uid,b='couples/'+CID,group=fdb.doc(b),user=fdb.doc('users/'+u);
    const docs=[];
    // 연결이 바뀌면 받은 동의도 끝나므로 공개 글부터 내린다.
    if(window.hcOpenOn?.())await window.hcOpen.server.close(CID?(await fdb.collection(b+'/comments').get({source:'server'})).docs.map(d=>({id:d.id,...d.data()})):[],quitAccount);
    // 연 맛집과 추천도 함께 내린다. 꺼져 있으면(규칙 게시 전) 부르지 않는다.
    const held=window.hcPickOn?.()&&window.hcPicks?(await window.hcPicks.close(),quitAccount?await window.hcPicks.holds():[]):[];
    if(quitAccount){
      await HcCarry.purge(fdb,u,FV(),CID);
      const lists=await Promise.all([
        fdb.collection('private/'+u+'/d').get({source:'server'}),

        CID&&fdb.collection(b+'/comments').where('uid','==',u).get({source:'server'}),
      ]);
      // 보낸 문의와 붙인 파일도 나눠서 먼저 지운다.
      const asks=(await fdb.collection('reports').where('uid','==',u).get({source:'server'})).docs;
      for(let i=0;i<asks.length;i+=5){const w=fdb.batch();for(const d of asks.slice(i,i+5))w.delete(d.ref);await w.commit()}
      // 상대 기록에 남긴 내 하트도 거둔다.
      const liked=CID?(await fdb.collection(b+'/comments').get({source:'server'})).docs.filter(d=>d.data().uid!==u&&d.data().like?.[u]!==undefined):[];
      for(let i=0;i<liked.length;i+=200){const w=fdb.batch();for(const d of liked.slice(i,i+200))w.update(d.ref,{['like.'+u]:FV().delete()});await w.commit()}
      // 내가 쓴 댓글과, 내 기록에 달린 댓글도 지운다.
      if(CID){const own=new Set((lists[1]?.docs||[]).map(d=>d.id));await dropReplies((await fdb.collection(b+'/replies').get({source:'server'})).docs.filter(d=>d.data().uid===u||own.has(d.data().to)).map(d=>d.ref))}
      for(const snapshot of lists.filter(Boolean))for(const d of snapshot.docs)docs.push(d.ref);
      // 기록에 올린 내 사진. 많을 수 있어 나눠서 먼저 지운다.
      const shots=(lists[1]?.docs||[]).flatMap(d=>Array.isArray(d.data().pics)?d.data().pics:[]).filter(x=>/^[a-z0-9]{6,40}$/.test(x));
      for(let i=0;i<shots.length;i+=200){const w=fdb.batch();for(const x of shots.slice(i,i+200))w.delete(fdb.doc(b+'/pics/'+x));await w.commit()}
      // 한 번에 지울 수 있는 수를 넘으면 먼저 나눠 지운다. 기록이 많아도 탈퇴할 수 있어야 한다.
      while(docs.length>400){const w=fdb.batch();for(const d of docs.splice(0,200))w.delete(d);await w.commit()}
    }
    if(quitAccount){await HcKeep.purge(fdb,u);await window.hcKeep()?.forget().catch(()=>{})}
    // 끊는 사람은 자기 기록을 새 공간에 먼저 담는다. 덜 담기면 끊지 않는다.
    const own=!quitAccount&&!wipe&&CPL?.members?.length===2?(await HcKeep.carryOut(fdb,{uid:u,name:CPL.names?.[u]||'',from:CID,alive:()=>!!ownsSession?.()})).to:'';
    await fdb.runTransaction(async tx=>{
      const erase=()=>{
        for(const r of held)tx.delete(r);
        for(const d of docs)tx.delete(d);
        tx.delete(fdb.doc('stats/'+u));tx.delete(user);
        if(CID)for(const k of ['routine','picks','datefrom','meal'])tx.delete(fdb.doc(b+'/'+k+'/'+u));
        tx.set(fdb.collection('reports').doc(),{ev:'quit',at:dayStart(Date.now()),...(reasons[reason]?{why:reason}:{})});

      };
      if(!CID&&quitAccount){
        const record=await tx.get(user);
        if(auth.currentUser?.uid!==u||record.data()?.cid)throw Error('account');
        erase();return
      }
      const c=(await tx.get(group)).data();
      if(!c||!c.members.includes(u)||auth.currentUser?.uid!==u)throw Error('account');
      if(wipe&&c.members.length>1)throw Error('shared');
      if(c.members.length===1){
        const used=[];for(const x of new Set([c.code,(await tx.get(user)).data()?.inv]))if(codeOK(x)){const s=await tx.get(fdb.doc('codes/'+x));if(s.exists&&s.data().cid===CID)used.push(s.ref)}
        for(const x of used)tx.delete(x)
      }
      if(wipe||(quitAccount&&c.members.length===1))for(const k of ['couple','ins','commute','dates','flags'])tx.delete(fdb.doc(b+'/profile/'+k));
      tx.delete(fdb.doc(b+'/changes/current'));tx.delete(fdb.doc(b+'/marks/'+u));tx.delete(fdb.doc(b+'/presence/'+u));
      if(!quitAccount)tx.delete(fdb.doc(b+'/meal/'+u));
      // 취향 게임에서 고른 답도 함께 거둔다. 내 답의 원본은 나만 보는 자리에 남는다.
      // 물어본 코스와 내가 한 답도 거둔다.
      if(CID)for(const k of ['ask','askre'])tx.delete(fdb.doc(b+'/'+k+'/'+u));
      if(CID){tx.delete(fdb.doc(b+'/tasteon/'+u));for(const s of window.Taste?.SETS||[])tx.delete(fdb.doc(b+'/taste/'+s.k+'/a/'+u))}
      tx.delete(fdb.doc('band/'+CID));
      if(quitAccount)erase();
      else tx.set(user,{cid:own||FV().delete(),inv:FV().delete()},{merge:true});
      tx.update(group,{members:FV().arrayRemove(u),['names.'+u]:FV().delete(),code:FV().delete()})
    });
    if(ownsSession?.())purgeDevice();
    if(quitAccount){unsentForget(u);await window.DraftKeep?.wipe(u)}
  }
  async function leave(wipe){
    if(busy||!await window.X_ask(wipe?'이 공간의 프로필·기념일·보험·통근 자료와 내 관심 기록·내 일정을 삭제하고 나갈까요?':CPL?.members?.length===2?'연결을 끊을까요?\n내가 남긴 기록과 사진은 내가 가지고 나와요. 상대에게도 그대로 남아요.\n내 관심 기록과 내 일정은 지워져요.':'이 공간에서 나갈까요?\n쌓은 기록과 사진은 다시 볼 수 없어요. 먼저 파일로 받아 두세요.',CPL?.members?.length===2&&!wipe?'연결 끊기':'나가기'))return;
    busy=true;
    try{await detach(wipe,false);act('leave');await flushAct();window.hcReload()}catch(e){busy=false;window.X_tell(e.message==='shared'?'두 사람이 연결된 동안에는 공동 자료를 일괄 삭제할 수 없어요.':'변경을 확인하지 못했어요. 연결 상태를 다시 확인하세요.')}
  }
  async function verifyOwner(){
    const u=auth.currentUser;
    if(!u||u.uid!==ME.uid)throw Error('account');
    const provider=new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({prompt:'select_account'});
    const c=await u.reauthenticateWithPopup(provider);
    if(c.user.uid!==ME.uid||auth.currentUser?.uid!==ME.uid)throw Error('account');
    return u
  }
  const reasons={login:'로그인·설치 문제',accuracy:'정보가 정확하지 않음',ux:'사용하기 불편함',privacy:'개인정보가 걱정됨',done:'집을 찾았거나 더 필요하지 않음',other:'기타'};
  const icons={
    person:'M7.8 7a4.2 4.2 0 1 0 8.4 0 4.2 4.2 0 1 0-8.4 0 M4 21v-1a8 6 0 0 1 16 0v1Z',
    heart:'M12 21 3.8 12.8C-2 6 6-1 12 6 18-1 26 6 20.2 12.8Z',
    date:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 15h3m3 0h2',
    route:'M19 10q0 4-7 11-7-7-7-11a7 7 0 1 1 14 0M9.5 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
    calc:'M5 2.5h14v19H5zM8.5 7h7M9 12h.3m5 0h.3M9 17h.3m5 0h.3',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    home:'M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7',
    case:'M3 7h18v13H3zM8 7V4h8v3M3 12h18M12 11v3',
    gear:'M10 2h4l.8 2.8 1.8.8 2.6-1.1 2.1 3.6-2 2.1v3.6l2 2.1-2.1 3.6-2.6-1.1-1.8.8L14 22h-4l-.8-2.8-1.8-.8-2.6 1.1-2.1-3.6 2-2.1v-3.6l-2-2.1 2.1-3.6 2.6 1.1 1.8-.8ZM8.6 12a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0',
    back:'M15 4 7 12l8 8',out:'M11 4H4v16h7M10 12h11m-5-5 5 5-5 5',
    bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
    help:'M3 4h18v13H10l-6 4V4M8 10h.1m4 0h.1m4 0h.1',
    flag:'M5 21V4M5 5h13l-3 4 3 4H5',
    mid:'M3 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 12h2m4 0h2M12 9.500v5',
    gift:'M4 10h16v11H4zM3 6h18v4H3zM12 6v15M12 6C9 6 7 5 7 3.500 9 2 11 3 12 6c1-3 3-4 5-2.500C17 5 15 6 12 6',
    walk:'M6 20a2 2 0 1 0 .1 0M18 4a2 2 0 1 0 .1 0M8 21h8a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h7',
    check:'M5 4h14v17H5zM9 2.500h6v3H9zM8.500 13l2.500 2.500 4.500-5',
    won:'M12 3a9 9 0 1 0 .1 0M7.500 9l2 6 2.500-6 2.500 6 2-6M7 12h10',
    tax:'M5 3h14v18l-2.500-2-2.250 2L12 19l-2.250 2-2.250-2L5 21zM9 14l6-6M9.500 8.500h.1M14.500 13.500h.1',
    rank:'M4 21v-6h4v6zM10 21V9h4v12zM16 21V4h4v17z',
    key:'M8 11a4 4 0 1 0 .1 0M11 12l9-9M16 7l3 3',
    clock:'M12 3a9 9 0 1 0 .1 0M12 7v5l3 2',
    link:'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
    book:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
    box:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M8 5l9 4',
    shield:'M12 3 4 6v6c0 5 3.4 8.2 8 9 4.6-.8 8-4 8-9V6ZM9 12l2 2 4-4'
  };
  const ico=window.homeIcon=k=>'<svg class="hmIcon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
  const acctMask=window.acctMask=()=>{
    if(GUEST)return '로그인 전';
    const name=Array.from(String(auth.currentUser?.displayName||'').trim());
    if(cfg.apiKey==='demo-local')return '체험 계정';return name.length?name[0]+'*'+(name.length===3?name[2]:''):'내 계정'
  };
  // 로그아웃은 마이와 계정 설정 두 곳에서 같은 일을 한다.
  async function signOutAsk(btn){
    if(btn)btn.disabled=true;
    if(!await window.X_ask('이 기기에서 로그아웃할까요?\n이 기기에만 저장한 임시 자료는 지워질 수 있어요.','로그아웃')){if(btn)btn.disabled=false;return}
    actLeft=true;act('out');
    try{await Promise.race([Promise.all([window.hcAway?.(),flushAct()]),new Promise(done=>setTimeout(done,1500))]);await window.hcKeep()?.forget().catch(()=>{});await timed(auth.signOut());if(!auth.currentUser&&ownsSession)retireSession(true)}
    catch{if(btn)btn.disabled=false;window.X_tell('로그아웃을 확인하지 못했어요. 연결을 확인하고 다시 시도하세요.')}
  }
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-signout]');if(b&&!b.disabled&&!ended&&ME&&!GUEST)signOutAsk(b)});
  function settings(back=()=>gate('')){
    if(ended)return;
    const u=ME.uid,acc=auth.currentUser;
    if(!acc||acc.uid!==u)return;
    // 여기서 연 입력 화면은 뒤로 가면 이 화면으로 돌아온다.
    const edit=n=>{back();window.X_fdEnv.browseTrail.editFrom(()=>settings());window.editMyHome(n)};
    if(GUEST){
      const row=(id,key,t)=>'<button type="button" class="mineRow" id="'+id+'">'+ico(key)+t+'</button>';
      gate('<section id="myAccount" class="minePage"><header><button aria-label="돌아가기" id="accountBack">'+ico('back')+'</button><h2>내 정보 관리</h2></header><div class="guestLine"><p>지금은 이 휴대전화에만 저장돼요. 로그인하면 다른 기기에서도 볼 수 있어요.</p><button type="button" id="guestIn">로그인하기</button></div><h3>나의 맞춤 정보</h3>'+row('editInfo','person','소득·자산 정보 관리')+row('editCommute','case','직장·거주 정보 관리')+'<h3>이 휴대전화</h3><div id="myData">'+(window.X_bkHTML?.()||'')+'<div id="x-my"></div></div>'+'<details class="version"><summary>앱 정보</summary><p>가보니(옛 이름 우리터) · '+(window.hcBuild||'')+'</p></details><div class="farEnd"><button type="button" id="guestWipe">입력한 내용 모두 삭제</button></div></section>');
      window.X_myDraw?.();window.hcGateBack=$i('accountBack').onclick=back;$i('guestIn').onclick=()=>{askLogin('로그인하면 다른 폰에서도<br>찜과 기록이 그대로');window.hcGateBack=()=>settings(back)};
      $i('editInfo').onclick=()=>edit(0);$i('editCommute').onclick=()=>edit(1);
      $i('guestWipe').onclick=async()=>{if(!await window.X_ask('입력한 내용을 모두 지울까요?\n찜, 소득과 모은 돈, 방문 기록이 이 휴대전화에서 지워지고 되돌릴 수 없어요.','모두 삭제'))return;localStorage.removeItem(GKEY);retireSession(true)};
      return
    }
    const r=(id,key,t)=>'<button type="button" class="mineRow" id="'+id+'">'+ico(key)+t+'</button>';
    gate('<section id="myAccount" class="minePage"><header><button aria-label="돌아가기" id="accountBack">'+ico('back')+'</button><h2>내 정보 관리</h2></header>'+
    '<div class="mineID"><i>'+ico('person')+'</i><b id="maskName"></b></div><dl><dt>이메일</dt><dd id="maskEmail"></dd><dt>연락처</dt><dd id="maskPhone"></dd></dl>'+
    (CID&&!stopped?'<h3>나의 맞춤 정보</h3>'+r('editInfo','person','소득·자산 정보 관리')+r('editCommute','case','직장·거주 정보 관리')+r('linkInfo','heart','함께 볼 사람 연결'):'')+
    socialSection()+'<h3>계정 설정</h3>'+r('marketing','bell','')+r('marketNight','bell','')+r('gout','out','로그아웃')+(k=>k?'<h3>추억 지키기</h3>'+k.html():'')(window.hcKeep?.())+'<h3>이 휴대전화의 자료</h3><div id="myData">'+(window.X_bkHTML?.()||'')+'<div id="x-my"></div></div>'+
    '<details class="version"><summary>앱 정보</summary><p>가보니(옛 이름 우리터) · '+(window.hcBuild||'')+'</p></details><div class="farEnd"><button type="button" id="accountDelete">회원 탈퇴</button></div></section>');
    $i('maskName').textContent=acctMask();
    const email=String(acc.email||''),tel=String(acc.phoneNumber||'').replace(/\D/g,'');
    $i('maskEmail').textContent=email.includes('@')?email.slice(0,1)+'***'+email.slice(email.lastIndexOf('@')):'연결 정보 없음';
    $i('maskPhone').textContent=tel.length>=8?'••• •••• '+tel.slice(-4):'연결 정보 없음';
    window.X_myDraw?.();window.hcGateBack=$i('accountBack').onclick=back;renderSocial(acc);
    // 누른 자리에서 처리하는 함수를 단추에도 붙여 둔다. 직접 건 처리(onclick)가 사라져도 위임 처리로 한 번 더 이어 준다.
    const wire=(id,fn)=>{const el=$i(id);if(!el)return;el.onclick=fn;el._act=fn};
    if(CID&&!stopped){
      wire('editInfo',()=>edit(0));
      wire('editCommute',()=>edit(1));
      wire('linkInfo',()=>{back();panel(()=>settings(back))})
    }
    const mktRows=()=>{
      const a=answers?.uid===u?answers.a:{},label=(id,t)=>{const b=$i(id);b.lastChild.nodeType===3?b.lastChild.data=t:b.append(t)};
      label('marketing',a.mkt?'광고 소식 그만 받기':'광고 소식 받기');label('marketNight',a.night?'야간 광고 소식 그만 받기':'야간 광고 소식도 받기');
      $i('marketNight').hidden=!a.mkt
    };
    mktRows();
    for(const [id,kind] of [['marketing','mkt'],['marketNight','night']])wire(id,async e=>{
      const btn=$i(id)||e?.currentTarget,on=!(answers?.uid===u&&answers.a[kind]);btn.disabled=true;
      if(on&&!await window.X_ask(kind==='mkt'?'광고성 정보 수신에 동의할까요?\n새 기능과 이벤트, 제휴 혜택 소식을 앱에서 보여 드려요. 언제든 끌 수 있어요.':'밤 9시부터 아침 8시에도 광고 소식을 받을까요?\n동의하지 않으면 그 시간에는 보이지 않아요.','동의하기')){btn.disabled=false;return}
      try{await window.hcMkt(kind,on);if(btn.isConnected)mktRows();window.X_toast?.((kind==='night'?'야간 ':'')+'광고 수신을 '+(on?'동의':'거부')+'로 바꿨어요. '+new Date().toLocaleDateString('ko-KR'))}
      catch{window.X_toast?.('바꾸지 못했어요. 연결을 확인하고 다시 눌러 주세요')}
      btn.disabled=false
    });
    wire('gout',e=>signOutAsk($i('gout')||e?.currentTarget));
    wire('accountDelete',()=>{
      gate(head('회원 탈퇴')+'<div class="quitInfo"><b>지워지는 것</b><ul><li>계정과 동의 기록</li><li>내 기록과 사진, 댓글</li><li>찜, 일정, 개인 지출</li><li>상대와의 연결</li><li>모두에게 보인 글과 별명, 보낸 문의</li><li>이 휴대전화에 남은 아직 보내지 않은 값</li></ul><p>지우면 되돌릴 수 없어요.</p><b>남을 수 있는 것</b><p>상대와 함께 적은 정보, 예전에 연결했던 곳에 남긴 글</p></div>'+
        '<label for="leaveReason">떠나는 이유 (선택, 누구인지는 남기지 않아요)</label><select id="leaveReason"><option value="">고르지 않음</option>'+Object.entries(reasons).map(([k,t])=>'<option value="'+k+'">'+t+'</option>').join('')+'</select>'+
        '<button id="keepAccount" class="pri">계정 유지하기</button><button id="cquit" class="red">본인 확인 후 탈퇴</button><p id="quitStatus" role="status"></p>');
      window.hcGateBack=$i('keepAccount').onclick=()=>{if(!busy)settings(back)};
      $i('cquit').onclick=()=>quit($i('leaveReason').value)
    })
  }
  // 내 정보 관리 줄은 직접 건 처리(onclick)가 어떤 이유로든 사라져도, 누른 자리에서 한 번 더 이어 준다.
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('#myAccount button.mineRow');if(!b||b.disabled||typeof b.onclick==='function'||typeof b._act!=='function')return;
    b._act(e)
  });

  async function quit(reason){
    if(busy||!await window.X_ask('구글 본인 확인 후 계정과 개인 지출, 내 관심 기록·일정·현재 공간의 내 댓글, 기록, 사진과 통계를 삭제합니다. 보낸 문의와 모두에게 보인 글, 별명도 함께 지웁니다. 상대가 남으면 공동 프로필에 내 정보가 남을 수 있습니다. 이전에 연결을 끊은 공간의 글은 자동 삭제되지 않습니다. 진행할까요?','탈퇴하기'))return;
    busy=true;
    let stage=0;
    const disable=v=>['cquit','keepAccount','leaveReason'].forEach(k=>{if($i(k))$i(k).disabled=v});
    disable(true);$i('quitStatus').textContent='본인 확인을 기다립니다.';
    try{
      const u=await timed(verifyOwner(),90000);stage=1;if($i('quitStatus'))$i('quitStatus').textContent='삭제 처리 중입니다. 창을 닫지 마세요.';
      if(server){await u.getIdToken(true);await socialRequest('clear',u)}
      actOff=true;clearTimeout(actTimer);await actRun;
      await detach(false,true,reason);stage=2;
      await u.delete();window.hcReload()
    }catch(e){
      if(stage===2){
        gate(head('계정 삭제가 남아 있어요')+'<p>개인 기록 삭제는 처리됐지만 로그인 계정 삭제를 확인하지 못했습니다. 같은 계정으로 다시 인증해 주세요.</p><button id="retryQuit">계정 삭제 다시 시도</button>');
        $i('retryQuit').onclick=async()=>{try{const u=await verifyOwner();await u.delete();window.hcReload()}catch{window.X_tell('계정 삭제를 확인하지 못했습니다.')}};return
      }
      busy=false;actOff=false;disable(false);if($i('quitStatus'))$i('quitStatus').textContent=stage===0?'본인 확인이 끝나지 않아 삭제하지 않았습니다.':'처리 결과를 확인하지 못했습니다.';
      window.X_tell(stage===0?'본인 확인을 완료하지 못해 삭제를 시작하지 않았습니다.':e.message==='large'?'삭제 대상이 많아 일괄 처리를 중단했습니다. 운영자에게 문의해 주세요.':'삭제 결과를 확인하지 못했습니다. 계정 삭제는 진행하지 않았습니다.')
    }
  }
  async function panel(from=()=>gate('')){
    if(GUEST){askLogin('함께 볼 사람을 연결하려면<br>로그인이 필요해요.');return}
    if(busy)return;
    const u=ME.uid,ref=fdb.doc('couples/'+CID);
    let c;
    try{const snap=await timed(ref.get({source:'server'}));if(!confirmed(snap)||!window.hcOwnsDevice?.())throw Error();
      c=snap.data();if(!c?.members.includes(u))throw Error()}catch{window.X_tell('현재 연결을 확인하지 못했어요. 네트워크를 확인하세요.');return}
    const solo=c.members.length===1;
    gate(head('함께 볼 사람 연결')+(solo?'<p>연결하면 소득과 모은 돈의 합계, 찜, 기록, 사진을 서로 봐요.</p><div id="ticket"></div><button id="issue" class="pri">새 초대 링크 만들기</button><label for="gotCode">초대 번호를 받았다면</label><input id="gotCode" placeholder="8자리 번호" maxlength="8" autocapitalize="characters" autocomplete="one-time-code" aria-label="받은 초대 번호 8자리"><button id="haveCode">받은 번호로 연결</button>':'<p><b id="peerWho"></b></p><p>내 돈과 직장은 바로 저장되고 상대에게는 합계만 보여요. 함께 정한 값을 바꿀 때만 상대에게 물어요.</p>')+
    '<button id="ccl"'+(solo?'':' class="pri"')+'>닫기</button><button id="cx1">'+(solo?'이 공간에서 나가기':'연결 끊기')+'</button>'+(solo?'<div class="farEnd"><button id="cx2" class="red">내 자료 지우고 나가기</button></div>':''));
    if($i('peerWho')){const n=String(c.names?.[c.members.find(x=>x!==u)]||'').trim();$i('peerWho').textContent=n?n+' 님과 연결돼 있어요.':'상대와 연결돼 있어요. 상대 계정에 이름이 없어요.'}
    if(solo&&codeOK(INV||c.code))showTicket(INV||c.code);
    if(solo)$i('haveCode').onclick=()=>{const v=$i('gotCode').value.replace(/\s/g,'').toUpperCase();if(!codeOK(v)){$i('gotCode').setAttribute('aria-invalid','true');$i('gotCode').focus();return}keepInvite(v);window.hcReload()};
    if(solo)$i('issue').onclick=async e=>{
      const btn=e.currentTarget,info=$i('ticket'),code=rnd();btn.disabled=true;
      stopTicket();info.textContent='새 초대를 준비하고 있어요.';
      try{
        await fdb.runTransaction(async tx=>{
          const before=(await tx.get(ref)).data();
          if(!btn.isConnected||!window.hcOwnsDevice()||before.members.length!==1||before.members[0]!==u)throw Error();
          if(code===before.code||(await tx.get(fdb.doc('codes/'+code))).exists)throw Error('collision');
          const mine=fdb.doc('users/'+u),last=(await tx.get(mine)).data()?.inv,olds=[];
          if(!before.code){
            for(const d of ['couple','ins','commute','dates'])if((await tx.get(fdb.doc('couples/'+CID+'/profile/'+d))).exists)throw Error('prior')
          }
          for(const x of new Set([before.code,last]))if(codeOK(x)){const doc=await tx.get(fdb.doc('codes/'+x));if(doc.exists&&doc.data().cid===CID)olds.push(doc.ref)}
          for(const x of olds)tx.delete(x);
          tx.set(mine,{inv:code},{merge:true});tx.set(fdb.doc('codes/'+code),{cid:CID,owner:u,issuedAt:FV().serverTimestamp()})
        });INV=code;act('invite');if(btn.isConnected&&window.hcOwnsDevice())showTicket(code)
      }catch(e){if(e.message!=='prior')info.textContent='초대를 만들지 못했어요. 인터넷 연결을 확인해 주세요.';else await moveOn(info)}
      finally{btn.disabled=false}
    };
    window.hcGateBack=from;$i('ccl').onclick=()=>gate('');$i('cx1').onclick=()=>leave(false);if(solo)$i('cx2').onclick=()=>leave(true);
  }
  // 상대가 떠난 공간에는 그 사람의 기록과 소득이 남아 있다. 새 상대에게 보이지 않게 내 기록만 새 공간에 담고 거기서 초대한다. 옛 공간은 지우지 않는다.
  async function moveOn(info){
    info.textContent='';
    if(busy||!await window.X_ask('새 상대와 쓸 공간을 만들까요?\n내 기록과 사진은 그대로 옮겨요.\n예전 상대의 기록과 함께 적은 예산, 기념일은 새 공간에 보이지 않아요. 간직할 것은 먼저 파일로 받아 주세요.','새로 만들기'))return;
    busy=true;info.textContent='기록과 사진을 옮기고 있어요. 창을 닫지 마세요.';
    const u=ME.uid,from=CID,mine=fdb.doc('users/'+u),code=rnd(),alive=()=>!!ownsSession?.()&&ME?.uid===u&&CID===from;
    try{
      const {to}=await HcKeep.carryOut(fdb,{uid:u,name:CPL.names?.[u]||'',from,alive});
      await fdb.runTransaction(async tx=>{
        const me=(await tx.get(mine)).data(),c=(await tx.get(fdb.doc('couples/'+from))).data();
        if(!alive()||me?.cid!==from||c?.members?.length!==1||c.members[0]!==u)throw Error('account');
        const used=codeOK(me.inv)?await tx.get(fdb.doc('codes/'+me.inv)):null;
        if((await tx.get(fdb.doc('codes/'+code))).exists)throw Error('collision');
        if(used?.exists&&used.data().cid===from)tx.delete(used.ref);
        tx.set(mine,{cid:to,inv:code,olds:{[from]:{at:Date.now(),done:true}}},{merge:true});
        tx.set(fdb.doc('codes/'+code),{cid:to,owner:u,issuedAt:FV().serverTimestamp()})
      });
      try{sessionStorage.setItem('hc-invite-open','1')}catch{}
      act('invite');await flushAct();purgeDevice();window.hcReload()
    }catch{busy=false;info.textContent='옮기지 못했어요. 지금 기록은 그대로 있어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'}
  }
  addEventListener('couple-ready',()=>{try{if(sessionStorage.getItem('hc-invite-open')!=='1')return;sessionStorage.removeItem('hc-invite-open')}catch{return}setTimeout(()=>panel(),600)},{once:true});
  window.openOwnerPage=async()=>{
    await timed(fdb.waitForPendingWrites(),8000);
    try{
      await timed(fdb.disableNetwork(),4000);
      addEventListener('pageshow',e=>{if(e.persisted)window.hcReload()},{once:true});
      location.assign('./admin/')
    }catch(err){fdb.enableNetwork().catch(()=>{});throw err}
  };
  // Server requires the second member to accept the exact revision they reviewed.
  const changeRef=()=>fdb.doc('couples/'+CID+'/changes/current');
  const profileRef=()=>fdb.doc('couples/'+CID+'/profile/couple');
  let revision=null;
  // 내 돈과 직장은 바로 저장하고, 상대 것과 이미 정해 둔 공동 값은 상대에게 묻는다.
  // 값을 한 칸씩 나눠 누구 것인지 본다. 칸 이름은 [묶음, 사람] 또는 ['money', 묶음, 사람].
  const plainObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const PERSONAL=['inc','net','work','home','live','birth','join','acct','acctPaid','career','lim','survey','cond','wt','noJob','spend','share','wll','wlu','pend'];
  const cellsOf=o=>{
    const m=new Map(),put=(p,v)=>{if(v!==undefined)m.set(JSON.stringify(p),v)};
    for(const [k,v] of Object.entries(o||{})){
      if(['at','by','_rev'].includes(k))continue;
      if(k==='money'&&plainObj(v)){
        for(const [n,x] of Object.entries(v)){
          if(n==='save')continue;
          if(['assets','sme','bud','rsv','rsvOff','life'].includes(n)&&plainObj(x))for(const c in x)put([k,n,c],x[c]);
          else put([k,n],x)
        }
      }else if(PERSONAL.includes(k)&&plainObj(v))for(const n in v)put([k,n],v[n]);
      else put([k],v)
    }
    return m
  };
  const cellDiff=(a,b)=>{
    const A=cellsOf(a),B=cellsOf(b),d=new Map();
    for(const k of new Set([...A.keys(),...B.keys()]))if(stable(A.get(k))!==stable(B.get(k)))d.set(k,B.get(k));
    return d
  };
  const sumSaved=m=>{
    const one=a=>{const k=Object.keys(a||{}).filter(x=>x!=='청약'&&x!=='합계');return k.length?k.reduce((t,x)=>t+(+a[x]||0),0):+a?.합계||0};
    return Object.values(m.assets).reduce((t,a)=>t+one(a),0)+(+m.joint||0)+(+m.extra||0)
  };
  const cellPut=(base,diff)=>{
    const o=JSON.parse(JSON.stringify(base||{}));
    for(const [key,v] of diff){
      const p=JSON.parse(key),last=p.pop();let t=o;
      for(const k of p)t=plainObj(t[k])?t[k]:(t[k]={});
      if(v===undefined)delete t[last];else t[last]=JSON.parse(JSON.stringify(v))
    }
    // 모은 돈 합계는 적은 값에서 다시 더한다.
    const m=o.money;
    if(plainObj(m)&&plainObj(m.assets)&&[...diff.keys()].some(k=>/^\["money","(assets|joint|extra)"/.test(k))){
      m.save=sumSaved(m)
    }
    return o
  };
  const splitCells=(was,next,mine)=>{
    const own=new Map(),ask=new Map(),before=cellsOf(was),diff=cellDiff(was,next);
    // 이름을 바꾸면 모든 칸의 주인이 달라지므로 통째로 묻는다.
    const renamed=was.who&&stable(was.who)!==stable(next.who);
    const empty=v=>v==null||v===''||v===false||v===0||v==='미정'||(typeof v==='object'&&!Object.keys(v).length);
    for(const [key,v] of diff){
      const p=JSON.parse(key),personal=PERSONAL.includes(p[0])&&p.length===2||p[0]==='money'&&['assets','sme'].includes(p[1])&&p.length===3,old=before.get(key);
      const zeroSaid=p[0]==='money'&&p.length===2&&was.money?.[p[1]+'Zero']===true;
      const ok=!renamed&&!!mine&&(personal?p[0]==='pend'||p.at(-1)===mine:/Zero$/.test(p.at(-1))||empty(old)&&!zeroSaid);
      (ok?own:ask).set(key,v)
    }
    // '0원이라고 적음' 표시는 그 금액과 함께 움직인다.
    for(const key of [...own.keys()]){
      const p=JSON.parse(key);
      if(p[0]==='money'&&/Zero$/.test(p[1])&&ask.has(JSON.stringify(['money',p[1].slice(0,-4)]))){ask.set(key,own.get(key));own.delete(key)}
    }
    return {own,ask}
  };
  // 상대가 바꾼 것을 아직 보지 않았으면 한 줄로 알린다. 금액은 적지 않는다.
  const seenKey=()=>'hc-prof-seen:'+CID,markSeen=n=>{try{localStorage.setItem(seenKey(),String(n))}catch{}};
  function tellPeer(v){
    const rev=Number(v?._rev)||0;let seen=null;
    try{seen=localStorage.getItem(seenKey())}catch{return}
    if(seen===null||v?.by===ME?.uid||!v?.by){markSeen(rev);return}
    let b=$i('peerNote');
    if(rev<=Number(seen)||!window.hcLinked?.()){b?.remove();return}
    if(b)return;
    b=document.createElement('button');b.id='peerNote';b.type='button';b.className='pendingChip';
    b.textContent='상대가 정보를 바꿨어요 · 계산에 반영했어요';b.setAttribute('aria-label',b.textContent+'. 누르면 닫혀요.');
    b.onclick=()=>{markSeen(revision??rev);b.remove()};
    document.querySelector('main.wrap')?.prepend(b)
  }
  // 예전 방식으로 보내 두고 기다리던 것 가운데 내 정보는 바로 저장한다.
  let releasing=false;
  async function releaseOwn(tries=0){
    if(releasing||!window.hcOwnsDevice?.())return;
    const uid=ME?.uid,space=CID,ref=profileRef(),pending=changeRef();let wrote=null;
    releasing=true;
    try{
      await fdb.runTransaction(async tx=>{
        wrote=null;
        const group=await tx.get(fdb.doc('couples/'+space)),cur=await tx.get(ref),draft=await tx.get(pending),me=fdb.doc('couples/'+space+'/marks/'+uid),mark=(await tx.get(me)).data()||{};
        if(ME?.uid!==uid||CID!==space||group.data()?.members?.length!==2||!draft.exists)return;
        const d=draft.data(),was=cur.data()||{},rev=was._rev||0;
        if(d.author!==uid||d.restoreMembers||d.base!==rev)return;
        const first=!cur.exists,mine=window.hcMyName?.()||'',name=first&&!d.next.who?.includes(mine)?d.next.who?.[0]||'':mine;
        if(!name)throw Error('name');
        const {own,ask}=splitCells(was,d.next,name);
        if(!own.size)return;
        const now={...cellPut(was,own),by:uid,at:Date.now(),_rev:rev+1};
        tx.set(ref,now);if(first&&!mark.who)tx.set(me,{...mark,who:name,at:Date.now()});
        if(ask.size)tx.set(pending,{...d,base:rev+1,next:{...cellPut(now,ask),_rev:rev+2}});else tx.delete(pending);
        wrote=[was,now]
      });
      if(wrote){const parts=changed(...wrote);if(parts.length)act('info',parts);}
    }catch(e){if(e?.message==='name'&&tries<5)setTimeout(()=>releaseOwn(tries+1),1500*(tries+1))}
    finally{releasing=false}
  }
  // 아직 보내지 못한 함께 정한 값. 계정과 커플마다 따로 두고, 시간이 지나도 로그아웃해도 지우지 않는다.
  // 칸마다 보낼 값(v, 지우는 칸이면 del)과 적을 때의 값(was)을 함께 둔다. 이름이 hc-로 시작하지 않아 로그아웃할 때 지우는 것에 들지 않는다.
  let lastProfile=null,unsentBusy=false;
  const unsentKey=()=>'izip-unsent:'+ME.uid+':'+CID;
  const unsentRead=(slot=unsentKey())=>{try{const v=JSON.parse(localStorage.getItem(slot)||'{}');return new Map(plainObj(v)?Object.entries(v):[])}catch{return new Map()}};
  const unsentWrite=(m,slot=unsentKey())=>{if(m.size)localStorage.setItem(slot,JSON.stringify(Object.fromEntries(m)));else localStorage.removeItem(slot)};
  const unsentAdd=(was,ask,slot=unsentKey())=>{
    const m=unsentRead(slot),now=cellsOf(was);
    for(const [k,v] of ask)m.set(k,{...(v===undefined?{del:true}:{v}),...(now.has(k)?{was:now.get(k)}:{})});
    unsentWrite(m,slot)
  };
  // 이미 요청에 담겼거나 지금 값과 같아진 칸만 뺀다.
  function unsentSettle(data){
    if(!ME?.uid||!CID)return;
    try{
      const m=unsentRead(),at=cellsOf(data),n=m.size;
      for(const [k,c] of m)if(stable(at.get(k))===stable(c.v))m.delete(k);
      if(m.size!==n)unsentWrite(m)
    }catch{}
    unsentNote()
  }
  function unsentNote(){
    const n=ME?.uid&&CID?unsentRead().size:0;let b=$i('unsentNote');
    if(!n){b?.remove();return}
    if(!b){
      b=document.createElement('button');b.id='unsentNote';b.type='button';b.className='pendingChip';b.onclick=()=>openUnsent();
      document.querySelector('main.wrap')?.prepend(b)
    }
    b.textContent='아직 보내지 않은 값 '+n+'개'
  }
  // 못 보낸 값을 새 요청으로 보낸다. 상대 요청에는 합치지 않는다. seen은 화면에서 확인한 "그사이 바뀐 칸"의 지금 값이다.
  async function sendUnsent(seen={}){
    if(!window.hcOwnsDevice?.())throw Error('session');
    // 보내는 사이 로그아웃하거나 커플이 바뀔 수 있어, 시작할 때의 자리만 정리한다.
    const uid=ME.uid,space=CID,slot=unsentKey(),ref=profileRef(),pending=changeRef(),cells=unsentRead(slot);
    const r=await fdb.runTransaction(async tx=>{
      const group=await tx.get(fdb.doc('couples/'+space)),cur=await tx.get(ref),draft=await tx.get(pending);
      if(!window.hcOwnsDevice?.()||ME?.uid!==uid||CID!==space||!group.data()?.members?.includes(uid))throw Error('session');
      const was=cur.data()||{},rev=was._rev||0,d=draft.exists?draft.data():null,at=cellsOf(was);
      if(d&&d.author!==uid)return {wait:true,was};
      if(d&&d.base!==rev)return {stale:true,was};
      // 응답이 끊겨 이미 간 요청인지 먼저 본다. 간 칸과 지금 값과 같은 칸은 다시 보내지 않는다.
      const asked=d?cellsOf(d.next):at,left=new Map([...cells].filter(([k,c])=>stable(at.get(k))!==stable(c.v)&&stable(asked.get(k))!==stable(c.v)));
      if(!left.size)return {sent:0,was};
      const moved=[...left].filter(([k,c])=>stable(at.get(k))!==stable(c.was)&&!(k in seen&&seen[k]===(stable(at.get(k))??''))).map(([k])=>k);
      if(moved.length)return {moved,was};
      const put=new Map([...left].map(([k,c])=>[k,c.v]));
      if(group.data().members.length===1){tx.set(ref,{...cellPut(was,put),by:uid,at:Date.now(),_rev:rev+1});return {sent:left.size,saved:true,was}}
      const wait=d?cellDiff(was,d.next):new Map();for(const [k,v] of put)wait.set(k,v);
      const plan={...cellPut(was,wait),by:uid,at:Date.now(),_rev:rev+1};
      tx.set(pending,d?{...d,next:plan}:{author:uid,base:rev,created:FV().serverTimestamp(),next:plan});
      return {sent:left.size,was}
    });
    if('sent' in r){
      // 보내는 사이 다른 창에서 새로 적은 칸은 남긴다.
      const m=unsentRead(slot);for(const [k,c] of cells)if(m.has(k)&&stable(m.get(k))===stable(c))m.delete(k);
      unsentWrite(m,slot);if(ME?.uid!==uid||CID!==space)return {...r,left:true};
      unsentNote();if(r.sent)act(r.saved?'info':'ask',changed(r.was,cellPut(r.was,new Map([...cells].map(([k,c])=>[k,c.v])))))
    }
    return r
  }
  const cellRows=(was,list)=>{const {rows}=changeRows(was,cellPut(was,new Map(list.map(([k,c])=>[k,c.v]))),window.hcMyName?.()),line=r=>`<li><b>${clean(r.name)}</b><span>${r.fresh?'':`<s>${clean(r.from)}</s><i aria-hidden="true">→</i><span class="srOnly">에서</span>`}<strong>${clean(r.to)}</strong></span></li>`;
    return changeCards(rows).groups.map(([who,l])=>`<ul${who?` aria-label="${clean(who)}"`:''}>${l.map(r=>line(who?{...r,name:who+' · '+r.name}:r)).join('')}</ul>`).join('')||'<p>빈칸으로 바꾸는 값이에요.</p>'};
  async function openUnsent(){
    try{
      const [c,q]=await timed(Promise.all([profileRef().get({source:'server'}),changeRef().get({source:'server'})])),was=c.data()||{};
      unsentSettle(was);if(q.exists&&q.data().author===ME.uid&&q.data().base===(was._rev||0))unsentSettle(q.data().next);
      const slot=unsentKey(),cells=unsentRead(slot);if(!cells.size){gate('');window.X_tell('보내지 않은 값이 없어요.');return}
      const at=cellsOf(was),L=[...cells],moved=L.filter(([k,x])=>stable(at.get(k))!==stable(x.was)),rest=L.filter(x=>!moved.includes(x));
      const other=q.exists&&q.data().author!==ME.uid,stuck=q.exists&&!other&&q.data().base!==(was._rev||0),sec=(t,l)=>l.length?`<section><h3>${t}</h3>${cellRows(was,l)}</section>`:'';
      gate(head('아직 보내지 않은 값')+(other?'<p>상대가 먼저 보낸 요청이 있어요.</p>':stuck?'<p>전에 보낸 요청이 남아 있어요.</p>':'')+'<div id="diffs">'+sec('그사이 바뀐 값',moved)+sec('함께 정한 값',rest)+'</div>'+
        (other||stuck?'<button id="unsentGo" class="pri">'+(other?'상대 요청 확인하기':'보낸 요청 확인하기')+'</button>':'<button id="unsentGo" class="pri">'+(moved.length?'이대로 보내기':'이어 보내기')+'</button>')+'<button id="unsentBack">나중에 하기</button><button id="unsentDrop" class="diffQuit">보내지 않기</button>');
      window.hcGateBack=$i('unsentBack').onclick=()=>gate('');
      $i('unsentDrop').onclick=async()=>{
        if(!await window.X_ask('이 값을 보내지 않을까요?\n적어 둔 값이 사라져요.','보내지 않기'))return;
        const m=unsentRead(slot);for(const [k,x] of cells)if(stable(m.get(k))===stable(x))m.delete(k);
        try{unsentWrite(m,slot);if(ME?.uid&&unsentKey()===slot)gate('')}catch{}unsentNote()
      };
      $i('unsentGo').onclick=async()=>{
        if(other||stuck){reviewChanges();return}
        if(unsentBusy)return;unsentBusy=true;const b=$i('unsentGo'),label=b.textContent;b.disabled=true;b.textContent='보내는 중…';
        try{
          const r=await timed(sendUnsent(Object.fromEntries(moved.map(([k])=>[k,stable(at.get(k))??'']))),22000);
          if(r.left)return;
          if(r.wait||r.stale||r.moved){await openUnsent();return}
          gate('');window.X_toast?.(r.saved?'저장했어요.':r.sent?'상대에게 물었어요. 확인 전까지 지금 값으로 계산해요.':'이미 보낸 값이에요.')
        }catch{window.X_tell('보냈는지 확인하지 못했어요. 값은 그대로 남아 있어요.')}
        finally{unsentBusy=false;if(b.isConnected){b.disabled=false;b.textContent=label}}
      }
    }catch{window.X_tell('지금 값을 불러오지 못했어요. 적어 둔 값은 그대로 남아 있어요.')}
  }
  // 계정을 지우면 그 계정이 못 보낸 값도 모두 지운다(운영자 결정 2026-12-26). 로그아웃이나 연결 끊기에서는 지우지 않는다.
  const unsentForget=uid=>{try{for(const k of Object.keys(localStorage))if(k.startsWith('izip-unsent:'+uid+':'))localStorage.removeItem(k)}catch{}};
  window.hcUnsent=()=>ME?.uid&&CID?unsentRead().size:0;
  window.hcUnsentWipe=()=>{localStorage.removeItem(unsentKey())};
  const sharedDoc={
    onSnapshot(fn,err){return profileRef().onSnapshot(...(cfg.apiKey==='demo-local'?[]:[{includeMetadataChanges:true}]),s=>{
      if(s.metadata?.hasPendingWrites||!window.hcOwnsDevice?.())return;
      if(!s.metadata?.fromCache){revision=s.exists?s.data()._rev||0:0;lastProfile=s.exists?s.data():{};if(s.exists)tellPeer(s.data());unsentSettle(lastProfile)}
      fn(s)
    },err)},
    async set(data,options={}){
      if(!window.hcOwnsDevice?.())throw Error('session');
      const uid=ME.uid, space=CID, base=revision, ref=profileRef(), pending=changeRef();
      const next=window.hcRaw(JSON.parse(JSON.stringify({...data,by:uid})));let was={},done=next,saved=false,held=false;
      if(auth.currentUser?.uid!==uid)throw Error('account');
      // 보내는 도중에 인터넷이 끊기거나 앱이 닫혀도 남도록, 상대에게 물을 칸을 먼저 이 휴대전화에 적어 둔다.
      const mineName=window.hcRaw(options.mine)||window.hcMyName?.()||'',keeps=!options.restore&&!options.automatic;
      const slot=unsentKey(),before=keeps?localStorage.getItem(slot):null;let early=new Map(),mineKeys=[],put=false;
      const undo=()=>{if(!keeps)return;try{if(before===null)localStorage.removeItem(slot);else localStorage.setItem(slot,before)}catch{}};
      if(keeps&&CPL?.members?.length===2&&lastProfile&&(lastProfile._rev||0)===base){early=splitCells(lastProfile,next,mineName).ask;if(early.size)try{unsentAdd(lastProfile,early,slot);put=true}catch{early=new Map()}}
      const proposed=await fdb.runTransaction(async tx=>{
        const group=await tx.get(fdb.doc('couples/'+CID)),cur=await tx.get(ref);
        if(!window.hcOwnsDevice?.())throw Error('session');
        const old=cur.exists?cur.data()._rev||0:0;
        if(options.restore&&(!options.restore.active()||
          !samePair(group.data()?.members,options.restore.members)||
          stable(cur.data()||{})!==stable(options.restore.original)))throw Error('changed');
        if(old!==base||base===null||(options.createOnly&&cur.exists))throw Error('changed');
        next._rev=old+1;was=cur.data()||{};
        if(group.data().members.length===1){tx.set(ref,next);saved=true;return false}
        // 검색 조건은 각자 휴대폰에 남기고, 상대에게 승인을 묻지 않는다.
        if(options.automatic)throw Error('held');
        const draft=await tx.get(pending);
        const d=draft.exists?draft.data():null,other=!!d&&d.author!==uid;
        if(options.restore){
          if(other)throw Error('pending');
          if(d)throw Error('existing');
          if(!options.restore.active())throw Error('session');
          tx.set(pending,{author:uid,base:old,created:FV().serverTimestamp(),next,restoreMembers:options.restore.members});
          return true
        }
        const {own,ask}=splitCells(was,next,mineName);
        saved=held=false;done=next;mineKeys=[...own.keys()];
        // 내가 보낸 요청이 남아 있으면 새 변경은 그 요청에 합쳐요. 남의 요청이 먼저 있으면 내 정보만 저장하고, 함께 정한 값은 따로 보관해요.
        if(!own.size&&!ask.size)return false;
        const live=!!d&&d.base===old;
        if(ask.size&&(other||d&&!live)){undo();unsentAdd(was,ask,slot);held=put=true}
        const now=own.size?{...cellPut(was,own),by:uid,at:next.at||Date.now(),_rev:old+1}:was;
        if(own.size){tx.set(ref,now);saved=true;done=now}
        // 기다리던 요청은 지우지 않고 새 정보 위로 옮긴다. 방금 내가 직접 저장한 칸은 내 요청에서 뺀다.
        const wait=live?cellDiff(was,d.next):new Map();
        if(!other)for(const k of own.keys())wait.delete(k);
        if(!held)for(const [k,v] of ask)wait.set(k,v);
        const rev=now._rev||0,plan={...cellPut(now,wait),_rev:rev+1};
        if(live){if(wait.size)tx.set(pending,{...d,base:rev,next:{...plan,by:d.next.by??d.author,at:d.next.at??next.at??0}});else tx.delete(pending)}
        else if(ask.size&&!held)tx.set(pending,{author:uid,base:rev,created:FV().serverTimestamp(),next:{...plan,by:uid,at:next.at||Date.now()}});
        if(!own.size)done=next;
        return ask.size>0&&!held
      }).catch(e=>{
        // 서버의 답을 못 받은 때는 적어 둔 칸을 남긴다. 저장 권한이 없거나 계정이 바뀐 때는 되돌린다.
        const lost=!!e?.code&&!/permission|unauth|invalid|failed-pre|not-found/.test(e.code);
        if(lost&&put)e.kept=true;else undo();
        unsentNote();
        // 상대가 먼저 보낸 요청 때문에 막히거나 서버 값이 달라졌을 때: 팝업으로 입력을 날리지 않고, 부른 곳이 입력을 그대로 둔 채 안내하도록 blocked를 돌려줘요.
        if(e?.message==='pending'||e?.message==='changed')return {blocked:e.message};
        throw e
      });
      if(proposed?.blocked)return {blocked:proposed.blocked,proposed:false,saved:false,held:false};
      // 이번에 저장하거나 보낸 칸은 못 보낸 값에서 뺀다.
      if(keeps)try{const m=unsentRead(slot);for(const k of held?mineKeys:[...early.keys(),...cellDiff(was,next).keys()])m.delete(k);unsentWrite(m,slot)}catch{}
      if(ME?.uid!==uid||CID!==space)return {proposed,saved,held};
      unsentNote();
      const parts=held&&!saved?[]:changed(was,done);
      if(parts.length)act(proposed&&!saved?'ask':options.automatic?'cond':'info',parts);
      if(proposed&&saved){const rest=changed(done,next);if(rest.length)act('ask',rest)}
      if(proposed){
        window.reviewPending=true;
        const b=$i('reviewChanges');if(b)b.textContent='상대 확인을 기다리고 있어요';window.hcPending?.();
        setTimeout(()=>{const note=$i('pendingNote');if(note){pendSay(note);note.hidden=false}},0)
      }
      return {proposed,saved,held}
    }
  };
  // A file alone is never an account identifier. Bind the preview to this signed-in pair.
  const samePair=(a,b)=>Array.isArray(a)&&a.length===2&&new Set(a).size===2&&
    Array.isArray(b)&&b.length===2&&a.every(uid=>b.includes(uid));
  function pairBackup(raw){
    const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
    const reject=()=>{throw Error('format')};
    const doc=JSON.parse(raw);
    const p=doc?.profile,who=doc?.who;
    if(!['이집볼까','커플부동산'].includes(doc?.app)||!obj(p)||!obj(p.inc)||!Array.isArray(who)||who.length!==2||
      !who.every(n=>typeof n==='string'&&n.trim()===n&&n.length>0&&n.length<=40)||who[0]===who[1])reject();
    const clean=(v,depth=0)=>{
      if(depth>9)reject();
      if(typeof v==='string'&&(v.length>512||/[<>"'`\u0000-\u001f]|(?:https?|data|javascript):/i.test(v)))reject();
      if(typeof v==='number'&&!Number.isFinite(v))reject();
      if(Array.isArray(v)){
        if(v.length>500||v.some(Array.isArray))reject();
        v.forEach(x=>clean(x,depth+1))
      }else if(obj(v)){
        for(const [k,x] of Object.entries(v)){
          if(!k||k.length>80||/^(?:__.*__|prototype|constructor|password|token|uid|cid|by)$/i.test(k)||/[<>"'`/\u0000-\u001f]/.test(k))reject();
          clean(x,depth+1)
        }
      }
    };
    const result={who};
    for(const k of ['inc','net','work','birth','home','join','acct','acctPaid','career','lim','survey','cond','wt','noJob']){
      if(!Object.hasOwn(p,k))continue;
      if(!obj(p[k])||Object.keys(p[k]).some(n=>!who.includes(n)))reject();
      result[k]=p[k]
    }
    for(const n of who){
      if(/^(?:__.*__|prototype|constructor)$/i.test(n))reject();
      const v=p.inc[n];
      if(v!==undefined&&(!Number.isSafeInteger(v)||v<0))reject();
      const pay=p.net?.[n];
      if(pay!==undefined&&(!Number.isSafeInteger(pay)||pay<0))reject();
      for(const k of ['work','birth','home','join','acct','acctPaid']){
        if(p[k]?.[n]!==undefined&&typeof p[k][n]!=='string')reject()
      }
      if(p.career?.[n]!==undefined&&(!Array.isArray(p.career[n])||!p.career[n].every(row=>obj(row)&&
        typeof row.from==='string'&&typeof row.to==='string'&&Object.values(row).every(v=>['string','boolean','number'].includes(typeof v)))))reject();
      const lim=p.lim?.[n],cond=p.cond?.[n],wt=p.wt?.[n],survey=p.survey?.[n];
      if(lim!==undefined&&(!Number.isInteger(lim)||lim<10||lim>240))reject();
      if(wt!==undefined&&(!obj(wt)||!Object.values(wt).every(v=>typeof v==='string')))reject();
      if(survey!==undefined&&!obj(survey))reject();
      if(cond!==undefined){
        if(!obj(cond)||cond.rg!==undefined&&(!Array.isArray(cond.rg)||!cond.rg.every(x=>typeof x==='string'))||
           cond.ar!==undefined&&(!Array.isArray(cond.ar)||cond.ar.length!==2||!cond.ar.every(Number.isFinite))||
           cond.car!==undefined&&!obj(cond.car))reject()
      }
      if(p.noJob?.[n]!==undefined&&typeof p.noJob[n]!=='boolean')reject()
    }
    if(p.money!==undefined&&!obj(p.money))reject();
    if(obj(p.money)){
      result.money={};
      for(const k of ['assets','cap','extra','first','goal','life','monthly','mup','pay','plan','save','sme','joint','bud','rsv','rsvOff','lev','levSet','way','loanTop','firstSt','hold','sellNet','kidN','kidB']){
        if(Object.hasOwn(p.money,k))result.money[k]=p.money[k]
      }
      if(result.money.levSet!==undefined&&typeof result.money.levSet!=='boolean'||result.money.firstSt!==undefined&&!['','y','n','x'].includes(result.money.firstSt)||result.money.kidN!=null&&!/^[0-3]?$/.test(result.money.kidN)||result.money.kidB!=null&&!/^([yn]\d{4})?$/.test(result.money.kidB)||result.money.hold!==undefined&&!['','none','sell','keep'].includes(result.money.hold))reject();
      const assets=result.money.assets;
      if(assets!==undefined&&(!obj(assets)||Object.keys(assets).some(n=>!who.includes(n)||!obj(assets[n])||
         !Object.values(assets[n]).every(Number.isFinite))))reject();
      if(result.money.way!==undefined&&!['','easy','amt','pay','none'].includes(result.money.way))reject();
      for(const key of ['cap','extra','monthly','pay','save','joint','lev','loanTop','sellNet']){
        const v=result.money[key];
        if(v!==undefined&&(!Number.isFinite(v)||v<0))reject()
      }
      for(const key of ['life','mup','sme','bud','rsv','rsvOff']){
        if(result.money[key]!==undefined&&!obj(result.money[key]))reject()
      }
    }
    clean(result);
    return result
  }
  function mergePair(original,data){
    const old=original||{};
    const prev=old.who||Object.keys(old.inc||{});
    const same=samePair(prev,data.who);
    if(!same&&(['inc','net','work','birth','career','home','own','spend','join','survey','lim','cond','wt','acct','acctPaid','noJob','live','wll','share']
      .some(k=>Object.keys(old[k]||{}).length)||Object.keys(old.money?.assets||{}).length))throw Error('different');
    const next={...old,who:same?prev:data.who};
    for(const [k,v] of Object.entries(data)){
      if(k!=='who')next[k]={...old[k],...v}
    }
    // 사람별로 나뉜 돈은 한 사람씩 합친다. 파일에 없는 사람(가린 상대)의 것은 지금 값을 그대로 둔다.
    for(const k of ['assets','sme']){
      const was=old.money?.[k],got=data.money?.[k];
      if(!plainObj(was)||!plainObj(got))continue;
      const kept=Object.keys(was).filter(n=>data.who.includes(n)&&!Object.hasOwn(got,n));
      if(!kept.length)continue;
      next.money[k]={...got,...Object.fromEntries(kept.map(n=>[n,was[n]]))};
      if(k==='assets')next.money.save=sumSaved(next.money)
    }
    // 사람별 자산이 없는 옛 파일: 지금 사람별 자산이 있으면 합계를 다시 더하고, 없으면 파일의 합계를 둔다.
    if(plainObj(data.money)&&!plainObj(data.money.assets)&&plainObj(old.money?.assets)&&Object.keys(old.money.assets).length)next.money.save=sumSaved(next.money);
    for(const n of data.who){
      if(Object.hasOwn(data.work||{},n)&&data.work[n]!==old.work?.[n]){
        for(const k of ['wll','wlu','noJob']){
          if(next[k]){next[k]={...next[k]};delete next[k][n]}
        }
        if(data.noJob?.[n]===true)next.noJob={...next.noJob,[n]:true}
      }
    }
    return next
  }
  // 파일로 불러오기를 보내지 못한 까닭과 다음에 누를 단추. 보냈는지 모를 때만 모른다고 한다.
  const restoreFail=k=>({
    pending:['상대가 먼저 보낸 요청이 있어 보내지 않았어요.','변경 요청 확인','ask'],
    existing:['전에 보낸 요청이 남아 있어 보내지 않았어요.','변경 요청 확인','ask'],
    changed:['그사이 함께 쓰는 정보가 바뀌어 보내지 않았어요.','최신 정보로 다시 하기','again'],
    'permission-denied':['저장 권한이 없어 보내지 않았어요. 연결 상태를 확인해 주세요.','다시 하기','again']
  })[k]||['보냈는지 확인하지 못했어요. 요청 상태를 먼저 확인해 주세요.','변경 요청 확인','ask'];
  async function pairRestore(file){
    if(!window.hcOwnsDevice?.())return;
    const uid=ME.uid,space=CID;
    gate('<section id="pairImport" aria-labelledby="pairTitle"><span class="pairTag">공동 프로필</span><h2 id="pairTitle">두 사람 정보 불러오기</h2><div id="pairAccount"></div><p id="pairInfo"></p><p id="pairState" role="status">연결된 계정을 확인하고 있어요.</p><input id="pairFile" type="file" accept=".json,application/json" hidden><button id="pairAction" class="pri" hidden></button><button id="pairClose">닫기</button></section>');
    const area=$i('pairImport'),action=$i('pairAction'),close=$i('pairClose'),pick=$i('pairFile'),
      account=$i('pairAccount'),label=$i('pairInfo'),state=$i('pairState');
    const active=()=>area?.isConnected&&window.hcOwnsDevice?.()&&ME?.uid===uid&&CID===space;
    const leave=()=>{if(location.hash==='#restore')history.replaceState(history.state,'',location.pathname+location.search);gate('')};
    close.onclick=leave;
    const button=(text,fn)=>{action.textContent=text;action.hidden=false;action.disabled=false;action.onclick=fn};
    try{
      const [group,doc,held]=await timed(Promise.all([fdb.doc('couples/'+space),profileRef(),changeRef()].map(ref=>ref.get({source:'server'}))));
      if(!active())return;
      const team=group.data(),members=team?.members,other=members?.find(x=>x!==uid);
      if(!samePair(members,[uid,other])||!other){
        state.textContent='두 계정을 먼저 연결해 주세요. 파일은 아직 전송되지 않았어요.';
        button('함께 볼 사람 연결',()=>{leave();panel()});return
      }
      const who=team.names||{};
      account.textContent='내 계정  '+(who[uid]||ME.displayName||'이름 미설정')+'\n연결 상대  '+(who[other]||'이름 미설정');
      if(held.exists){
        state.textContent='먼저 도착한 변경 요청이 있어요. 확인 후 다시 시도해 주세요.';
        button('변경 요청 확인',()=>{leave();reviewChanges()});return
      }
      if(!who[other]){
        state.textContent='상대 계정의 표시 이름을 확인할 수 없어 불러오기를 중단했어요.';return
      }
      const original=doc.data()||{};
      label.textContent='생년월일·직장·경력·소득·자산·청약·주거 조건 등 함께 쓰는 정보를 바꿔요. 보험·개인 지출·사진·과거 이동 시간은 제외해요.';
      const choose=()=>{pick.value='';pick.click()};
      state.textContent='내려받아 둔 우리정보 파일을 선택해 주세요. 상대가 승인한 뒤 두 계정에 반영돼요.';
      button('파일 선택',choose);
      const preview=async f=>{
        if(!active()||!f)return;
        action.disabled=true;
        try{
          if(f.size>2*1024*1024)throw Error('format');
          const raw=await f.text();
          if(!active())return;
          const data=pairBackup(window.X_homeUnlock?await window.X_homeUnlock(raw):raw);
          if(!active())return;
          const next=mergePair(original,data);
          if(new Blob([JSON.stringify(next)]).size>840000)throw Error('format');
          state.textContent='파일 속 이름  '+data.who.join(' · ')+'\n위 상대에게 두 사람의 소득과 모은 돈을 포함한 변경 내용을 보여 줍니다. 상대가 맞는지 확인해 주세요.';
          button('상대에게 승인 요청',async()=>{
            if(!active()||action.disabled)return;
            action.disabled=close.disabled=true;
            state.textContent='변경 요청을 저장하고 있어요.';
            try{
              const deadline=Date.now()+22000;
              const result=await timed(sharedDoc.set({...next,at:Date.now()},{editor:true,restore:{members,original,active:()=>active()&&Date.now()<deadline}}),22000);
              if(!active())return;
              if(!result.proposed)throw Error(result.blocked||'');
              state.textContent='승인 요청을 보냈어요. 상대가 앱에서 함께 쓰는 정보 변경 요청을 열고 승인하면 반영돼요.';
              label.textContent='';
              button('보낸 내용 확인',()=>{leave();reviewChanges()})
            }catch(e){
              if(!active())return;
              const [say,name,go]=restoreFail(e?.code||e?.message);state.textContent=say;
              button(name,go==='again'?()=>pairRestore(f):()=>{leave();reviewChanges()})
            }finally{close.disabled=false}
          })
        }catch(e){
          if(!active())return;
          state.textContent=e.message==='different'?'기존 프로필과 파일 속 이름이 달라요. 현재 정보는 유지했어요.':e.xmsg||'가보니에서 내려받은 우리정보 파일을 확인해 주세요.';
          button('파일 다시 선택',choose)
        }
      };
      pick.onchange=()=>preview(pick.files[0]);
      if(file)await preview(file)
    }catch{if(active())state.textContent='두 계정의 연결을 확인하지 못했어요. 연결 상태를 확인하고 다시 열어 주세요.'}
  }

  function startPairRestore(){
    if(location.hash==='#restore'&&window.hcOwnsDevice?.()&&$i('gate')?.hidden)pairRestore()
  }
  addEventListener('hashchange',startPairRestore);
  // Keep the original device-only path for a solo user.
  document.addEventListener('change',e=>{
    if(e.target.id!=='bkfile'||!e.target.files?.length||!window.hcOwnsDevice?.()||CPL?.members?.length!==2)return;
    e.stopImmediatePropagation();
    const file=e.target.files[0];e.target.value='';
    pairRestore(file)
  },true);
  let ownSurvey=null;
  window.hasSurveyChange=(w,prior,complete)=>{
    if(!ownSurvey||ownSurvey.space!==CID||ownSurvey.uid!==ME?.uid||auth.currentUser?.uid!==ownSurvey.uid)return false;
    const answers=ownSurvey.values[w];
    return !!answers&&complete(answers)&&stable(answers)!==stable(prior||{})
  };
  // 내가 보내고 기다리는 것은 마이 맨 위에 작은 한 줄로만, 내가 확인할 것은 어느 화면에서나 크게 알린다.
  const pendSay=n=>{n.classList.toggle('mine',!!window.reviewPending);n.textContent=window.reviewPending?'보낸 정보를 상대가 확인하는 중':'상대가 정보를 보냈어요'};
  function watchChanges(){
    const b=$i('reviewChanges'),note=document.createElement('button');
    note.id='pendingNote';note.type='button';note.hidden=true;note.className='pendingChip';
    document.querySelector('main.wrap')?.prepend(note);
    b.onclick=note.onclick=()=>{$i('mnu').hidden=true;reviewChanges()};
    changeRef().onSnapshot(...(cfg.apiKey==='demo-local'?[]:[{includeMetadataChanges:true}]),s=>{
      if(s.metadata?.fromCache||s.metadata?.hasPendingWrites)return;
      if(!window.hcOwnsDevice?.())return;
      const before=window.reviewPending;
      const req=s.exists?s.data():null;
      ownSurvey=req?.author===ME?.uid&&req?.next?.survey?{space:CID,uid:req.author,values:window.hcSafe(req.next.survey)}:null;
      window.reviewPending=!!s.exists&&s.data().author===ME.uid;
      note.hidden=!s.exists;pendSay(note);
      b.textContent=s.exists?note.textContent:'함께 쓰는 정보 변경';
      if(window.reviewPending){window.refreshSurveyStatus?.();if(s.data().base===revision)unsentSettle(s.data().next);releaseOwn()}
      unsentNote();
      if(!!before!==window.reviewPending&&s.exists)window.hcPending?.();
      if(before&&!s.exists&&!busy){try{localStorage.removeItem('hc-pro')}catch{}if(tab==='us'&&editPro){try{window.X_toast?.('상대가 보낸 요청이 처리됐어요. 적던 내용은 그대로 있어요.')}catch{}}else window.hcReload()}
    },()=>{note.hidden=true})
  }
  function stable(v){return JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)}
  // What the partner reads before accepting: every changed value, in words, never raw keys or coordinates.
  const clean=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const wonText=n=>{
    const abs=Math.abs(n),eok=Math.floor(abs/10000),man=abs%10000;
    return (n<0?'-':'')+([eok?eok.toLocaleString('ko-KR')+'억':'',man?man.toLocaleString('ko-KR')+'만':''].filter(Boolean).join(' ')||'0')+' 원'
  };
  function changeRows(before,after,myName){
    const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),none=x=>x==null||x===''||(Array.isArray(x)&&!x.length)||(obj(x)&&!Object.keys(x).length);
    const zero=x=>none(x)||x===0||x===false;
    const yes=x=>x?'예':'아니요',man=x=>typeof x==='number'?wonText(x):String(x),min=x=>x+'분';
    const goals={both:'집 사기와 청약',buy:'집 사기',apply:'청약',rent:'전세·월세',look:'둘러보기'};
    const kinds={all:'아파트·빌라 모두',apt:'아파트',villa:'빌라'};
    // Per-person fields: [name, group, words]
    const each={inc:['연봉','우리 돈',man],net:['월 실수령','우리 돈',man],work:['직장'],home:['지금 사는 곳'],live:['거주 시작'],birth:['생년월일'],join:['입사일'],
      acct:['청약통장 가입'],acctPaid:['청약통장 마지막 납입'],lim:['최대 출퇴근 시간',,min],noJob:['지금 직장 없음',,yes],wll:['직장 위치',,()=>'직장 위치 등록']};
    const money={save:'모은 돈 합계',joint:'공동 자금',extra:'추가 자금',monthly:'월 저축',pay:'매달 갚을 돈',cap:'목표 집값',live:'월 생활비'};
    const bud={food:'식비·외식',util:'관리비·공과금',tel:'통신·구독',car:'교통·차량',ins:'보험',p0:'첫 번째 용돈',p1:'두 번째 용돈',evt:'경조사',fun:'여가·여행',etc:'기타'};
    const rsv={wed:'결혼식',furn:'혼수·가전·가구',inte:'인테리어·이사',emg:'비상금'};
    const who=n=>myName&&n===myName?'나':n;
    const rows=[];let skipped=0;
    const add=(group,name,a,b,words=String)=>{
      if(stable(a)===stable(b))return;
      if(none(a)&&none(b))return;
      if(none(a)&&zero(b)){skipped++;return}
      const say=v=>none(v)?'없음':words(v);
      let from=say(a),to=none(b)?'지움':say(b);
      if(from===to)to+=' (바뀜)';
      rows.push({group,name,from,to,fresh:none(a)})
    };
    const keys=(a,b)=>new Set([...Object.keys(a||{}),...Object.keys(b||{})]);
    const list=v=>Array.isArray(v)?v.map(x=>obj(x)?'항목':x).join(', '):obj(v)?Object.keys(v).length+'개 항목':typeof v==='boolean'?yes(v):String(v);
    // Anything this screen has no words for is still counted, so nothing changes unseen.
    const other=(group,name,a,b)=>{if(obj(a)||obj(b)){if(stable(a)!==stable(b)&&!(none(a)&&none(b)))rows.push({group,name,from:none(a)?'없음':'이전 내용',to:none(b)?'지움':'내용이 바뀌어요',fresh:none(a)})}else add(group,name,a,b,list)};
    for(const k of keys(before,after)){
      const A=before?.[k],B=after?.[k];
      if(['at','by','_rev','wlu'].includes(k)||stable(A)===stable(B))continue;
      if(k==='who'){add('내 정보','이름',A,B,v=>Array.isArray(v)?v.join(' · '):String(v));continue}
      if(k==='money'){
        for(const m of keys(A,B)){
          const a=A?.[m],b=B?.[m];
          if(money[m])add('우리 돈',money[m],a,b,man);
          else if(m==='assets')for(const n of keys(a,b))for(const c of keys(a?.[n],b?.[n]))add('우리 돈',who(n)+' · '+(c==='합계'?'모은 돈':c),a?.[n]?.[c],b?.[n]?.[c],man);
          else if(m==='bud'||m==='rsv')for(const c of keys(a,b)){
            const name=(m==='bud'?'생활비 · ':'예비자금 · ')+((m==='bud'?bud:rsv)[c]||c),x=a?.[c],y=b?.[c];
            if(stable(x)!==stable(y)&&!(none(x)&&none(y)))rows.push({group:'우리 돈',name,from:none(x)?m==='bud'?'추정값 사용':'빼지 않음':man(x),to:none(y)?m==='bud'?'추정값 사용':'빼지 않음':man(y),fresh:false})
          }
          else if(m==='rsvOff')for(const c of keys(a,b))add('우리 돈','예비자금 · '+(rsv[c]||c),a?.[c],b?.[c],v=>v?'빼지 않음':'제외');
          else if(m==='way')add('우리 돈','대출 금액',a,b,v=>WAYS[v]||String(v));
          else if(m==='loanTop')add('우리 돈','직접 정한 대출',a,b,man);
          else if(m==='sellNet')add('우리 돈','집을 팔면 남는 돈',a,b,man);
          else if(m==='kidN')add('계획','함께 사는 미성년 자녀',a||null,b||null,v=>({0:'없음',3:'3명 이상'})[v]||v+'명');
          else if(m==='kidB')add('계획','2년 안에 태어난 아이',a||null,b||null,v=>v[0]==='y'?'있음':'없음');
          else if(m==='hold')add('우리 돈','지금 가진 집',a,b,v=>({none:'없음',sell:'팔 예정',keep:'그대로 둠'})[v]||'미입력');
          else if(m==='sme')for(const n of keys(a,b))add('내 정보',who(n)+' · 중소·중견기업',a?.[n],b?.[n],yes);
          else if(m==='first')add('계획','생애최초',a,b,yes);
          else if(m==='plan')add('계획','결혼',a,b);
          else if(m==='goal')add('계획','목표',a,b,v=>Object.hasOwn(goals,v)?goals[v]:String(v));
          else if(m==='when')add('계획','시기',a,b);
          else if(m==='mup'||/Zero$/.test(m))continue;
          else other('우리 돈',m==='life'?'살림과 구매 준비 표시':'그 밖의 돈 정보',a,b)
        }
        continue
      }
      if(k==='survey'||k==='cond'||k==='wt'||k==='pend'){
        for(const n of keys(A,B)){
          const a=A?.[n],b=B?.[n],me=who(n)+' · ';
          if(stable(a)===stable(b))continue;
          if(k==='pend')other('계획',me+'정보 수정 요청',a,b);
          else if(k==='wt')for(const [c,name] of [['in','출근'],['out','퇴근'],['days','근무일']])add('내 정보',me+name,a?.[c],b?.[c]);
          else if(k==='survey')for(const q of keys(a,b)){
            const x=window.surveyText?.(q,a?.[q]),y=window.surveyText?.(q,b?.[q]);
            if(x||y)add('계획',me+(y||x).name,x?.text,y?.text);
            else other('계획',me+'설문 답변',a?.[q],b?.[q])
          }else{
            const size=v=>(v[0]||0)+'~'+(v[1]?v[1]:'제한 없음'),plain=v=>Array.isArray(v)&&v.every(x=>!x)?null:v;
            add('계획',me+'찾는 집 종류',a?.kind,b?.kind,v=>kinds[v]||String(v));
            add('계획',me+'찾는 지역',a?.rg,b?.rg,list);
            add('계획',me+'찾는 면적(㎡)',plain(a?.ar),plain(b?.ar),size);
            const rest=v=>v&&Object.fromEntries(Object.entries(v).filter(([c])=>!['kind','rg','ar','at','capVersion'].includes(c)));
            if(stable(rest(a))!==stable(rest(b)))rows.push({group:'계획',name:me+'집 찾기 세부 조건',from:'이전 조건',to:'새 조건으로',fresh:none(a)})
          }
        }
        continue
      }
      if(Object.hasOwn(each,k)&&(obj(A)||obj(B))){
        const [name,group='내 정보',words]=each[k];
        for(const n of keys(A,B)){
          const a=A?.[n],b=B?.[n];
          if(k==='wll'&&!none(a)&&!none(b)&&stable(a)!==stable(b))rows.push({group,name:who(n)+' · '+name,from:'등록됨',to:'새 위치로 등록',fresh:false});
          else add(group,who(n)+' · '+name,a,b,words)
        }
        continue
      }
      const names={career:'경력',own:'주택 보유',spend:'지출',share:'상대에게 보이는 범위',brand:'표시 설정'},group=k==='spend'?'우리 돈':'내 정보';
      if(names[k]&&(obj(A)||obj(B)))for(const n of keys(A,B))other(group,who(n)+' · '+names[k],A?.[n],B?.[n]);
      else other(group,names[k]||'그 밖의 정보',A,B)
    }
    return {rows,skipped}
  }
  // 화면에는 사람별로 모아 짧게 보인다. 다른 줄에서 알 수 있는 값은 한 번만 적는다.
  function changeCards(rows){
    const L=rows.map(r=>{const i=r.name.indexOf(' · '),own=i>0&&!/^(생활비|먼저 뺄 돈)$/.test(r.name.slice(0,i));return {...r,who:own?r.name.slice(0,i):'',name:own?r.name.slice(i+3):r.name}});
    const at=(who,name)=>L.find(r=>r.who===who&&r.name===name),drop=new Set();
    for(const who of new Set(L.map(r=>r.who))){
      const place=at(who,'직장 위치'),on=at(who,'출근'),off=at(who,'퇴근'),days=at(who,'근무일');
      if(place&&at(who,'직장'))drop.add(place);
      if(on?.fresh&&off?.fresh){on.name='근무 시간';on.to=[days?.fresh?days.to:'',on.to+'~'+off.to].filter(Boolean).join(' ');drop.add(off);if(days?.fresh)drop.add(days)}
    }
    const sum=at('','모은 돈 합계'),each=L.filter(r=>r.who&&r.name==='모은 돈'),name=at('','이름');
    if(sum&&each.length===1&&each[0].to===sum.to)drop.add(sum);
    if(name?.fresh&&name.to==='나 · 짝꿍')drop.add(name);
    const left=L.filter(r=>!drop.has(r));
    return {n:left.length,groups:[...new Set(left.map(r=>r.who))].sort((a,b)=>(a==='')-(b==='')).map(who=>[who,left.filter(r=>r.who===who)])}
  }
  // 105.487에서 만든 불러오기 요청은 가린 사람의 자산과 중소기업 여부가 빠져 있다. 반영하면 지금 값이 사라지므로 막는다. 0은 빠진 것이 아니다.
  const restoreGap=(now,next)=>{
    const who=now?.who||next?.who||[];
    return ['assets','sme'].some(k=>who.some(n=>Object.hasOwn(now?.money?.[k]||{},n)&&!Object.hasOwn(next?.money?.[k]||{},n)))
  };
  async function reviewChanges(){
    const ref=profileRef(),pending=changeRef();
    try{
      const [s,c]=await timed(Promise.all([pending.get({source:'server'}),ref.get({source:'server'})]));
      if(!s.exists){window.X_tell('확인할 요청이 없어요. 내 정보는 바로 저장되고, 함께 정한 값을 바꿀 때만 상대에게 물어요.');return}
      const draft=s.data(),mine=draft.author===ME.uid,original=c.data()||{};
      const {rows,skipped}=changeRows(original,draft.next,window.hcMyName?.());
      const cards=changeCards(rows);
      const line=r=>`<li><b>${clean(r.name)}</b><span>${r.fresh?'':`<s>${clean(r.from)}</s><i aria-hidden="true">→</i><span class="srOnly">에서</span>`}<strong>${clean(r.to)}</strong></span></li>`;
      const lists=cards.groups.map(([who,l])=>`<section><h3>${who?clean(who):'함께 쓰는 정보'}</h3><ul>${l.map(line).join('')}</ul></section>`).join('')||'<p>눈에 보이는 값은 그대로예요.</p>';
      gate(head(mine?'상대 확인을 기다리고 있어요':'상대가 정보를 보냈어요')+'<p>'+(mine?'두 사람이 함께 쓰는 정보라, 상대가 앱에서 확인해야 반영돼요.':'맞는지 보고 반영해 주세요.')+'</p>'+
        (mine?'<details id="diffs"'+(cards.n<=6?' open':'')+'><summary>기다리는 내용 '+cards.n+'개</summary>'+lists+'</details>':'<div id="diffs">'+lists+(skipped?'<p class="diffNote">빈칸이거나 0인 항목은 표시하지 않았어요.</p>':'')+'</div>')+
        (mine?'<button id="tellChange" class="pri">상대에게 알리기</button><button id="backChange">닫기</button><button id="removeChange" class="diffQuit">보내기 취소</button>':
          '<button id="acceptChange" class="pri">반영하기</button><button id="backChange">나중에 하기</button><button id="removeChange" class="diffQuit">반영하지 않기</button>'));
      $i('backChange').onclick=()=>gate('');
      if(mine)$i('tellChange').onclick=async()=>{
        const text='집 찾는 데 쓸 내 정보를 입력했어. 앱에서 확인해 줘!',url=new URL('./',location.href).href;
        try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(text+' '+url);window.X_tell('보낼 말을 복사했어요. 상대에게 붙여 넣어 주세요.')}}
        catch(e){if(e?.name!=='AbortError')window.X_tell('보내지 못했어요. 상대에게 앱을 열어 달라고 말해 주세요.')}
      };
      const apply=async accept=>{
        if(!await window.X_ask(accept?'이 내용으로 반영할까요?':mine?'보내기를 취소할까요? 다시 입력해야 해요.':'반영하지 않을까요? 상대가 보낸 내용은 사라져요.'))return;
        let seen=null;
        try{
          await fdb.runTransaction(async tx=>{
            const active=await tx.get(pending),snapshot=await tx.get(ref);
            if(!active.exists||stable(active.data())!==stable(draft))throw Error('changed');
            if(accept){
              if(!window.hcOwnsDevice?.()||draft.author===ME.uid)throw Error('session');
              if(draft.restoreMembers){
                const group=await tx.get(fdb.doc('couples/'+CID));
                if(!samePair(draft.restoreMembers,group.data()?.members)||
                   !samePair(draft.restoreMembers,[ME.uid,draft.author])||!window.hcOwnsDevice?.())throw Error('changed')
              }
              if((snapshot.data()?._rev||0)!==draft.base||stable(snapshot.data()||{})!==stable(original))throw Error('changed');
              if(draft.restoreMembers&&restoreGap(snapshot.data(),draft.next))throw Error('gap');
              tx.set(ref,draft.next);seen=draft.next._rev
            }
            tx.delete(pending)
          });
          if(seen)markSeen(seen);act(accept?'accept':mine?'cancel':'reject');gate('');
          // 상대 요청이 끝났으니, 기다리던 못 보낸 값을 바로 이어 보게 한다.
          if(window.hcUnsent?.())await openUnsent()
        }catch(e){window.X_tell(e?.message==='gap'?'자산 정보가 빠진 요청이라 반영하지 않았어요. 지금 정보는 그대로예요. 상대에게 앱을 새로 열고, 보낸 요청을 취소한 뒤 다시 보내 달라고 해 주세요.':'요청이 바뀌었거나 연결이 끊어졌어요. 다시 확인해 주세요.')}
      };
      if(!mine)$i('acceptChange').onclick=()=>apply(true);
      $i('removeChange').onclick=()=>apply(false)
    }catch{window.X_tell('요청을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')}
  }

  // 홈 화면에 추가: 설치 파일 없이 바로 넣는다. 이렇게 넣은 앱은 화면도 그림도 저절로 바뀐다.
  let installAsk=null;
  const atHome=()=>!!navigator.standalone||matchMedia('(display-mode: standalone)').matches||document.referrer.startsWith('android-app://io.github.geunhyukyangafk');
  function homeButton(){
    const m=$i('mnu');if(!m)return;
    const ios=/iPhone|iPad|iPod/.test(UA),show=!atHome()&&!INAPP&&(ios||/Android/i.test(UA)||!!installAsk);
    let b=$i('addHome');
    if(!show){b?.remove();return}
    if(b)return;
    b=document.createElement('button');b.id='addHome';b.textContent=ios?'홈 화면에 추가하는 방법':'홈 화면에 추가';
    b.onclick=async()=>{
      if(ios){window.X_tell('사파리에서 공유 버튼을 누른 뒤 홈 화면에 추가를 골라 주세요. 홈 화면에서 처음 열면 다시 로그인해야 할 수 있습니다.');return}
      const ask=installAsk;
      if(!ask){window.X_tell('브라우저 메뉴를 열고 홈 화면에 추가 또는 앱 설치를 눌러 주세요.');return}
      installAsk=null;m.hidden=true;$i('mnb')?.setAttribute('aria-expanded','false');
      try{await ask.prompt()}catch{}
    };
    m.insertBefore(b,$i('reviewChanges'))
  }
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();installAsk=e;if($i('cplm'))homeButton()});
  addEventListener('appinstalled',()=>{installAsk=null;$i('addHome')?.remove()});
  function addMenu(){const m=$i('mnu');if(!m||$i('cplm'))return;
    m.insertAdjacentHTML('beforeend','<button id="reviewChanges">함께 쓰는 정보 변경</button><button id="cplm">함께 쓰기</button><button id="accountSettings">내 정보 관리</button>');watchChanges();$i('accountSettings').onclick=()=>{m.hidden=true;settings()};$i('cplm').addEventListener('click',()=>{m.hidden=true;panel()});homeButton()}
  // 모두에게 같은 자료(공지·광고)는 pub, 오류 신고는 reports(관리자만 읽음), 나머지는 커플 공간
  async function changeMarks(uid,mutate,checkAudience){
    const space=CID;
    const valid=()=>!!space&&space===CID&&uid===ME?.uid&&uid===auth.currentUser?.uid&&!busy;
    if(!valid())throw Error('session');
    const ref=fdb.doc('couples/'+space+'/marks/'+uid);
    const result=await fdb.runTransaction(async tx=>{
      if(checkAudience){
        const group=await tx.get(fdb.doc('couples/'+space));
        checkAudience(window.hcSafe(group.exists?group.data()?.members:null))
      }
      const saved=await tx.get(ref);
      if(!valid())throw Error('session');
      const next=window.hcRaw(mutate(window.hcSafe(saved.exists?saved.data():{})));
      tx.set(ref,next);
      return next
    });
    if(!valid())throw Error('session');
    return window.hcSafe(result)
  }
  async function saveOwnBasics(uid,base,required,values){
    const space=CID;
    const valid=()=>!!uid&&ME?.uid===uid&&window.hcLinked?.()&&CID===space;
    if(!valid())throw Error('session');
    const ref=fdb.doc('private/'+uid+'/d/homeBasics');
    await timed(fdb.runTransaction(async tx=>{
      const person=await tx.get(fdb.doc('users/'+uid)),group=await tx.get(fdb.doc('couples/'+space)),old=await tx.get(ref);
      if(!valid()||person.data()?.cid!==space||!window.hcCalendarMatches(group.data()?.members))throw Error('session');
      if((old.exists?old.data().rev:0)!==base)throw Error('changed');
      tx.set(ref,{rev:base+1,required,values,at:FV().serverTimestamp()})
    }),18000);act('basics');
    if(!valid())throw Error('session')
  }
  // 기념일은 달력처럼 두 사람이 바로 고친다. 직전 값을 함께 남겨 되돌릴 수 있게 한다.
  async function saveDates(uid,base,values){
    const space=CID;
    const valid=()=>!!uid&&!!space&&ME?.uid===uid&&auth.currentUser?.uid===uid&&CID===space&&!busy;
    if(!valid())throw Error('session');
    const group=fdb.doc('couples/'+space),ref=fdb.doc('couples/'+space+'/profile/dates');
    await timed(fdb.runTransaction(async tx=>{
      const pair=await tx.get(group),old=await tx.get(ref),was=old.exists?old.data():null;
      if(!valid()||!pair.data()?.members?.includes(uid))throw Error('session');
      if((was?.rev||0)!==base)throw Error('changed');
      tx.set(ref,{rev:base+1,values:window.hcRaw(values),before:was?.values||{},by:uid,at:FV().serverTimestamp()})
    }),18000);act('dates');
    if(!valid())throw Error('session')
  }
  // 둘러보기: 이 계정과 이 공간이 그대로일 때만 읽고 쓴다.
  // hcOwnsDevice는 나가는 동안(busy) 거짓이라 여기서 쓰면 연결 끊기와 탈퇴가 멈춘다.
  if(fdb&&window.OpenFeed)window.hcOpen={server:window.OpenFeed.server(fdb,()=>ME?.uid&&CID&&ownsSession?.()&&!notesPaused?{uid:ME.uid,cid:CID}:null,()=>FV().serverTimestamp()),members:()=>CPL?.members||[]};
  // 코스 물어보기는 그 내용을 적은 안내(2026-12-31-1)에 동의한 사람부터 쓴다.
  window.hcAskOk=()=>GUEST||!!ME&&answers?.uid===ME.uid&&String(answers.a.ver)>='2026-12-31-1';
  if(fdb&&window.MySpot)window.hcSpots=Object.assign(window.MySpot.member(fdb,()=>ME?.uid&&CID&&ownsSession?.()&&!notesPaused?{uid:ME.uid}:null),{agreed:()=>!!ME&&answers?.uid===ME.uid&&answers.a.ver===AGV});
  if(fdb&&window.PickShare)window.hcPicks=window.PickShare.server(fdb,()=>ME?.uid&&CID&&ownsSession?.()&&!notesPaused?{uid:ME.uid}:null,()=>FV().serverTimestamp(),u=>FV().arrayUnion(u));
  const wrap={changeMarks,saveReply,dropReply,saveSharedNote,dropSharedNote,saveList,dropList,saveOwnBasics,saveDates,doc:p=>p==='profile/couple'?sharedDoc:STATIC[p]?sdoc(p):p.startsWith('data/users/')?fdb.doc('private/'+p.split('/')[2]+'/d/'+p.split('/').slice(3).join('_')):p.startsWith('meta/')?fdb.doc('pub/'+p.slice(5)):p.startsWith('requests/')?fdb.doc('reports/'+p.slice(9)):fdb.doc('couples/'+CID+'/'+p),collection:n=>n==='requests'?fdb.collection('reports').where('uid','==',ME.uid):fdb.collection('couples/'+CID+'/'+n)};

  if(initFailed&&!(on&&guestFirst())){showLogin();window.claude={use:()=>new Promise(()=>{})};return}
  window.claude={use:async k=>{
    if(k==='db'){if(!on)return stub;await waitUser();return wrap}
    if(k==='user'){if(!on)return null;const u=await waitUser();let adm=false,top=false;try{const w=window.hcAhead,p=!GUEST&&w?.uid===u.uid&&Date.now()-w.at<10000&&w.admin,a=p?(await timed(p,4500)).s:await timed(fdb.doc('config/admins').get({source:'server'}),4500),L=a?.exists?a.data().uids:null;adm=Array.isArray(L)&&L.includes(u.uid);top=adm&&L[0]===u.uid}catch(e){}return{id:async()=>u.uid,can:async k=>k==='admin'?adm:k==='top'?top:true,profiles:async()=>{const o={};Object.entries(window.hcSafe((CPL&&CPL.names)||{})).forEach(([k,v])=>o[k]={name:v});if(!o[u.uid])o[u.uid]={name:window.hcSafe(u.displayName||'')};return o}}}
    throw new Error('지원 안 함')}};
  ready(()=>waitUser());
  // Check the published shell on launch and resume. Never interrupt editing or a login redirect.
  const installed='v105.980.32e6a69518d5';
  let checking=false,dirty=false,lastUse=Date.now(),reg,latest=0;
  // Only retry on idle after seeing a different release. Never poll on every tap.
  let deferred=false,idleTimer;
  function retryWhenIdle(){
    if(!deferred||dirty)return;
    clearTimeout(idleTimer);
    idleTimer=setTimeout(()=>{
      if(deferred&&safe())checkRelease()
    },Math.max(13000,latest+15100-Date.now()))
  }
  const interacted=()=>{lastUse=Date.now();retryWhenIdle()};
  for(const type of ['pointerdown','keydown','scroll','popstate','focusout','close'])addEventListener(type,interacted,{capture:true,passive:true});
  addEventListener('input',e=>{
    if(!e.isTrusted)return;
    // Temporary search terms are not unsaved forms. The search screen itself still blocks reloads.
    if(!e.target.matches?.('#x-fd-q,#x-fd-sd,#x-nqi,input.vsq[type=search]'))dirty=true;
    interacted()
  },true);
  // 앱을 켜 둔 채 30초 넘게 나갔다 오면 손대기 전에 바로 새 판으로 바꾼다. 쓰다 만 글이 화면에 있으면 바꾸지 않는다.
  let away=0,back=false;
  const typing=()=>[...document.querySelectorAll('input:not([type=checkbox],[type=radio],[type=search]),textarea')].some(i=>i.offsetWidth&&!i.readOnly&&i.value!==i.defaultValue);
  // 아래 메뉴의 첫 화면이면 새 판으로 바꿔도 보던 곳으로 돌아온다. 기록을 쓰는 중이면 바꾸지 않는다. 지도는 나갔다 돌아온 때만.
  const screenOK=()=>!document.getElementById('usf')&&[...document.querySelectorAll('#firstHome,#uhome,.rhRec'+(back?',.rhNearMap':''))].some(x=>x.offsetWidth>0);
  const safe=()=>!document.hidden&&!(back?typing():dirty)&&!busy&&!window.reviewPending&&$i('gate')?.hidden&&
    !location.search&&!location.hash&&(back||Date.now()-lastUse>12000)&&!document.querySelector('dialog[open],#pf,#sf0,#sheet[open],[contenteditable=true]:focus,input:focus,textarea:focus,select:focus,#mnu:not([hidden]),#brp:not([hidden]),#npn:not([hidden])')&&
    screenOK();
  async function checkRelease(){
    if(checking||document.hidden||!navigator.onLine||Date.now()-latest<15000)return;
    checking=true;latest=Date.now();
    try{
      await reg?.update().catch(()=>{});
      const marker=await fetch('sw.js',{cache:'no-store',redirect:'error'});
      if(!marker.ok)return;
      const v=(await marker.text()).match(/^const V='([a-zA-Z0-9.-]+)'/m)?.[1];
      deferred=!!v&&v!==installed;
      if(!deferred)return;
      if(!safe()){retryWhenIdle();return}
      // 새 판을 뒤에서 다 받아 둔 다음에 바꾼다. 그래야 새로 여는 데 통신을 기다리지 않는다.
      const on=!!navigator.serviceWorker?.controller,began=Date.now(),look=()=>caches.match(new URL('index.html',location.href).href,{cacheName:'couple-home-map-'+v}).catch(()=>null);
      let kept=on?await look():null;
      for(let i=0;on&&!kept&&i<16;i++){await new Promise(z=>setTimeout(z,500));kept=await look()}
      if(on&&(!kept||lastUse>began)){retryWhenIdle();return}
      const fresh=kept||await fetch(location.pathname,{cache:'reload',redirect:'error'});
      if(!fresh.ok||!fresh.headers.get('Content-Type')?.includes('text/html'))return;
      const html=await fresh.text();
      if(!html.includes('<meta name="hc-release" content="'+v+'">'))return;
      if(!safe()){retryWhenIdle();return}
      deferred=false;
      const k='app-update-retry-'+v;
      if(Date.now()-Number(sessionStorage.getItem(k)||0)<180000)return;
      sessionStorage.setItem(k,String(Date.now()));window.hcReload()
    }catch{}finally{checking=false}
  }
  if('serviceWorker' in navigator)addEventListener('load',async()=>{
    try{reg=await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});await reg.update()}catch{}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){away=Date.now();return}
    if(away&&Date.now()-away>30000){back=true;setTimeout(async()=>{try{await checkRelease()}finally{back=false}},300)}
    setTimeout(checkRelease,16000)
  });
  addEventListener('pageshow',()=>setTimeout(checkRelease,15000));
  addEventListener('online',checkRelease);setInterval(checkRelease,5*60*1000);
})();
