/* watch */
/* 급매 추적 · 매물 사진첩 — 이용자가 직접 본 매물의 호가만 기록한다. 자동 수집·추정 없음. */
(()=>{
const XW=window.XW,{store,esc,toast,APT,hearts,ltT,KMAP,mk}=XW;
const {arT}=window.X_fdEnv;   // 본문은 묶음 괄호 안이라 patch 로 내놓은 창구(XW)로 쓴다
const KEY='hc-watch',DAY=86400000,MAXP=20;
const load=()=>{const v=store.get(KEY,[]);return Array.isArray(v)?v.filter(x=>x&&x.id&&Array.isArray(x.history)&&x.history.length):[]};
const save=all=>{try{localStorage.setItem(KEY,JSON.stringify(all));return true}catch{return false}};
// 만원 단위 수 → "4억 7,000만" · "5억" · "3,000만"
const won=n=>{n=Math.round(Math.abs(n));const e=Math.floor(n/10000),r=n%10000;return (e?e+'억':'')+(e&&r?'\u00a0':'')+(r||!e?r.toLocaleString('ko-KR')+'만':'')};
const when=t=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const kday=t=>new Date(t+32400000).toISOString().slice(0,10);
const homeOf=id=>APT.find(a=>a.id===id)||null;
const arOf=a=>Number(a.ar)||0;
const areaGoal=(a,ar)=>Number(mk(XW.me,'apt-'+a.id).tg?.[Number(ar)])||0;
const knownArea=(a,ar)=>ar>0&&[a.ar,a._m?.ar,...(a.sz||[]).filter(z=>z[4]?.length).map(z=>z[0])].some(v=>Number(v)===ar);

/* ── 주소(연결) 확인 ── */
const LAND=/^((fin|m|new)\.land\.naver\.com|land\.naver\.com|(?:www\.)?kbland\.kr)$/;
function safeListing(raw){
 try{
  const u=new URL(String(raw||'').trim());
  if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
  if(!LAND.test(u.hostname)||!articleID(u))return '';
  return u.href;
 }catch{return ''}
}
function articleID(u){
 const kb=u.hostname.endsWith('kbland.kr');
 const ids=(kb?['pnuArticleId','articleId']:['articleNo']).flatMap(k=>u.searchParams.getAll(k));
 const path=u.pathname.match(kb?/^\/(?:article|item|listing)\/(\d+)\/?$/i:/^\/articles?\/(\d+)\/?$/i);
 if(path)ids.push(path[1]);
 if(!ids.length||!ids.every(id=>/^[1-9]\d*$/.test(id)&&id===ids[0]))return '';
 return (kb?'KB ':'네이버 ')+ids[0]
}
function listingIdentity(raw){const link=safeListing(raw);return link?articleID(new URL(link)):''}
/* 공유 글 붙여넣기: 주소가 하나이고 '매매' 값 줄이 하나일 때만 인식한다 */
function readQuote(text){
 const urls=text.match(/https:\/\/[^\s<>"']+/gi)||[];
 const url=urls.length===1?safeListing(urls[0].replace(/[),.]+$/,'')):'';
 const id=listingIdentity(url);
 const cand=text.split(/\r?\n/).filter(l=>/매매/.test(l));
 const raw=cand.length===1?cand[0].trim():'';
 const m=raw.match(/^매매(?:가|가격)?\s*[:：]?\s*(?:(\d{1,4})\s*억(?:\s*(\d{1,4}|\d,\d{3}))?|(?!0)(\d{1,8}|\d{1,3}(?:,\d{3}){1,2})\s*만)\s*(?:만)?원?$/);
 let price=0;
 if(m&&!/만\s*만|억\s*만/.test(raw)&&!/전세|월세|분양권|수정 전|종전/.test(text))price=Number(m[1]||0)*10000+Number((m[2]||m[3]||'0').replaceAll(',',''));
 return {url,id,price:price>0&&price<=99999999?price:0};
}

/* ── 판정 ── */
function watchStats(x,t=Date.now()){
 const h=x.history,last=h[h.length-1],prev=h[h.length-2],first=h[0],delta=prev?last.price-prev.price:0;
 const fresh=!x.closed&&t>=last.at&&t-last.at<DAY;
 return {last,prev,first,delta,fresh,stale:!x.closed&&!fresh,hit:fresh&&x.goal>0&&last.price<=x.goal,cut:fresh&&delta<0};
}
const rowsOf=list=>list.map(x=>({x,...watchStats(x)})).sort((a,b)=>Number(!!a.x.closed)-Number(!!b.x.closed)||Number(b.hit)-Number(a.hit)||Number(b.cut)-Number(a.cut)||b.last.at-a.last.at);
function dailyCuts(){const today=kday(Date.now());return load().map(x=>({x,...watchStats(x)})).filter(r=>r.cut&&kday(r.last.at)===today).sort((a,b)=>a.delta-b.delta)}
// 화면에서 보고 있는 평형을 바꾸지 않고 해당 호가의 거래만 찾는다.
function watchTrades(a,area){
 const ar=Number(area);
 if(!a||!Number.isFinite(ar)||ar<=0)return [];
 const main=a._m||a;
 const rows=main.ar===ar?main.tr:a.sz?.find(z=>z[0]===ar)?.[4];
 return Array.isArray(rows)?rows.filter(t=>Array.isArray(t)&&t[0]&&Number.isFinite(t[2])&&t[2]>0):[]
}
// 같은 단지와 평형 안에서만 인하 폭을 비교한다. 전체 기록은 목록에 유지한다.
function watchMapHomes(){
 const seen=new Set(),out=[];
 for(const r of dailyCuts()){
  const a=homeOf(r.x.home);
  if(!watchTrades(a,r.x.area).length)continue;
  const key=JSON.stringify([a.id,Number(r.x.area)]);
  if(!seen.has(key)){seen.add(key);out.push({a,r})}
 }
 return out
}
// 목록을 열어 둔 사이 자료가 바뀌었을 때 다른 면적으로 돌아가지 않는다.
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-wt-detail]');
 if(!b||watchTrades(homeOf(b.dataset.apt),b.dataset.exactAr).length)return;
 e.preventDefault();e.stopImmediatePropagation();
 toast('이 면적의 거래를 찾지 못했어요. 호가 기록은 그대로 남아 있어요.')
},true);

/* ── 사진첩 (기기 안 보관) ── */
async function storePhoto(file){
 const bitmap=await createImageBitmap(file);bitmap.close();
 return {mime:file.type,buffer:await file.arrayBuffer()}
}
function photoBlob(file){
 if(file instanceof Blob)return file;
 if(!(file?.buffer instanceof ArrayBuffer)||!['image/jpeg','image/png','image/webp'].includes(file.mime))throw Error('photo');
 return new Blob([file.buffer],{type:file.mime})
}
const pdb=()=>new Promise((res,rej)=>{const r=indexedDB.open(window.hcMediaName('hc-watch-photos'),1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function pq(method,...args){
 const d=await pdb();
 try{return await new Promise((res,rej)=>{const tx=d.transaction('p',method==='get'?'readonly':'readwrite'),q=tx.objectStore('p')[method](...args);tx.oncomplete=()=>res(q.result);tx.onabort=tx.onerror=()=>rej(tx.error)})}
 finally{d.close()}
}
const OPEN=new Set();
function photoBox(x){
 const k='p:'+x.id;
 return `<details class="wt-fold" data-wt-k="${esc(k)}" data-wt-album="${esc(x.id)}" data-wt-home="${esc(x.home)}" data-wt-area="${Number(x.area)}"${OPEN.has(k)?' open':''}><summary>매물 사진 <small data-wt-pc></small></summary>
 <p class="wt-nt">직접 찍었거나 써도 된다고 허락받은 사진만 넣어요. 이 기기에만 보관하고 상대에게 보내지 않아요.</p>
 <div class="wt-ph"></div><p class="wt-st" role="status"></p>
 <label class="wt-file">＋ 사진 추가<input type="file" multiple accept="image/png,image/jpeg,image/webp" data-wt-file="${esc(x.id)}"></label></details>`;
}
// 매물과 계정이 그대로인지 확인한 뒤, 읽기와 변경을 한 사진첩 트랜잭션에서 처리한다.
function albumWritable(el){
 if(!el?.isConnected||!window.hcOwnsDevice?.())return false;
 const d=el.dataset;
 return load().some(x=>x.id===d.wtAlbum&&String(x.home)===d.wtHome&&Number(x.area)===Number(d.wtArea))
}
function samePhoto(a,b){
 if(a.byteLength!==b.byteLength)return false;
 const left=new Uint8Array(a),right=new Uint8Array(b);
 for(let i=0;i<left.length;i++)if(left[i]!==right[i])return false;
 return true
}
async function editAlbum(el,edit){
 if(!albumWritable(el))throw Error('session');
 const id=el.dataset.wtAlbum,db=await pdb();
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('p','readwrite'),store=tx.objectStore('p');
   let message='',failure;
   tx.oncomplete=()=>resolve(message);
   tx.onabort=()=>reject(failure||tx.error);
   const cancel=err=>{failure=err;tx.abort()};
   const get=store.get(id);
   get.onsuccess=()=>{
    try{
     const current=get.result===undefined?[]:get.result;
     if(!Array.isArray(current)||!albumWritable(el))throw Error('album');
     const write=photos=>{
      if(!albumWritable(el))throw Error('session');
      store.put(photos,id)
     };
     if(edit.add){
      if(current.length+edit.add.length>MAXP){
       message='매물 하나에 '+MAXP+'장까지 넣을 수 있어요. 지금 '+current.length+'장이에요.';return
      }
      write(current.concat(edit.add));return
     }
     const stale=()=>{message='사진첩이 바뀌어 삭제하지 않았어요. 최신 사진에서 다시 골라 주세요.'};
     const file=current[edit.index];
     if(current.length!==edit.count||!file)return stale();
     const remove=bytes=>{
      if(!samePhoto(bytes,edit.bytes))return stale();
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
function refreshAlbum(id,message){
 for(const el of document.querySelectorAll('[data-wt-album]')){
  if(el.dataset.wtAlbum!==id)continue;
  const status=el.querySelector('.wt-st');
  status.textContent=message;status.classList.toggle('wt-notice',!!message);
  showAlbum(el)
 }
}
async function showAlbum(el){
 const draw=el.__albumDraw={};
 const id=el.dataset.wtAlbum,holder=el.querySelector('.wt-ph'),pc=el.querySelector('[data-wt-pc]');
 if(!holder)return;
 try{
  const photos=await pq('get',id)||[];
  if(!el.isConnected||el.__albumDraw!==draw)return;
  if(pc)pc.textContent=photos.length?'· '+photos.length+'장':'';
  if(!el.open)return;
  holder.replaceChildren();
  if(!photos.length){holder.textContent='사진이 없어요.';return}
  photos.forEach((file,i)=>{
   const item=document.createElement('div'),img=new Image(),del=document.createElement('button');
   item.className='wt-pi';const preview=photoBlob(file),u=URL.createObjectURL(preview);img.onload=img.onerror=()=>URL.revokeObjectURL(u);img.src=u;img.alt='직접 추가한 매물 사진 '+(i+1);
   del.type='button';del.className='wt-lk';del.textContent=(i+1)+' / '+photos.length+' · 이 사진 삭제';
   del.onclick=async()=>{
    if(del.disabled||!await window.X_ask((i+1)+'번째 사진을 지울까요?','삭제'))return;
    del.disabled=true;
    try{
     const message=await editAlbum(el,{index:i,count:photos.length,type:preview.type,bytes:await preview.arrayBuffer()});
     refreshAlbum(id,message||'선택한 사진을 지웠어요.')
    }catch{
     el.querySelector('.wt-st').textContent='삭제하지 못했어요. 매물과 기기 저장 상태를 확인해 주세요.'
    }finally{del.disabled=false}
   };
   item.append(img,del);holder.append(item);
  });
 }catch{if(el.__albumDraw===draw)holder.textContent='사진 보관함을 열지 못했어요. 기기 저장 공간을 확인하세요.'}
}
const fillAlbums=()=>document.querySelectorAll('[data-wt-album]').forEach(el=>{if(el.__wt)return;el.__wt=1;showAlbum(el)});
const later=()=>setTimeout(fillAlbums,0);
document.addEventListener('toggle',e=>{const d=e.target;if(!d.dataset||!d.dataset.wtK)return;if(d.open)OPEN.add(d.dataset.wtK);else OPEN.delete(d.dataset.wtK);if(d.open&&d.dataset.wtAlbum)showAlbum(d)},true);
document.addEventListener('change',async e=>{
 const input=e.target;if(!input.dataset||!input.dataset.wtFile)return;
 const id=input.dataset.wtFile,files=[...input.files];input.value='';
 const say=m=>document.querySelectorAll('[data-wt-album]').forEach(el=>{if(el.dataset.wtAlbum===id){const s=el.querySelector('.wt-st');if(s)s.textContent=m}});
 if(!files.length)return;
 try{
  const el=input.closest('[data-wt-album]');
  if(!albumWritable(el))throw Error('session');
  if(files.length>MAXP){say('매물 하나에 '+MAXP+'장까지 넣을 수 있어요.');return}
  const add=[];
  for(const f of files){
   if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15000000)throw Error('image');
   add.push(await storePhoto(f));
  }
  const message=await editAlbum(el,{add});
  refreshAlbum(id,message||files.length+'장 추가했어요 · 옆으로 넘겨 보세요');
 }catch{say('넣지 못했어요. 매물과 기기 저장 공간을 확인해 주세요. 사진 한 장은 15MB 이하여야 해요.')}
});

/* ── 화면 조각 ── */
function tradeLine(a,tr,last){
 const t=ltT({tr});
 if(!t)return `<p class="wt-nt wt-missing">${a?'이 전용면적의 실거래를 확인할 수 없어요.':'단지 자료를 불러오지 못했어요.'} 호가 기록은 그대로 볼 수 있어요.</p>`;
 const day=tr.filter(r=>r[0]===t[0]).map(r=>r[2]);
 const lo=Math.min(...day),hi=Math.max(...day);
 const detail=day.length>1?day.length+'건':t[1]?(t[1]<0?'지하 '+(-t[1]):t[1])+'층':'';
 const d=last.price-lo;
 const note=day.length>1?'같은 계약일의 신고 금액입니다.':
  d?'기록한 호가가 실거래보다 '+won(d)+(d<0?' 낮아요.':' 높아요.'):'기록한 호가가 실거래와 같아요.';
 return `<p class="wt-cmp"><span>국토부 실거래 · 계약 ${day4(String(t[0]))}${detail?' · '+esc(detail):''}</span><b>${won(lo)}${lo===hi?'':' ~ '+won(hi)}</b></p><p class="wt-nt">${note} 수록 자료에 최근 계약이 빠졌을 수 있어요.</p>`;
}
// 화면을 만든 시점의 기록을 해당 관리 영역이 살아 있는 동안에만 기억한다.
// 매물 원문이나 가격 이력을 DOM 속성과 별도 저장소에 복제하지 않는다.
const historyViews=new WeakMap(),pendingHistory=new Map();
let historySeq=0;
function historyView(x){
 const token=String(++historySeq);
 if(!pendingHistory.size)queueMicrotask(()=>{
  document.querySelectorAll('[data-wt-view]').forEach(el=>{
   const v=pendingHistory.get(el.dataset.wtView);
   if(v)historyViews.set(el,v)
  });
  pendingHistory.clear()
 });
 pendingHistory.set(token,JSON.stringify(x));
 return token
}
function reviewHistory(panel,id){
 if(!panel.isConnected)return;
 panel.innerHTML='<div class="wt-changed" role="status"><b>보는 동안 기록이 바뀌었어요</b><span>지금 누른 작업은 적용하지 않았어요.</span><button type="button">최신 기록 보기</button></div>';
 const button=panel.querySelector('button');
 button.onclick=()=>{
  if(!window.hcOwnsDevice?.())return toast('로그인 상태를 확인해 주세요.');
  const parent=panel.closest('#sheet')||document.getElementById('p-apt');
  redraw();
  const summary=parent?.querySelector('[data-wt-k="h:'+CSS.escape(id)+'"] summary');
  if(summary){summary.parentElement.open=true;summary.focus();summary.scrollIntoView({block:'center'})}
  else toast('이 매물은 현재 목록에 없어요.')
 };
 button.focus()
}
const staleHistory=Symbol('stale history');
function currentHistory(panel,id){
 if(!panel.isConnected||!window.hcOwnsDevice?.())throw Error('session');
 const raw=localStorage.getItem(KEY),rows=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(rows)||rows.some(x=>!x?.id||!Array.isArray(x.history)||!x.history.length)||
    new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('invalid records');
 const row=rows.find(x=>x.id===id);
 if(!row||historyViews.get(panel)!==JSON.stringify(row))throw staleHistory;
 return {raw,rows,row}
}
function storeHistory({raw,rows}){
 if(localStorage.getItem(KEY)!==raw)throw staleHistory;
 const next=JSON.stringify(rows);
 localStorage.setItem(KEY,next);
 if(localStorage.getItem(KEY)!==next)throw Error('verify');
 return next
}
// 사진 삭제 요청이 성공해도 저장 원본이 바뀌거나 쓰기가 거절되면 사진 트랜잭션을 취소한다.
async function removeHistory(panel,id){
 const db=await pdb();
 try{
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('p','readwrite');
   let before,after,failure;
   tx.oncomplete=()=>resolve();
   tx.onabort=()=>{
    try{
     if(after&&window.hcOwnsDevice?.()&&localStorage.getItem(KEY)===after)localStorage.setItem(KEY,before)
    }catch(err){failure=err}
    reject(failure||tx.error)
   };
   tx.objectStore('p').delete(id).onsuccess=()=>{
    try{
     const state=currentHistory(panel,id);
     before=state.raw;
     state.rows.splice(state.rows.indexOf(state.row),1);
     after=storeHistory(state)
    }catch(err){failure=err;tx.abort()}
   }
  })
 }finally{db.close()}
 OPEN.delete('h:'+id);OPEN.delete('p:'+id)
}
async function manageHistory(b,id){
 const panel=b.closest('.wt-mg');
 if(!panel||panel.hasAttribute('aria-busy'))return;
 panel.setAttribute('aria-busy','true');
 try{
  const {row}=currentHistory(panel,id);
  const name=row.name+' · 전용 '+row.area+'㎡('+row.unit+')';
  if(b.dataset.wtUndo){
   const last=row.history.at(-1);
   if(row.history.length<2||!await window.X_ask(name+'\n'+when(last.at)+' · '+won(last.price)+'\n이 호가 기록 한 건을 취소할까요?'))return
  }else if(b.dataset.wtDel&&!await window.X_ask(name+'\n호가 기록 '+row.history.length+'건과 이 매물의 사진을 모두 지울까요?'))return;
  const apply=async()=>{
   const state=currentHistory(panel,id),x=state.row;
   if(b.dataset.wtDel)return removeHistory(panel,id);
   if(b.dataset.wtUndo){x.history.pop();x.goal=x.history.at(-1).goal||0}
   else x.closed=true;
   storeHistory(state)
  };
  if(navigator.locks?.request)await navigator.locks.request(KEY,{ifAvailable:true},lock=>{
   if(!lock)throw Error("busy");
   return apply()
  });
  else await apply();
  if(!window.hcOwnsDevice?.())return;
  redraw();toast(b.dataset.wtUndo?'마지막 기록을 취소했어요':b.dataset.wtStop?'추적을 멈췄어요':'지웠어요')
 }catch(err){
  if(err===staleHistory)reviewHistory(panel,id);
  else toast('변경을 확인하지 못했어요. 로그인과 기기 저장 상태를 확인해 주세요.')
 }finally{panel.removeAttribute('aria-busy')}
}
function card(r,full){
 const {x,last,prev,first,delta,fresh,stale,hit,cut}=r,a=homeOf(x.home),tr=watchTrades(a,x.area),hk='h:'+x.id;
 const tags=x.closed?'<em class="wt-g">추적 중지</em>':stale?'<em class="wt-y">다시 확인 필요</em>':(hit?'<em class="wt-r">목표가 이하</em>':'')+(cut?'<em class="wt-r">호가 인하</em>':'')+(!hit&&!cut?'<em class="wt-g">기록됨</em>':'');
 const chg=prev?(delta?`직전 ${won(prev.price)} → ${won(last.price)} · <b class="${delta<0?'wt-dn':'wt-up'}">${won(delta)} ${delta<0?'인하':'인상'}</b>`:'직전과 같아요'):'첫 기록';
 const tot=x.history.length>2&&first.price!==last.price?`<br>첫 기록 ${won(first.price)}보다 ${won(last.price-first.price)} ${last.price<first.price?'내렸어요':'올랐어요'}`:'';
 const goal=x.goal>0&&fresh?`<br>목표 ${won(x.goal)} · ${last.price<=x.goal?'<b class="wt-dn">목표 이하</b>':'목표까지 '+won(last.price-x.goal)+' 남음'}`:'';
 const url=safeListing(x.url);
 const source=url?`<a class="wt-b2" href="${esc(url)}" target="_blank" rel="noopener noreferrer">매물 원문 ↗</a>`:'';
 return `<section class="wt-card${x.closed?' off':''}">
 <div class="wt-hd"><span>${full?`<b>${esc(x.name)}</b>`:''}<small>전용 ${arT(x.area)} · ${esc(x.unit)}</small></span><span class="wt-tags">${tags}</span></div>
 <p class="wt-pr"><small>내가 본 호가</small>${won(last.price)}</p>
 <p class="wt-sub">${when(last.at)} 확인${stale?' · 시점과 현재 호가를 다시 확인하세요':''}${full&&source?'<br>'+source:''}<br>${chg}${tot}${goal}</p>
 ${tradeLine(a,tr,last)}
 <div class="wt-acts"><button type="button" class="wt-b1" data-wt-re="${esc(x.id)}">${x.closed?'다시 확인하고 추적':'호가 다시 기록'}</button>${full?'':source}${full&&tr.length?`<button type="button" class="wt-b2" data-wt-detail data-apt="${esc(a.id)}" data-exact-ar="${Number(x.area)}">단지 보기</button>`:''}</div>
 ${photoBox(x)}
 <details class="wt-fold" data-wt-k="${esc(hk)}"${OPEN.has(hk)?' open':''}><summary>기록 ${x.history.length}건 · 관리</summary>
 <ul class="wt-hist">${x.history.slice().reverse().map(h=>`<li><span>${when(h.at)}</span><b>${won(h.price)}</b></li>`).join('')}</ul>
 <div class="wt-mg" data-wt-view="${historyView(x)}">${x.history.length>1?`<button type="button" class="wt-lk" data-wt-undo="${esc(x.id)}">마지막 기록 취소</button>`:''}${x.closed?'':`<button type="button" class="wt-lk" data-wt-stop="${esc(x.id)}">추적 중지</button>`}<button type="button" class="wt-lk wt-del" data-wt-del="${esc(x.id)}">기록·사진 삭제</button></div></details>
 </section>`;
}
const RULE='<p class="wt-nt">직접 본 매매 호가만 입력해 주세요. 자동으로 가져오거나 추정하지 않아요. 기록한 지 하루 안의 값으로만 목표가 이하·인하를 알려 드려요. 이 기기에만 저장돼요.</p>';

/* 단지 상세 > 시세 */
function sheetPanel(a){
 later();
 const rows=rowsOf(load().filter(x=>x.home===a.id&&Number(x.area)===arOf(a)));
 return `<div class="wt-box"><div class="wt-top"><b>전용 ${arT(arOf(a))} 호가</b><small>${rows.length?rows.filter(r=>!r.x.closed).length+'건 추적 중':'직접 본 호가 기록'}</small></div>
 ${rows.map(r=>card(r,false)).join('')}
 <button type="button" class="wt-add" data-wt-add="${esc(a.id)}">＋ 직접 본 매물 호가 기록</button>${rows.length?'':RULE}</div>`;
}
/* 매매 > 추천 화면 요약 */
function watchSummary(){
 const all=load(),rows=dailyCuts(),stale=all.filter(x=>watchStats(x).stale).length,hit=all.filter(x=>watchStats(x).hit).length;
 return `<div class="wt-sum"><button type="button" class="wt-sb" data-avw="watch"><b>호가 기록 · 오늘 내린 집 ${rows.length}건</b><small>${all.length?[hit?'목표가 이하 '+hit+'건':'',stale?'다시 확인 '+stale+'건':'','기록 '+all.length+'건'].filter(Boolean).join(' · '):'직접 본 호가를 기록하고 내렸는지 봐요'}</small><i class="mGo" aria-hidden="true"></i></button>
 ${rows.slice(0,3).map(({x,last,prev,delta})=>`<button type="button" class="wt-sr" data-avw="watch"><span><b>${esc(x.name)}</b><small>전용 ${arT(x.area)} · ${esc(x.unit)} · 내 기록 기준</small></span><em>${won(last.price)}<i>${won(prev.price)}에서 ${won(delta)} 인하</i></em></button>`).join('')}</div>`;
}
/* 전체 목록 화면 */
XV['watch']=()=>{
 later();
 const all=load(),rows=rowsOf(all),cuts=dailyCuts(),maps=watchMapHomes();
 const n=k=>rows.filter(r=>r[k]).length,live=rows.filter(r=>!r.x.closed).length;
 let fav=[];try{fav=APT.filter(a=>hearts(a.id).length).slice(0,8)}catch{}
 return `<button class="cleanBack" data-avw="list">‹　뒤로</button>
 <h2 class="wt-h">급매 추적</h2>${RULE}
 <div class="wt-cnt"><div><span>추적 중</span><b>${live}건</b></div><div><span>오늘 인하</span><b class="${cuts.length?'wt-dn':''}">${cuts.length}건</b></div><div><span>목표가 이하</span><b class="${n('hit')?'wt-dn':''}">${n('hit')}건</b></div><div><span>다시 확인</span><b>${n('stale')}건</b></div></div>
 ${maps.length?`<div class="wt-box wt-cuts"><div class="wt-top"><b>오늘 호가가 내린 평형</b><small>같은 단지·평형에서 가장 많이 내린 매물</small></div>${maps.map(({a,r})=>`<div class="wt-mr"><button type="button" data-wt-detail data-apt="${esc(a.id)}" data-exact-ar="${Number(r.x.area)}"><b>${esc(a.n)} <span>전용 ${arT(Number(r.x.area))}</span></b><small>${esc(rgT(a))} · ${esc(r.x.unit)}</small><small>호가 ${won(r.last.price)} · ${won(r.delta)} 인하</small></button>${(u=>u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">지도 ↗</a>`:'')((()=>{try{return a.ll?KMAP(a.id):''}catch{return ''}})())}</div>`).join('')}</div>`:''}
 <button type="button" class="wt-add" data-wt-add="">＋ 직접 본 매물 호가 기록</button>
 ${fav.length?`<p class="wt-nt" style="margin-top:14px">찜한 단지에서 바로 기록</p><div class="wt-chips">${fav.map(a=>`<button type="button" class="chip sm" data-wt-add="${esc(a.id)}">${esc(a.n)}</button>`).join('')}</div>`:''}
 ${rows.length?rows.map(r=>card(r,true)).join(''):'<p class="empty">아직 기록한 매물이 없어요<br>네이버·KB 부동산에서 본 매물의 호가를 적어 보세요</p>'}`;
};
SLOT['sheet-price']=SLOT['sheet-price']||[];SLOT['sheet-price'].push(a=>sheetPanel(a));
SLOT['apt-mid']=SLOT['apt-mid']||[];SLOT['apt-mid'].push(()=>watchSummary());
XAFTER.push(()=>later());

/* ── 다시 그리기 (보던 자리 유지) ── */
function redraw(){
 const y=scrollY,sh=document.getElementById('sheet'),sb=document.getElementById('sh'),st=sh?sh.scrollTop:0,bt=sb?sb.scrollTop:0;
 try{if(XW.tab==='apt')XW.renderApt()}catch(e){console.error(e)}
 try{if(sh&&sh.open&&String(XW.cur).startsWith('apt:'))XW.aSheet()}catch(e){console.error(e)}
 if(scrollY!==y)scrollTo(0,y);if(sh&&sh.scrollTop!==st)sh.scrollTop=st;if(sb&&sb.scrollTop!==bt)sb.scrollTop=bt;
 later();
}

/* ── 기록 창 ── */
const dlg=document.createElement('dialog');dlg.id='wt-dlg';dlg.setAttribute('aria-label','매물 호가 기록');document.body.append(dlg);
let F=null; // {home, cur}
const amt=(name,v)=>`<span class="wt-amt"><span class="wt-part"><input name="${name}e" type="number" inputmode="numeric" min="0" max="9999" step="1" value="${v?Math.floor(v/10000)||'':''}" placeholder="0" aria-label="억"><i>억</i></span><span class="wt-part"><input name="${name}m" type="number" inputmode="numeric" min="0" max="9999" step="1" value="${v?v%10000||'':''}" placeholder="0" aria-label="만원"><i>만원</i></span></span>`;
function openForm(home,curItem){
 F={home,cur:curItem||null};
 const tp=home&&!curItem?areaGoal(home,arOf(home)):0;
 const c=F.cur,head=c?`<b>${esc(c.name)}</b><small>전용 ${arT(c.area)} · ${esc(c.unit)} · 직전 ${won(c.history[c.history.length-1].price)}</small>`:home?`<b>${esc((home.rg?home.rg+' ':'')+home.n)}</b>`:'';
 dlg.innerHTML=`<form class="wt-pan" id="wt-form" novalidate><div class="wt-ph0"><h3>${c?'호가 다시 기록':'직접 본 매물 호가 기록'}</h3><button type="button" class="wt-x" data-wt-close aria-label="닫기">×</button></div>
 ${!c&&!home?`<label class="wt-l">단지 찾기<input name="q" autocomplete="off" placeholder="단지 이름 일부"></label><div class="wt-res" data-wt-res></div><p class="wt-nt">단지를 고르면 기록 칸이 열려요.</p>`:`
 <p class="wt-who">${head}</p>
 ${c?(safeListing(c.url)?`<a class="wt-b2" style="margin-bottom:6px" href="${esc(safeListing(c.url))}" target="_blank" rel="noopener noreferrer">매물 원문 열어 다시 확인 ↗</a>`:''):`
 <label class="wt-l">매물 주소 <small>네이버·KB 매물 번호가 있는 링크만 입력해요. 선택 사항이에요.</small><input name="url" type="url" inputmode="url" placeholder="https://…"></label>
 <label class="wt-l">매물 구분 <small>매물 번호나 동·층 · 어디서 봤는지</small><input name="unit" maxlength="70" placeholder="예) 103동 12층 · 가나부동산"></label>
 <label class="wt-l">전용면적 <small>제곱미터</small><span class="wt-amt"><input name="area" type="number" inputmode="decimal" min="1" max="999" step="any" value="${arOf(home)||''}" aria-label="전용면적"><i>㎡</i></span></label>`}
 <details class="wt-fold"><summary>공유 글 붙여넣기로 채우기</summary><textarea name="paste" rows="3" maxlength="2500" placeholder="매매 5억 5,500&#10;https://…"></textarea><p class="wt-st" data-wt-pr role="status"></p></details>
 <label class="wt-l">지금 본 매매 호가 <small>억과 만원을 나눠 입력해요</small>${amt('p',0)}</label>
 <label class="wt-l">이 매물의 목표가 <small data-wt-goal>${tp?'같은 면적의 목표가를 가져왔어요':'선택 · 이 기록에만 적용'}</small>${amt('g',c?c.goal:tp)}</label>
 <p class="wt-pv" data-wt-pv role="status">호가를 입력하면 기록될 값을 보여 드려요.</p>
 <label class="wt-ck"><input type="checkbox" name="ok"> 같은 매물·면적·가격인지 원문에서 직접 확인했어요</label>
 <p class="wt-st wt-err" data-wt-msg role="alert"></p>
 <div data-wt-review hidden role="alert" tabindex="-1"></div>
 <button class="wt-go">${c?.closed?'추적 재개하고 호가 기록':'호가 기록하기'}</button>`}</form>`;
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
const val=(f,n)=>{const e=f.elements[n+'e'],m=f.elements[n+'m'];if(!e||!m)return 0;const a=e.value.trim(),b=m.value.trim();if(!/^\d{0,4}$/.test(a)||!/^\d{0,4}$/.test(b))return NaN;return Number(a||0)*10000+Number(b||0)};
const setVal=(f,n,v)=>{f.elements[n+'e'].value=v?Math.floor(v/10000)||'':'';f.elements[n+'m'].value=v?v%10000||'':''};
function preview(f){
 const el=f.querySelector('[data-wt-pv]');if(!el)return;const p=val(f,'p'),g=val(f,'g');
 if(Number.isNaN(p)||Number.isNaN(g)){el.textContent='억과 만원 칸에는 0부터 9999까지의 숫자만 입력해 주세요.';return}
 if(!p){el.textContent='호가를 입력하면 기록될 값을 보여 드려요.';return}
 const c=F&&F.cur,prev=c?c.history[c.history.length-1].price:0,d=prev?p-prev:0;
 el.innerHTML=`입력한 값 · <b>호가 ${won(p)}원</b>`+(prev?` · 직전 ${won(prev)}${d?'보다 <b>'+won(d)+(d<0?' 인하':' 인상')+'</b>':'과 같음'}`:'')+(g?` · 목표 ${won(g)}${p<=g?' <b>이하</b>':'까지 '+won(p-g)+' 남음'}`:'');
}
dlg.addEventListener('click',e=>{
 if(e.target===dlg||e.target.closest('[data-wt-close]')){dlg.close();return}
 const pick=e.target.closest('[data-wt-pick]');
 if(pick){const a=homeOf(pick.dataset.wtPick);if(a)openForm(a,null)}
});
dlg.addEventListener('input',e=>{
 const f=dlg.querySelector('form');if(!f)return;const t=e.target;
 if(f.elements.ok&&t.name!=='ok')f.elements.ok.checked=false;
 if(t.name==='area'&&F.home&&!F.cur){
  const g=areaGoal(F.home,t.value);
  setVal(f,'g',g);f.querySelector('[data-wt-goal]').textContent=g?'같은 면적의 목표가를 가져왔어요':'선택 · 이 기록에만 적용'
 }
 if(['ge','gm'].includes(t.name))f.querySelector('[data-wt-goal]').textContent='이 기록에만 적용';
 if(t.name==='q'){
  const q=t.value.trim().replace(/\s+/g,''),box=f.querySelector('[data-wt-res]');
  const hit=q.length?APT.filter(a=>(a.n||'').replace(/\s+/g,'').includes(q)).slice(0,8):[];
  box.innerHTML=hit.map(a=>`<button type="button" data-wt-pick="${esc(a.id)}"><b>${esc(a.n)}</b><small>${esc(rgT(a))} · 전용 ${arT(arOf(a))}</small></button>`).join('')||(q.length?'<p class="wt-nt">찾는 단지가 없어요. 이름을 줄여서 다시 찾아보세요.</p>':'');
  return;
 }
 if(t.name==='paste'){
  const txt=t.value.trim(),d=readQuote(txt),st=f.querySelector('[data-wt-pr]'),c=F.cur;
  setVal(f,'p',0);f.elements.ok.checked=false;
  if(!txt){if(!c){
   if(F.pastedUnit===f.elements.unit.value)f.elements.unit.value='';
   if(F.pastedUrl===f.elements.url.value)f.elements.url.value=''
  }st.textContent='';preview(f);return}
  if(c&&/https:\/\//.test(txt)&&!(d.id&&d.id===listingIdentity(c.url)||d.url&&d.url===safeListing(c.url))){st.textContent='기록해 둔 매물과 주소가 달라요. 원문을 다시 확인하세요.';preview(f);return}
  if(!c){
   if(F.pastedUnit&&f.elements.unit.value===F.pastedUnit)f.elements.unit.value='';
   if(F.pastedUrl&&f.elements.url.value===F.pastedUrl)f.elements.url.value='';
   if(d.url)f.elements.url.value=d.url;
   F.pastedUrl=d.url;F.pastedUnit=d.id&&!f.elements.unit.value.trim()?d.id:'';
   if(/https?:\/\//i.test(txt)&&!d.url){st.textContent='매물 상세 주소 하나만 입력해 주세요.';preview(f);return}
  }
  if(!c&&d.id&&!f.elements.unit.value.trim())f.elements.unit.value=d.id;
  if(d.price)setVal(f,'p',d.price);
  st.textContent=[c?'':d.url?'주소를 넣었어요':'주소는 직접 입력해 주세요',d.price?'읽은 호가 '+won(d.price)+'원 · 원문과 같은지 확인하세요':'금액이 분명하지 않아요. 직접 입력해 주세요'].filter(Boolean).join(' · ');
 }
 preview(f);
});
// 화면 표시용 목록은 손상된 항목을 건너뛴다. 저장 직전에는 원본 전체를 확인한다.
function readWatchForEdit(){
 const raw=localStorage.getItem(KEY),rows=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(rows)||!rows.every(x=>x&&x.id&&Array.isArray(x.history)&&x.history.length)
   ||new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('watch-data');
 return rows
}
const sameListing=(a,b)=>a.home===b.home&&Number(a.area)===Number(b.area)&&a.unit===b.unit&&a.url===b.url;
function showWatchConflict(f,x){
 const latest=x.history.at(-1),review=f.querySelector('[data-wt-review]');
 const same=!x.closed&&latest.price===val(f,'p')&&(x.goal||0)===val(f,'g');
 const goalChanged=(F.cur.goal||0)!==(x.goal||0);
 const title=x.closed?'추적이 중지됐어요':same?'이미 같은 금액이 기록됐어요':'저장된 기록이 바뀌었어요';
 const hint=same?'같은 호가와 목표가를 다시 저장하지 않았어요.':goalChanged?'입력한 호가는 유지하고 목표가만 최신 값으로 바꿉니다.':'입력한 금액은 그대로예요. 저장하려면 최신 기록을 확인해 주세요.';
 f.elements.ok.checked=false;
 f.querySelector('[data-wt-msg]').textContent='';
 f.querySelector('.wt-go').hidden=true;
 review.innerHTML=`<b>${title}</b><span>최근 호가 ${won(latest.price)} · 목표가 ${x.goal?won(x.goal):'없음'}</span>
  <span>${hint}</span><button type="button" data-wt-resolve>${same?'기록 확인하고 닫기':goalChanged?'최신 목표가 불러오기':'최신 기록 확인하기'}</button>`;
 review.hidden=false;
 review.querySelector('button').onclick=()=>{
  if(same){dlg.close();redraw();return}
  F.cur=x;
  if(goalChanged)setVal(f,'g',x.goal);
  f.elements.ok.checked=false;
  f.querySelector('.wt-who small').textContent='전용 '+x.area+'㎡('+x.unit+') · 직전 '+won(latest.price);
  f.querySelector('[data-wt-goal]').textContent=goalChanged?'최신 기록에서 가져온 값 · 수정 가능':'이 기록에만 적용';
  preview(f);
  review.hidden=true;
  const go=f.querySelector('.wt-go');
  go.hidden=false;go.textContent=x.closed?'추적 재개하고 호가 기록':'호가 기록하기';
  f.querySelector('[data-wt-msg]').textContent=x.closed?'원문을 확인한 뒤 저장하면 추적이 다시 시작돼요.':'목표가와 원문을 확인한 뒤 저장해 주세요.';
  f.elements.ok.focus()
 };
 review.focus()
}
dlg.addEventListener('submit',async e=>{
 e.preventDefault();
 const f=e.target,msg=f.querySelector('[data-wt-msg]'),form=F;
 if(!msg||!form||form.saving||!f.querySelector('[data-wt-review]').hidden)return;
 const say=m=>{msg.textContent=m;msg.scrollIntoView({block:'nearest'})};
 const write=()=>{
  if(!dlg.open||F!==form||!f.isConnected)return;
  if(!window.hcOwnsDevice?.())return say('로그인 상태를 확인할 수 없어 저장하지 않았어요.');
  const c=form.cur,home=form.home,all=readWatchForEdit();
  const p=val(f,'p'),g=val(f,'g');
  if(Number.isNaN(p)||Number.isNaN(g))return say('억과 만원 칸에는 0부터 9999까지의 숫자만 입력해 주세요.');
  if(!(p>0))return say('지금 본 매매 호가를 입력해 주세요.');
  if(!f.elements.ok.checked)return say('원문에서 직접 확인했는지 표시해 주세요.');
  let x;
  if(c){
   x=all.find(v=>v.id===c.id);
   if(!x||!sameListing(c,x))return say('같은 매물을 찾지 못해 저장하지 않았어요. 목록을 다시 확인해 주세요.');
   if(JSON.stringify(c)!==JSON.stringify(x))return showWatchConflict(f,x)
  }
  else{
   const rawUrl=f.elements.url.value.trim(),url=rawUrl?safeListing(rawUrl):'',unit=f.elements.unit.value.trim(),area=Number(f.elements.area.value);
   if(rawUrl&&!url)return say('네이버·KB 매물 상세 주소를 확인하거나 주소를 비워 주세요.');
   if(!unit)return say('매물 구분을 입력해 주세요. 나중에 같은 매물인지 알아볼 수 있어야 해요.');
   if(!knownArea(home,area))return say('단지 실거래에 있는 전용면적을 정확하게 입력해 주세요.');
   const id=listingIdentity(url);
   if(url&&all.some(v=>safeListing(v.url)===url||id&&id===listingIdentity(v.url)))return say('이미 기록한 매물이에요. 목록에서 ‘호가 다시 기록’을 눌러 주세요.');
   if(!url&&all.some(v=>v.home===home.id&&Number(v.area)===area&&v.unit===unit))return say('같은 이름으로 기록한 매물이 있어요. 목록에서 ‘호가 다시 기록’을 눌러 주세요.');
   x={id:(crypto.randomUUID?crypto.randomUUID():'w'+Date.now()+Math.random().toString(36).slice(2)),home:home.id,name:(home.rg?home.rg+' ':'')+home.n,area,unit,url,history:[]};
   all.push(x);
  }
  x.closed=false;x.goal=g||0;x.history.push({price:p,at:Date.now(),goal:x.goal});
  if(!save(all)||localStorage.getItem(KEY)!==JSON.stringify(all))return say('저장을 확인하지 못했어요. 입력값을 유지했으니 다시 시도해 주세요.');
  dlg.close();redraw();toast('호가 '+won(p)+'원을 기록했어요');
 };
 form.saving=true;
 try{
  // 두 탭이 동시에 제출해도 잠금 안에서 매번 새 목록을 읽는다.
  if(navigator.locks?.request)await navigator.locks.request(KEY,{ifAvailable:true},lock=>{
   if(lock)write();
   else if(F===form&&dlg.open)say('다른 창에서 저장 중이에요. 잠시 후 다시 눌러 주세요.')
  });
  else write()
 }catch{say('기록을 확인하지 못했어요. 입력한 내용은 이 창에 남아 있어요.')}
 finally{form.saving=false}
});

/* ── 목록 단추 ── */
document.addEventListener('click',async e=>{
 const b=e.target.closest&&e.target.closest('[data-wt-add],[data-wt-re],[data-wt-undo],[data-wt-stop],[data-wt-del]');if(!b)return;
 const d=b.dataset;
 if('wtAdd' in d){openForm(d.wtAdd?homeOf(d.wtAdd):null,null);return}
 if(d.wtRe){
  const x=load().find(x=>x.id===d.wtRe);
  if(x)openForm(homeOf(x.home),x);
  return
 }
 await manageHistory(b,d.wtUndo||d.wtStop||d.wtDel)
});

window.WATCH_T={won,readQuote,safeListing,listingIdentity,watchStats,dailyCuts,watchMapHomes,load};
})();

