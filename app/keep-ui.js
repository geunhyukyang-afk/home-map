/* 추억 지키기 화면. 마이의 한 칸에 놓인다. 하는 일은 keep.js가 하고, 여기서는 보이고 누르는 것만 맡는다. */
(function(root){
'use strict';
const K=root.HcKeep,esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),n=x=>Number(x).toLocaleString('ko-KR');
const css='#keepBox#keepBox#keepBox{display:grid;gap:12px;padding:4px 20px 16px;word-break:keep-all}#keepBox#keepBox#keepBox p.kpBig{margin:0;color:var(--ink,#191f28);font-size:18px;line-height:1.45;font-weight:700}#keepBox#keepBox#keepBox p{margin:0;font-size:15px;line-height:1.5;color:var(--sub,#5b6470)}#keepBox#keepBox#keepBox .kpGo{width:100%;margin:0;padding:0 16px;text-align:center;min-height:52px;border:0;border-radius:12px;background:var(--blue,#3182f6);color:#fff;font:inherit;font-size:16px;font-weight:700}#keepBox#keepBox#keepBox .kpGo:disabled{opacity:.6}#keepBox#keepBox#keepBox .kpSub{display:flex;flex-wrap:wrap;gap:4px 20px}#keepBox#keepBox#keepBox .kpSub button,#keepBox#keepBox#keepBox .kpSub label{display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:none;color:var(--ink,#191f28);font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}#keepBox#keepBox#keepBox .kpSub input{position:absolute;width:1px;height:1px;opacity:0}#keepBox#keepBox#keepBox .kpSub label:focus-within{outline:2px solid var(--blue,#3182f6)}#keepBox#keepBox#keepBox .kpBin{list-style:none;margin:0;padding:0}#keepBox#keepBox#keepBox .kpBin li{display:flex;align-items:center;gap:12px;min-height:56px;border-top:1px solid var(--line,#e8ebee)}#keepBox#keepBox#keepBox .kpBin span{flex:1;min-width:0;font-size:15px}#keepBox#keepBox#keepBox .kpBin b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#keepBox#keepBox#keepBox .kpBin small{color:var(--sub,#5b6470);font-size:13px}#keepBox#keepBox#keepBox .kpBin button{width:auto;margin:0;padding:0;min-height:44px;border:0;background:none;color:var(--blue,#3182f6);font:inherit;font-size:15px;font-weight:700}';
// at(): 지금 계정과 공간. {uid,cid,members}. 바뀌면 하던 일이 멈춘다.
// 화면을 만지는 동안에는 쉬고, 손을 뗀 뒤 한가할 때 한 장씩 한다. 계속 만지고 있어도 8초에 한 장은 한다.
let touched=0;for(const k of ['pointerdown','pointermove','touchmove','wheel','scroll','keydown'])root.addEventListener?.(k,()=>{touched=Date.now()},{capture:true,passive:true});
const wait=ms=>new Promise(go=>setTimeout(go,ms));
async function rest(){
  const t=Date.now();
  while(Date.now()-t<8000&&(Date.now()-touched<1500||document.visibilityState==='hidden'))await wait(300);
  await new Promise(go=>root.requestIdleCallback?root.requestIdleCallback(go,{timeout:2000}):setTimeout(go,120))
}
function make({fdb,at,name,toast,ask,pull,redraw=()=>{},device=true}){
  const S={busy:'',file:null,bin:null,open:false,left:null,count:null,lost:[],err:''};let mir=null,key='',job=null,undo='';
  const same=x=>{const a=at();return !!a&&a.uid===x.uid&&a.cid===x.cid};
  const box=()=>{const a=at();if(!a||!device||!root.indexedDB)return null;const k=a.uid+'/'+a.cid;if(k!==key){key=k;mir=K.copy(k)}return mir};
  const draw=()=>{const e=document.getElementById('keepBox');if(e)e.outerHTML=html();redraw()};
  const say=t=>{S.busy=t;const e=document.querySelector('#keepBox .kpGo');if(e&&t)e.textContent=t;else draw()};
  function html(){
    const c=S.count,lost=S.lost.length;
    const big=lost?'서버에서 사라진 기록이 '+n(lost)+'개 있어요':!c||S.left==null?'사진과 글을 이 휴대전화에도 두고 있어요':S.left?'사진 '+n(S.left)+'장은 아직 서버에만 있어요':c.pics?'사진 '+n(c.pics)+'장이 서버와 이 휴대전화에 있어요':'올린 사진이 아직 없어요';
    const sub=lost?'이 휴대전화에 남은 것으로 되살릴 수 있어요.':S.left?'앱을 열 때마다 저절로 더 받아 둬요.':'앱을 지워도 남게 파일로도 받아 두세요.';
    const go=S.file?['save','휴대전화에 저장하기']:lost?['heal','되살리기']:['make','사진과 글 모두 받기'];
    return '<section id="keepBox" class="kp" aria-busy="'+!!S.busy+'"><style>'+css+'</style><p class="kpBig">'+(S.file?'사진 '+n(S.file.pics)+'장과 글이 준비됐어요':big)+'</p>'+
      '<p>'+(S.file?(S.file.lost?'서버에 없는 사진 '+n(S.file.lost)+'장은 빠졌어요.':'가보니가 없어도 열리는 사진과 글이에요.'):sub)+'</p>'+
      (S.err?'<p role="alert" style="color:var(--red,#d6313d)">'+esc(S.err)+'</p>':'')+
      '<button type="button" class="kpGo" data-keep="'+go[0]+'"'+(S.busy?' disabled':'')+'>'+esc(S.busy||go[1])+'</button>'+
      '<div class="kpSub"><button type="button" data-keep="bin" aria-expanded="'+S.open+'">지운 기록</button><label>받은 파일로 되살리기<input type="file" id="keepFile" accept=".zip,application/zip"></label></div>'+
      (S.open?S.bin?.length?'<ul class="kpBin">'+S.bin.map(x=>'<li><span><b>'+esc(x.note.text||x.note.alias||x.note.hn||'사진 '+(x.pics||[]).length+'장')+'</b><small>'+(x.pics?.length?'사진 '+n(x.pics.length)+'장 · ':'')+x.left+'일 뒤 지워져요</small></span><button type="button" data-keep="back" data-id="'+esc(x.id)+'">되돌리기</button></li>').join('')+'</ul>':'<p>'+(S.bin?'지운 기록이 없어요.':'불러오는 중이에요.')+'</p>':'')+'</section>'
  }
  const why=e=>e?.message==='file'?'가보니에서 받은 추억 파일이 아니에요.':e?.message==='huge'?'한 파일에 담기에는 너무 많아요.':e?.code==='resource-exhausted'?'오늘 쓸 수 있는 양이 다 찼어요. 내일 다시 눌러 주세요.':e?.message==='session'?'계정이 바뀌어 멈췄어요.':'끝내지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.';
  async function work(first,f){if(S.busy)return;const a=at();if(!a)return;S.err='';S.busy=first;draw();try{await f(a,()=>same(a))}catch(e){S.err=why(e)}finally{S.busy='';draw()}}
  // 앱을 연 뒤 한가할 때 조용히 한 번. 자료를 아끼는 설정이면 사진은 받지 않는다.
  // 다 받아 둔 휴대전화는 여섯 시간에 한 번만 서버에 묻는다. 무료 조회 횟수는 모두가 함께 쓴다.
  function sync(now){
    const a=at(),m=box();if(!a||!m||job)return job;
    job=(async()=>{try{
      const last=+localStorage.getItem('hc-keep-at')||0;if(!now&&Date.now()-last<216e5){S.left=0;S.count=await m.count();return}
      root.navigator?.storage?.persist?.().catch?.(()=>{});
      const r=await m.sync(fdb,{...a,alive:()=>same(a),rest,...(pull?{pull}:{}),max:root.navigator?.connection?.saveData?0:40});S.left=r.left;S.lost=r.lost;S.count=await m.count();
      if(!r.left&&!r.lost.length)localStorage.setItem('hc-keep-at',Date.now());else localStorage.removeItem('hc-keep-at');
      await K.sweep(fdb,a.uid)
    }catch{}finally{job=null;draw()}})();return job
  }
  const bin=async()=>{const a=at();if(!a)return;try{S.bin=await K.binList(fdb,a.uid)}catch(e){S.err=why(e)}draw()};
  const back=id=>work('되돌리는 중',async(a,alive)=>{const ok=await K.unbin(fdb,a.uid,a.cid,id,{alive});toast(ok?'기록을 되돌렸어요':'이미 없는 기록이에요');if(S.open)S.bin=await K.binList(fdb,a.uid)});
  // 지우기: 먼저 휴지통에 담는다. 담지 못하면 되돌릴 수 없다고 말하고 다시 묻는다. false면 지우지 않는다.
  async function before(id){
    const a=at();if(!a)return false;undo='';
    try{if(await K.bin(fdb,a.uid,a.cid,id,{alive:()=>same(a)}))undo=id;return true}
    catch(e){if(e?.message==='session')return false;return !!await ask('지금은 되돌릴 수 있게 담아 두지 못했어요.\n지우면 되돌릴 수 없어요. 그래도 지울까요?','삭제')}
  }
  function after(id){box()?.del(id).catch(()=>{});if(undo===id)toast('지웠어요',['되돌리기','data-keep="undo"']);else toast('지웠어요');if(S.open)bin()}
  const make1=()=>work('받는 중',async(a,alive)=>{S.file=await K.make(fdb,{...a,name,alive,local:p=>box()?.pic(p),step:(i,all)=>say('받는 중 '+n(i)+'/'+n(all))})});
  async function save(){
    const f=S.file;if(!f)return;
    const nav=root.navigator,x=new File([f.blob],f.name,{type:'application/zip'});
    // 아이폰은 나누기 창에서 "파일에 저장"을 고르는 쪽이 확실하다.
    if(/iPhone|iPad|iPod/.test(nav.userAgent)&&nav.canShare?.({files:[x]})){try{await nav.share({files:[x]})}catch(e){if(e.name==='AbortError')return;S.err='저장하지 못했어요. 다시 눌러 주세요.';draw();return}}
    else{const l=document.createElement('a');l.href=URL.createObjectURL(f.blob);l.download=f.name;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(l.href),60000)}
    S.file=null;draw();toast('파일로 받았어요')
  }
  const fromFile=f=>S.busy?toast('하던 일이 끝나면 다시 눌러 주세요'):work('파일 여는 중',async(a,alive)=>{
    const z=await K.open(f);if(!z.notes.length){toast('파일에 기록이 없어요');return}
    if(!await ask('기록 '+n(z.notes.length)+'개, 사진 '+n(z.pics)+'장이 있어요.\n서버에 없는 내 기록만 다시 올려요. 전에 지운 것도 돌아와요.','되살리기')||!alive())return;
    const r=await K.restore(fdb,{uid:a.uid,cid:a.cid,alive,step:(i,all)=>say('되살리는 중 '+n(i)+'/'+n(all))},z);
    toast(r.notes||r.pics?'기록 '+n(r.notes)+'개, 사진 '+n(r.pics)+'장을 되살렸어요':'모두 서버에 그대로 있어요');
    if(r.lost)S.err='파일에도 없는 사진이 '+n(r.lost)+'장 있어요.';else if(r.other&&(r.notes||r.pics))S.err='상대가 쓴 '+n(r.other)+'개는 상대가 이 파일로 되살릴 수 있어요.'
  });
  const heal=()=>work('되살리는 중',async(a,alive)=>{const r=await box().heal(fdb,{uid:a.uid,cid:a.cid,alive},S.lost);S.lost=[];toast('기록 '+n(r.notes)+'개, 사진 '+n(r.pics)+'장을 되살렸어요')}).then(()=>sync(true));
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-keep]');if(!b)return;const k=b.dataset.keep;
    if(k==='make')make1();else if(k==='save')save();else if(k==='heal')heal();else if(k==='bin'){S.open=!S.open;draw();if(S.open)bin()}else if(k==='back')back(b.dataset.id);else if(k==='undo'&&undo){const id=undo;undo='';back(id)}});
  document.addEventListener('change',e=>{if(e.target.id!=='keepFile')return;const f=e.target.files[0];e.target.value='';if(f)fromFile(f)});
  return {html,sync,before,after,pic:async p=>await box()?.pic(p)||'',forget:async()=>{const m=box();if(m)await m.forget();mir=null;key=''}}
}
root.HcKeepUi={make};
})(window);
