/* home */
// 묶음 home — 살림 준비 · 도면 사진 보관 · 가족 확인 기록 · 잠근 자료 파일 · 기기 자료 삭제
(()=>{
'use strict';
const X=window.XH,{store,esc,toast,kr,hm,aCm,cmb,rsvOf,hasMoney}=X;   // 본문은 묶음 괄호 안이라 patch 로 내놓은 창구(XH)를 통해 쓴다
const OWN='hc-home-owned',kitKey=(id,ar)=>'hc-home-kit-'+id+'-'+ar,visKey=id=>'hc-visit-'+id,PDB=window.hcMediaName('hc-home-plans');
const OPENK=new Set();                       // 다시 그려도 펼친 상태를 지키기 위한 기억(화면이 살아 있는 동안)
const op=k=>OPENK.has(k)?' open':'';
const apt=id=>X.APT.find(x=>x.id===id);
const today=()=>{return X.TODAY||new Date(Date.now()+32400000).toISOString().slice(0,10)};

const inventory=()=>({});const kitCtx=()=>null;
/* ───────── 2. 도면·사진 보관 (기기 안 저장소) ───────── */
async function storePhoto(file){
 const bitmap=await createImageBitmap(file);bitmap.close();
 return {mime:file.type,buffer:await file.arrayBuffer()}
}
function photoBlob(file){
 if(file instanceof Blob)return file;
 if(!(file?.buffer instanceof ArrayBuffer)||!['image/jpeg','image/png','image/webp'].includes(file.mime))throw Error('photo');
 return new Blob([file.buffer],{type:file.mime})
}
const planDB=()=>new Promise((res,rej)=>{const r=indexedDB.open(PDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('plans');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function planQuery(method,...args){
  const d=await planDB();
  try{return await new Promise((res,rej)=>{const tx=d.transaction('plans',method==='get'?'readonly':'readwrite'),rq=tx.objectStore('plans')[method](...args);tx.oncomplete=()=>res(rq.result);tx.onabort=tx.onerror=()=>rej(tx.error)})}finally{d.close()}
}
const PCNT={};
const planList=async id=>{const r=await planQuery('get',id);const L=Array.isArray(r)?r:[];PCNT[id]=L.length;return L};
const planShell=a=>{const ar=parseFloat(a.ar)||0,k='plan-'+a.id;
  if(PCNT[a.id]==null)planList(a.id).then(L=>{const p=document.querySelector(`[data-xhm="plan"][data-id="${CSS.escape(a.id)}"] summary .pk`);if(p)p.textContent=L.length?L.length+'장':'없음'}).catch(()=>{});
  setTimeout(()=>{const d=document.querySelector(`[data-xhm="plan"][data-id="${CSS.escape(a.id)}"][open]`);if(d)drawPlans(d)},0);
  return `<details class="more x-hm" data-xhm="plan" data-id="${esc(a.id)}" data-ar="${ar}" data-xo="${esc(k)}"${op(k)}><summary>내가 받은 도면·사진 보관<span class="pk">${PCNT[a.id]==null?'':PCNT[a.id]?PCNT[a.id]+'장':'없음'}</span></summary><div class="mb x-hm-body">
  <p class="x-hm-lead">분양 안내문이나 중개사에게 받은 도면, 직접 찍은 집 사진을 이 기기에 보관해요 · 같은 면적도 구조가 다를 수 있으니 유형 이름을 붙여 두세요</p>
  <p class="x-hm-warn" role="alert" tabindex="-1"></p><div class="x-hm-plans"><p class="nt">불러오는 중이에요</p></div>
  <label class="x-hm-pl">사진 이름 (선택)<input class="x-hm-plabel" maxlength="20" placeholder="예: 84A 거실"></label>
  <label class="x-hm-bt x-hm-wide x-hm-pick">도면·사진 선택<input type="file" accept="image/png,image/jpeg,image/webp" multiple class="x-hm-file" hidden></label>
  <p class="nt x-hm-pst" role="status"></p>
  <p class="nt">이 기기에만 보관해요 · 공유와 자료 내려받기에서 빠져요 · 한 장에 12MB까지</p></div></details>`};
function canEditPlans(el,id,ar){
 return el.isConnected&&el.dataset.id===id&&Number(el.dataset.ar)===ar&&window.hcOwnsDevice?.()&&window.hcMediaName('hc-home-plans')===PDB
}
function samePlanBytes(a,b){
 if(a.byteLength!==b.byteLength)return false;
 const left=new Uint8Array(a),right=new Uint8Array(b);
 for(let i=0;i<left.length;i++)if(left[i]!==right[i])return false;
 return true
}
async function editPlans(el,edit){
 const {id,ar}=edit;
 if(!canEditPlans(el,id,ar))throw Error('session');
 const db=await planDB();
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('plans','readwrite'),store=tx.objectStore('plans');
   let message='',failure;
   tx.oncomplete=()=>resolve(message);
   tx.onabort=()=>reject(failure||tx.error);
   const cancel=err=>{failure=err;tx.abort()};
   const get=store.get(id);
   get.onsuccess=()=>{
    try{
     const current=get.result===undefined?[]:get.result;
     if(!Array.isArray(current)||!canEditPlans(el,id,ar))throw Error('album');
     const write=photos=>{
      if(!canEditPlans(el,id,ar))throw Error('session');
      store.put(photos,id)
     };
     if(edit.add){
      write(current.concat(edit.add));return
     }
     const stale=()=>{message='보관함이 바뀌어 삭제하지 않았어요. 면적과 사진을 다시 확인해 주세요.'};
     const entry=current[edit.index],file=entry?.file;
     if(!entry||entry.ar!==edit.row.ar||entry.label!==edit.row.label||entry.at!==edit.row.at)return stale();
     if(current.length!==edit.count||!file)return stale();
     const remove=bytes=>{
      if(!samePlanBytes(bytes,edit.bytes))return stale();
      current.splice(edit.index,1);write(current)
     };
     if(file instanceof Blob){
      if(file.type!==edit.type||file.size!==edit.bytes.byteLength)return stale();
      // 예전 Blob을 읽는 동안에만 요청을 이어 트랜잭션이 먼저 닫히지 않게 한다.
      let bytes,error;
      const start=performance.now();
      file.arrayBuffer().then(v=>bytes=v,e=>error=e);
      const poll=()=>{
       try{
        if(bytes)return remove(bytes);
        if(error||performance.now()-start>3000)throw Error('blob');
        store.count(id).onsuccess=poll
       }catch(e){cancel(e)}
      };
      poll();return
     }
     if(file.mime!==edit.type||!(file.buffer instanceof ArrayBuffer))return stale();
     remove(file.buffer)
    }catch(e){cancel(e)}
   }
  })
 }finally{db.close()}
}
async function drawPlans(d){
  const draw=d.__planDraw={};
  const box=d.querySelector('.x-hm-plans');if(!box)return;const id=d.dataset.id,ar=+d.dataset.ar;
  try{
    const rows=await planList(id);if(!d.isConnected||draw!==d.__planDraw)return;const pk=d.querySelector('summary .pk');if(pk)pk.textContent=rows.length?rows.length+'장':'없음';
    box.replaceChildren();
    if(!rows.length){const p=document.createElement('p');p.className='nt';p.textContent='보관한 도면·사진이 없어요';box.append(p);return}
    const ord=rows.map((r,i)=>[r,i]).sort((x,y)=>(x[0].ar===ar?0:1)-(y[0].ar===ar?0:1)||(x[0].ar||0)-(y[0].ar||0)||x[1]-y[1]);
    for(const [row,i] of ord){
      const fig=document.createElement('figure'),img=new Image(),cap=document.createElement('figcaption'),t=document.createElement('span'),del=document.createElement('button');
      fig.className='x-hm-fig';t.textContent=(row.ar?'전용 '+row.ar+'㎡':'면적 확인 안 됨')+(row.label?' · '+row.label:'')+(row.at?' · '+row.at:'');
      img.alt=(row.label||'도면')+' 사진';const preview=photoBlob(row.file),u=URL.createObjectURL(preview);img.onload=img.onerror=()=>URL.revokeObjectURL(u);img.src=u;
      del.type='button';del.className='x-hm-bt';del.textContent='삭제';
      del.setAttribute('aria-label',t.textContent+' 사진 삭제');
      del.onclick=async()=>{
        if(del.disabled||!await window.X_ask(t.textContent+'\n이 사진을 지울까요?','삭제'))return;
        const alert=d.querySelector('.x-hm-warn');
        del.disabled=true;
        try{
          const message=await editPlans(d,{id,ar,row,index:i,count:rows.length,type:preview.type,bytes:await preview.arrayBuffer()});
          if(!canEditPlans(d,id,ar))return;
          d.querySelector('.x-hm-pst').textContent='';
          alert.textContent=message;
          await drawPlans(d);
          if(message&&alert.isConnected)alert.focus()
        }catch{
          if(canEditPlans(d,id,ar)){
            alert.textContent='지우지 못했어요. 저장 상태를 확인한 뒤 다시 시도해 주세요.';
            alert.focus()
          }
        }finally{del.disabled=false}
      };
      cap.append(t,del);fig.append(img,cap);box.append(fig);
    }
  }catch{if(draw===d.__planDraw)box.innerHTML='<p class="nt">이 기기에서는 사진 저장소를 열 수 없어요</p>'}
}

/* ───────── 3. 가족 확인 기록 ───────── */
const VIS=['늦은 귀갓길과 출퇴근(해당 시)','통학구역과 실제 배정될 학교','등하굣길 횡단보도와 차량 드나드는 곳','돌봄 대기와 하원 시간','밤 소아 진료와 응급실 가는 길','창문·난간과 유모차 다니는 길'];
const VST=[['','확인 안 됨'],['ok','직접 확인'],['risk','우려 있음'],['skip','해당 없음']];
const visitSummary=v=>{const n=x=>v.filter(t=>t===x).length;return '확인 '+n('ok')+' · 우려 '+n('risk')+' · 확인 안 됨 '+n('')};
const visitValid=value=>VST.some(([k])=>k===value);
function readFamily(id){
  try{
    if(!window.hcOwnsDevice?.())return null;
    const raw=localStorage.getItem(visKey(id)),saved=raw===null?[]:JSON.parse(raw);
    if(!Array.isArray(saved)||saved.length>VIS.length||!saved.every(visitValid))return null;
    return {values:VIS.map((_,i)=>saved[i]??''),present:raw!==null}
  }catch{return null}
}
const familyUnreadable='기존 기록을 확인할 수 없어 저장하지 않았어요.';
function showFamily(panel,snapshot,note=''){
  if(!panel.isConnected)return;
  if(snapshot){
    panel.dataset.present=snapshot.present?'1':'0';
    panel.querySelectorAll('select[data-xvis]').forEach((s,i)=>{
      const v=snapshot.values[i];
      for(const o of s.options)o.defaultSelected=o.value===v;
      s.value=v
    })
  }
  panel.querySelector('.pk').textContent=snapshot?visitSummary(snapshot.values):'기록 확인 필요';
  panel.querySelector('.x-hm-sync').textContent=note
}
function refreshFamily(panel){
  if(panel.hasAttribute('aria-busy'))return;
  const snapshot=readFamily(panel.dataset.id);
  showFamily(panel,snapshot,snapshot?'':'기록을 불러오지 못했어요. 계정과 기기 저장 상태를 확인해 주세요.')
}
window.addEventListener('storage',e=>{
  if(e.storageArea!==localStorage||!window.hcOwnsDevice?.())return;
  document.querySelectorAll('[data-xhm="vis"]').forEach(panel=>{
    if(e.key!==visKey(panel.dataset.id)||panel.hasAttribute('aria-busy'))return;
    if(!panel.open)return refreshFamily(panel);
    // Leave the displayed baseline intact while a native picker may still be open.
    panel.querySelector('.x-hm-sync').textContent='다른 탭에서 기록이 바뀌었어요. 다시 열어 확인해 주세요.'
  })
});
async function saveVisitChoice(field){
  const panel=field.closest('[data-xhm="vis"]');
  if(!panel?.isConnected||panel.hasAttribute('aria-busy'))return;
  const fields=[...panel.querySelectorAll('select[data-xvis]')];
  const id=panel.dataset.id,key=visKey(id),owner=window.hcOwnsDevice;
  const index=fields.indexOf(field),value=field.value;
  const before={values:fields.map(s=>[...s.options].find(o=>o.defaultSelected)?.value??''),present:panel.dataset.present==='1'};
  let confirmed=before;
  const wasFocused=document.activeElement===field;
  const status=panel.querySelector('.x-hm-sync');
  const display=(state,note)=>{
    showFamily(panel,state,note);
    if(!note||!panel.isConnected||!panel.open)return;
    const r=status.getBoundingClientRect();
    if(r.top<64||r.bottom>innerHeight)status.scrollIntoView({block:'center',behavior:'instant'})
  };
  const save=()=>{
    if(owner!==window.hcOwnsDevice||!owner?.())return display(before,'저장하지 못했어요. 계정을 확인해 주세요.');
    const latest=readFamily(id);
    if(!latest||index<0||!visitValid(value))return display(before,familyUnreadable);
    confirmed=latest;
    if(before.present&&!latest.present)return display(latest,'기록이 삭제되어 저장하지 않았어요. 다시 선택해 주세요.');
    const current=latest.values[index],changed=latest.values.some((v,i)=>v!==before.values[i]);
    if(current!==before.values[index]&&current!==value){
      return display(latest,'이 항목은 다른 탭에서 바뀌었어요. 수정하려면 다시 선택해 주세요.')
    }
    const next=latest.values.slice();
    next[index]=value;
    if(value!==current)localStorage.setItem(key,JSON.stringify(next));
    display({values:next,present:latest.present||value!==current},changed?'다른 탭의 선택도 함께 반영했어요.':'')
  };
  let timer;
  try{
    field.closest('label').before(status);
    panel.setAttribute('aria-busy','true');
    fields.forEach(s=>s.disabled=true);
    panel.querySelector('.x-hm-sync').textContent='기기에 저장 중…';
    if(navigator.locks?.request){
      const controller=new AbortController();
      timer=setTimeout(()=>controller.abort(),2500);
      await navigator.locks.request(key,{signal:controller.signal},save)
    }else save()
  }catch{display(confirmed,'저장하지 못했어요. 다시 선택해 주세요.')}
  finally{
    clearTimeout(timer);
    fields.forEach(s=>s.disabled=false);
    panel.removeAttribute('aria-busy');
    if(wasFocused&&document.activeElement===document.body&&field.isConnected&&panel.open)field.focus({preventScroll:true})
  }
}
function visitPanel(a){
  const snapshot=readFamily(a.id),v=snapshot?.values||VIS.map(()=>''),k='vis-'+a.id;let line=!X.commuteCount?'':X.commuteCount===1?'출근길 확인에서 도착 시각과 교통 정보를 확인하세요.':'경로 확인 안 됨 · 두 사람 출근길 비교에서 도착 시각과 교통 정보를 확인하세요.';
  try{const WHO=X.WHO,T=WHO.map(w=>aCm(a,w)),cb=cmb(w=>aCm(a,w));
    if(cb?.o?.some(x=>x[1]==null)){line='카카오 미래 예측 · '+cb.o.flatMap((x,i)=>x[1]==null?[]:[esc(WHO[i])+' '+hm(x[1])]).join(' · ')}
    else if(cb&&cb.o&&cb.o.length===2){const m=cb.o.map(x=>x[1]);line=`카카오 미래 예측 · ${cb.o.map((x,i)=>esc(WHO[i])+' '+x[0]+' '+hm(Math.round(x[1]))).join(' · ')} · 차이 ${hm(Math.abs(Math.round(m[0])-Math.round(m[1])))}${T.some(t=>t&&t.est)?' · 시간 확인 안 됨':''}`}}catch{}
  return `<details class="x-hm x-hm-vis" data-xhm="vis" data-present="${snapshot?.present?'1':'0'}" data-id="${esc(a.id)}" data-xo="${esc(k)}"${op(k)}><summary><b>가족 확인 기록 보기</b><small>이 기기에만 저장 · 단지 공통</small><span class="pk">${snapshot?visitSummary(v):'기록 확인 필요'}</span></summary><div class="x-hm-body">
  <p class="x-hm-sync" role="status"></p>
  ${line?`<p class="x-hm-lead">${line}</p>`:''}
  ${VIS.map((t,i)=>`<label class="x-hm-vr"><span>${t}</span><select data-xvis="${i}">${VST.map(([x,y])=>`<option value="${x}"${v[i]===x?' selected':''}>${y}</option>`).join('')}</select></label>`).join('')}
  <p class="nt">학교 배정은 관할 교육지원청에, 진료가 되는지는 가기 전 병원에 확인하세요</p>
  <p class="nt">평형을 바꿔도 같은 기록이 보여요. 공유, 내려받기, 추천에는 들어가지 않아요. 로그아웃하면 지워질 수 있어요.</p>
  <div class="x-hm-row"><a class="x-hm-lk" href="https://www.schoolinfo.go.kr/" target="_blank" rel="noopener noreferrer">학교알리미 ↗</a><a class="x-hm-lk" href="https://www.childcare.go.kr/" target="_blank" rel="noopener noreferrer">아이사랑 ↗</a><a class="x-hm-lk" href="https://www.e-gen.or.kr/" target="_blank" rel="noopener noreferrer">응급의료포털 ↗</a></div></div></details>`;
}

/* ───────── 4. 자료 파일 잠그기 ───────── */
const base64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(s)};
const decode64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function backupKey(pass,salt){
  const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function lockText(text,pass){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await backupKey(pass,salt),new TextEncoder().encode(text));
  return JSON.stringify({locked:1,salt:base64(salt),iv:base64(iv),data:base64(new Uint8Array(data))});
}
async function unlockText(f,pass){
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(f.iv)},await backupKey(pass,decode64(f.salt)),decode64(f.data)));
}
const canLock=()=>!!(window.crypto&&crypto.subtle);
let DLG=null;
// 비밀번호 창: work(pass) 가 성공하면 그 값을 돌려주고 닫는다. 실패하면 창에 이유를 보여 주고 다시 받는다. 그만두면 null.
function askPass(lock,work){
  if(!DLG){DLG=document.createElement('dialog');DLG.className='x-hm-dlg';document.body.appendChild(DLG)}
  DLG.innerHTML=`<form><h3>${lock?'비밀번호로 잠가서 내려받기':'잠긴 자료 파일 열기'}</h3><p class="nt">${lock?'12자 이상 · 잊으면 되돌릴 수 없어요 · 비밀번호는 어디에도 저장하지 않아요':'파일을 받을 때 정한 비밀번호를 입력해 주세요'}</p>
  <input type="password" name="p1" autocomplete="${lock?'new-password':'current-password'}" placeholder="비밀번호" aria-label="비밀번호" required>
  ${lock?'<input type="password" name="p2" autocomplete="new-password" placeholder="한 번 더" aria-label="비밀번호 한 번 더" required>':''}
  <p class="x-hm-err" role="alert"></p><div class="x-hm-g2"><button type="button" class="x-hm-bt" data-x="no">취소</button><button class="x-hm-bt x-hm-go">${lock?'잠가서 받기':'열기'}</button></div></form>`;
  return new Promise(res=>{
    const f=DLG.querySelector('form'),err=DLG.querySelector('.x-hm-err');let busy=false,done=false;
    const end=v=>{if(done)return;done=true;try{DLG.close()}catch{}DLG.innerHTML='';res(v)};
    DLG.oncancel=e=>{e.preventDefault();if(!busy)end(null)};
    f.querySelector('[data-x=no]').onclick=()=>{if(!busy)end(null)};
    f.onsubmit=async e=>{e.preventDefault();if(busy)return;const p=f.p1.value;
      if(lock&&p.length<12){err.textContent='12자 이상으로 정해 주세요';return}
      if(lock&&p!==f.p2.value){err.textContent='두 칸의 비밀번호가 달라요';return}
      busy=true;err.textContent=lock?'잠그는 중이에요':'여는 중이에요';
      try{const v=await work(p);end(v)}catch{busy=false;err.textContent=lock?'잠그지 못했어요 · 다시 해 보세요':'비밀번호가 맞지 않아요'}};
    DLG.showModal();f.p1.focus();
  });
}
// 본문의 "내 자료 내려받기"와 같은 내용(이름·프로필·통근 위치와 시간·보험)을 잠가서 받는다.
async function lockedExport(){
  const text=window.X_fileText();if(!text)return;
  if(!canLock()){toast('이 연결에서는 잠글 수 없어요 · 보안 연결로 열어 주세요');return}
  const out=await askPass(true,p=>lockText(text,p));if(!out)return;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'application/json'}));a.download='가보니_자료_잠금_'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);toast('잠근 파일로 받았어요');
}
// 본문의 되돌리기가 부른다. 잠기지 않은 파일은 그대로 돌려준다.
window.X_homeUnlock=async text=>{
  let f;try{f=JSON.parse(text)}catch{return text}
  if(!f||f.locked!==1||typeof f.data!=='string'||typeof f.salt!=='string'||typeof f.iv!=='string')return text;
  if(!canLock())throw {xmsg:'이 연결에서는 잠긴 파일을 열 수 없어요 · 보안 연결로 열어 주세요'};
  const out=await askPass(false,p=>unlockText(f,p));
  if(out==null)throw {xmsg:'되돌리기를 그만뒀어요'};
  return out;
};
window.X_homeLockText=lockText;window.X_homeUnlockText=unlockText;

/* ───────── 5. 마이: 보유품 · 기기 전용 자료 · 삭제 ───────── */
let erasing=false,eraseMessage='';
function myHTML(){
 return `<details class="more" data-xo="my-dev"${op('my-dev')}><summary>이 기기의 사진과 기록 삭제</summary>
 <div class="mb eraseBox">
 <p><b>삭제되는 자료</b>현재 계정과 연결된 공간의 도면·사진, 매물 사진과 호가 기록, 가족 확인 기록, 맞춤 조건과 설정</p>
 <p><b>그대로 남는 자료</b>함께 저장한 프로필, 찜, 댓글과 다른 계정의 사진</p>
 <p>사진은 내려받기 파일에 담기지 않아요. 필요한 자료는 먼저 따로 보관하세요.</p>
 <button type="button" class="x-hm-bt x-hm-wide x-hm-red" data-xhm-erase ${erasing?'disabled aria-busy="true"':''}>${erasing?'삭제 확인 중…':eraseMessage?'삭제 다시 시도':'이 기기의 자료 삭제'}</button>
 <p data-erase-state role="status" aria-live="polite"${eraseMessage?'':' hidden'}>${esc(eraseMessage)}</p>
 </div></details>`
}
window.X_myDraw=()=>myDraw();
function myDraw(){const box=document.getElementById('x-my');if(!box)return;let el=document.getElementById('x-home-my');if(!el){el=document.createElement('div');el.id='x-home-my';box.appendChild(el)}el.innerHTML=myHTML()}
function checkDevice(){
 if(!window.hcOwnsDevice())throw Error('session')
}
function openLocalPhotos(name,key){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(name,1);
  let expired=false;
  const fail=()=>{expired=true;clearTimeout(timer);reject(Error('busy'))};
  const timer=setTimeout(fail,5000);
  req.onblocked=req.onerror=fail;
  req.onupgradeneeded=()=>{
   if(expired){req.transaction.abort();return}
   req.result.createObjectStore(key)
  };
  req.onsuccess=()=>{
   clearTimeout(timer);
   if(expired){req.result.close();return}
   if(!req.result.objectStoreNames.contains(key)){req.result.close();fail();return}
   resolve({db:req.result,key})
  }
 })
}
function erasePhotos({db,key},write){
 return new Promise((resolve,reject)=>{
  checkDevice();
  const tx=db.transaction(key,write?'readwrite':'readonly'),table=tx.objectStore(key);
  if(write)table.clear();
  const count=table.count();
  tx.oncomplete=()=>count.result===0?resolve():reject(Error('remaining'));
  tx.onabort=()=>reject(Error('abort'))
 })
}
async function eraseDevice(){
 if(erasing)return;
 if(!await window.X_ask('이 기기에 저장한 자료를 지울까요?\n함께 저장한 프로필, 찜, 댓글은 남아요.','다음'))return;
 if(!await window.X_ask('지우면 되돌릴 수 없어요. 정말 지울까요?\n사진과 기기 기록은 내려받은 파일에도 없어요. 다른 창에 적던 내용도 사라져요.'+(n=>n?'\n아직 보내지 않은 값 '+n+'개도 지워져요.':'')(window.hcUnsent?.()),'삭제'))return;
 const opened=[];
 let stage='확인',done=false;
 erasing=true;eraseMessage='';myDraw();
 const localKeys=()=>Object.keys(localStorage).filter(k=>k.startsWith('hc-')&&!['hc-account','hc-space'].includes(k)&&!k.startsWith('hc-retired:'));
 try{
  checkDevice();
  localKeys();
  opened.push(await openLocalPhotos(PDB,'plans'));
  opened.push(await openLocalPhotos(window.hcMediaName('hc-watch-photos'),'p'));
  // Explicitly commit and count. A blocked deleteDatabase request can fire much later.
  stage='도면과 사진';
  await erasePhotos(opened[0],true);
  for(const k of Object.keys(PCNT))delete PCNT[k];
  stage='매물 사진';
  await erasePhotos(opened[1],true);
  stage='사진 보관함';
  for(const db of opened)await erasePhotos(db,false);
  stage='설정과 기기 기록';
  for(const k of localKeys()){checkDevice();localStorage.removeItem(k)}
  window.hcUnsentWipe?.();
  checkDevice();
  if(localKeys().length)throw Error('remaining');
  localStorage.setItem('hc-erase-event','1');
  localStorage.removeItem('hc-erase-event');
  done=true
 }catch(e){
  eraseMessage=e?.message==='session'?'계정이나 연결 상태가 바뀌어 삭제를 중단했어요. 현재 계정을 확인하세요.':
   stage==='확인'?'저장소를 열지 못해 삭제를 시작하지 않았어요. 다른 탭을 닫고 저장 권한을 확인한 뒤 다시 시도하세요.':
   stage+' 삭제를 확인하지 못했어요. 일부 자료는 이미 지워졌을 수 있어요. 저장 권한을 확인한 뒤 다시 시도하세요.'
 }finally{
  for(const {db} of opened)db.close();
  if(done)window.hcReload();
  else{
   erasing=false;OPENK.add('my-dev');myDraw();
   document.querySelector('[data-erase-state]')?.scrollIntoView({block:'center'})
  }
 }
}

/* ───────── 끼우기 ───────── */
SLOT['sheet-info']=SLOT['sheet-info']||[];SLOT['sheet-info'].push(a=>planShell(a));
SLOT['sheet-area']=SLOT['sheet-area']||[];SLOT['sheet-area'].push(a=>visitPanel(a));
XAFTER.push(()=>myDraw());

document.addEventListener('toggle',e=>{const d=e.target;if(!d||!d.dataset||!d.dataset.xo)return;
  d.open?OPENK.add(d.dataset.xo):OPENK.delete(d.dataset.xo);
  if(!d.open)return;
  if(d.dataset.xhm==='kit'){const b=d.querySelector('.x-hm-body'),a=apt(d.dataset.id);if(b&&a&&!b.innerHTML.trim())b.innerHTML=kitBody(a,+d.dataset.ar)}
  else if(d.dataset.xhm==='vis')refreshFamily(d);
  else if(d.dataset.xhm==='plan')drawPlans(d);
},true);

document.addEventListener('change',async e=>{const t=e.target;if(!t||!t.dataset)return;

  if(t.dataset.xvis!=null){saveVisitChoice(t);return}
  if(t.classList.contains('x-hm-file')){const d=t.closest('[data-xhm="plan"]'),files=[...t.files];t.value='';if(!d||!files.length)return;
    const st=d.querySelector('.x-hm-pst'),lab=d.querySelector('.x-hm-plabel'),label=(lab.value||'').trim().slice(0,20),id=d.dataset.id,ar=+d.dataset.ar;
    try{
      const additions=[];
      for(const f of files){
        if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12e6)throw 0;
        additions.push({ar,label,file:await storePhoto(f),at:today()})
      }
      await editPlans(d,{id,ar,add:additions});
      if(!canEditPlans(d,id,ar))return;
      if(lab.value.trim()===label)lab.value='';
      await drawPlans(d);st.textContent=files.length+'장 보관했어요';
    }catch{st.textContent='보관하지 못했어요 · 12MB 이하 사진인지, 기기 저장 공간이 남았는지 확인하세요'}
    return}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.xhbk){e.preventDefault();lockedExport();return}
 if(b.hasAttribute('data-xhm-erase'))return eraseDevice();
});
window.X_home={visitSummary};
})();

