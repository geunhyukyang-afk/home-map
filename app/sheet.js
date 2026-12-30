// 뜨는 창의 움직임을 한곳에서 맞춘다. 뒤로 가기는 그 창만 닫고(core.js의 browseTrail이 top()을 본다), 아래로 밀면 닫히거나 접히고, 창이 열린 동안 뒤 화면은 움직이지 않는다.
// 창의 내용과 모양은 건드리지 않는다. 닫을 때는 언제나 그 창의 닫기 단추나 닫기 물음(cancel)을 거치므로, 적던 것이 있으면 그 창이 먼저 묻는다.
(root=>{
 // [창, 닫는 단추, 종류] m: 열린 동안 바깥을 막는다 · s: 지도와 함께 쓰는 작은 카드 · b: 뒤로 가기만
 const FLOAT=[['#npn:not([hidden])','','b','X_nbClose'],['.rhCatMore','[data-rhcatshut]','m'],['.mmPanel','[data-mm=shut]','m'],['.arCard','[data-ar=shut]','s'],['.recCard','[data-rhcardx]','s'],['.mapPreview:not([hidden])','[data-mpx]','s'],['body.wkOn .wkBar','[data-wkx]','b'],['.rhNearMap:not(.noLL) #rhSheet[data-stop=full]','','b','X_sheetLower'],['body.mapView.mapListBig .mapResults.mSheet>.mapSheet','','b','X_listLower']];
 // 손을 뗀 자리에서 닫을지: 충분히 내렸거나, 조금이라도 빠르게 밀어 내렸을 때.
 const gone=(y,v,h)=>y>Math.min(120,h*.3)||v>.5&&y>24;
 // 아래에 붙은 창만 밀어 닫는다. 화면을 다 덮는 창과 가운데 뜨는 창은 실수로 닫히지 않게 뒤로 가기와 닫기 단추만 쓴다.
 const low=(r,H)=>r.bottom>=H-2&&r.top>=20;
 if(typeof module!=='undefined'){module.exports={FLOAT,gone,low};return}
 const D=root.document,seen=e=>!!e&&e.getClientRects().length>0;
 const shutFloat=f=>{const e=D.querySelector(f[0]);if(!e)return;if(f[1])e.querySelector(f[1])?.click();else root[f[3]]?.()};
 const float=()=>FLOAT.find(f=>seen(D.querySelector(f[0])))||null;
 // browseTrail이 뒤로 가기 한 칸을 만들 때 쓴다.
 const top=()=>{const f=float();return f?{key:f[0],node:{get open(){return seen(D.querySelector(f[0]))}},shut:()=>shutFloat(f)}:null};
 root.Sheets={top};

 const Y=/auto|scroll/,HARD='.amv,#amgl,#unitMap,#matchMap,.maplibregl-map,.goMap,canvas,select,textarea,input[type=range],[data-noswipe],[data-dehan],.cpG';
 // 손가락이 dir쪽(아래 1, 위 -1)으로 갈 때 이 창 안에 아직 넘길 것이 남아 있는지.
 const canY=(t,box,dir)=>{for(let e=t;e;e=e.parentElement){if(e.scrollHeight>e.clientHeight+1&&Y.test(getComputedStyle(e).overflowY)&&(dir>0?e.scrollTop>0:e.scrollTop+e.clientHeight<e.scrollHeight-1))return true;if(e===box)break}return false};
 const canX=(t,box)=>{for(let e=t;e;e=e.parentElement){if(e.scrollWidth>e.clientWidth+1&&Y.test(getComputedStyle(e).overflowX))return true;if(e===box)break}return false};
 // 글을 적는 중인 창은 머리 쪽을 잡았을 때만 밀어 닫는다.
 const typed=e=>[...e.querySelectorAll('textarea,input:not([type]),input[type=text],input[type=search],input[type=number],input[type=tel],input[type=url],input[type=date]')].some(i=>i.value!==i.defaultValue&&i.value);
 function find(t){
  const d=t.closest?.('dialog[open]');if(d)return {el:d,lock:true,shut:()=>{if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close()}};
  const f=float();if(f&&f[2]!=='b'){const el=D.querySelector(f[0]);if(el.contains(t)||f[2]==='m'&&!t.closest?.('nav'))return {el,lock:true,card:true,shut:()=>shutFloat(f)}}
  // 데이트 지도의 목록: 맨 위에서 아래로 밀면 한 단계 접힌다. 손잡이 줄은 core.js가 따로 끈다.
  const s=t.closest?.('.rhNearMap:not(.noLL) #rhSheet');if(s&&s.dataset.stop!=='min'&&!t.closest('.rhHandle,.rhNearHead,.rhDetH'))return {el:s,step:true,low:'X_sheetLower'};
  const m=t.closest?.('body.mapView.mapListBig .mapResults.mSheet>.mapSheet');if(m&&!t.closest('.sheetTop'))return {el:m,step:true,low:'X_listLower',tf:parseFloat(/translateY\(([\d.]+)/.exec(m.style.transform)?.[1])||0,was:m.style.transform};
  return null
 }
 let g=null;
 const put=(e,y,ms)=>{e.style.transition=ms?'transform '+ms+'ms cubic-bezier(.2,.8,.2,1)':'none';e.style.transform=y==null?'':'translate3d(0,'+y+'px,0)'};
 const clean=e=>{e.style.transition='';e.style.transform=''};
 addEventListener('touchstart',e=>{
  if(g?.busy)return;const p=e.touches[0];if(e.touches.length!==1){if(g?.mode===1)back();g=null;return}
  const b=(window.visualViewport?.scale||1)>1.02?null:find(e.target);if(!b){g=null;return}
  const r=b.el.getBoundingClientRect(),x=p.clientX,y=p.clientY;
  g={...b,t:e.target,x,y,r,mode:0,py:y,pt:e.timeStamp,v:0,inn:x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
 },{capture:true,passive:true});
 addEventListener('touchmove',e=>{
  const a=g;if(!a||a.busy)return;if(e.touches.length!==1){if(a.mode===1)back();g=null;return}
  const p=e.touches[0],dx=p.clientX-a.x,dy=p.clientY-a.y;
  if(!a.mode){
   if(!dx&&!dy)return;
   const down=dy>0,side=Math.abs(dx)>Math.abs(dy);
   // 1 창을 끈다 · 2 창 안을 넘긴다(브라우저에 맡긴다) · 3 아무것도 움직이지 않는다
   if(a.inn&&a.t.closest?.(HARD))a.mode=2;
   else if(!a.inn)a.mode=3;
   else if(side)a.mode=canX(a.t,a.el)||a.step?2:3;
   else if(canY(a.t,a.el,down?1:-1))a.mode=2;
   else if(a.step)a.mode=down?1:2;
   else if(down&&(a.card||low(a.r,innerHeight))&&!(typed(a.el)&&a.y>a.r.top+56))a.mode=1;
   else a.mode=3;
   if(a.mode===1&&a.step)a.top=a.el.offsetTop
  }
  if(a.mode===2)return;
  if(e.cancelable)e.preventDefault();
  if(a.mode!==1)return;
  if(e.timeStamp>a.pt){a.v=(p.clientY-a.py)/(e.timeStamp-a.pt);a.py=p.clientY;a.pt=e.timeStamp}
  a.d=Math.max(0,dy);
  if(a.step){a.el.style.transition='none';if(a.was!=null)a.el.style.transform='translateY('+(a.tf+a.d)+'px)';else a.el.style.top=a.top+a.d+'px'}else put(a.el,a.d,0)
 },{capture:true,passive:false});
 const unstep=a=>{a.el.style.transition='';if(a.was!=null)a.el.style.transform=a.was;else a.el.style.top=''};
 function back(){const a=g;if(!a)return;if(a.step){unstep(a);g=null;return}a.busy=true;put(a.el,0,180);setTimeout(()=>{clean(a.el);g=null},190)}
 const end=e=>{
  const a=g;if(!a||a.busy)return;if(a.mode!==1){g=null;return}
  if(e.timeStamp-a.pt>80)a.v=0;
  const go=e.type==='touchend'&&gone(a.d||0,a.v,a.r.height);
  if(!go){back();return}
  if(a.step){unstep(a);g=null;root[a.low]?.();return}
  a.busy=true;put(a.el,a.r.height+90,170);setTimeout(()=>{try{a.shut()}finally{clean(a.el);g=null}},170)
 };
 // 밀어서 접거나 편 것은 누름(click)이 없어, 손을 뗀 뒤에 뒤로 가기 칸을 맞춘다.
 addEventListener('touchend',()=>setTimeout(()=>root.X_backSync?.(),260),{capture:true,passive:true});
 addEventListener('touchend',end,{capture:true,passive:true});addEventListener('touchcancel',end,{capture:true,passive:true});
 // 바깥을 막는 창이 떠 있으면 바깥을 만져도 지도와 목록이 움직이지 않고, 누르면 그 창만 닫힌다. 아래 메뉴는 그대로 눌린다.
 const outside=t=>{if(!t?.closest||D.querySelector('dialog[open]'))return null;const f=float();return f?.[2]==='m'&&!D.querySelector(f[0]).contains(t)&&!t.closest('nav')?f:null};
 for(const n of ['touchstart','pointerdown','mousedown','wheel','dblclick'])addEventListener(n,e=>{if(outside(e.target)){e.stopPropagation();if(n==='wheel')e.preventDefault()}},{capture:true,passive:n==='touchstart'});
 addEventListener('click',e=>{const f=outside(e.target);if(f){e.stopPropagation();e.preventDefault();shutFloat(f)}},true);
})(typeof window==='undefined'?globalThis:window);
