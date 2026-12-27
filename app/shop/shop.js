(()=>{
'use strict';
const I=window.ShopInfo,$=id=>document.getElementById(id),main=$('main'),esc=I.esc,TRIAL=!I.ON;
const UA=navigator.userAgent,INAPP=/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|BAND\/|; wv\)/i.test(UA);
let auth=null,db=null,me='',api=null,shops=[],D=null,step='',busy=false,asked=0;
const timed=(p,ms=25000)=>{let t;return Promise.race([p,new Promise((_,no)=>{t=setTimeout(()=>no(Error('timeout')),ms)})]).finally(()=>clearTimeout(t))};
let toastT;const toast=t=>{$('toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').textContent='',3500)};
document.head.append(Object.assign(document.createElement('style'),{textContent:I.CSS}));

// ── 체험: 서버 대신 이 창에만 둔다. 창을 닫으면 사라진다.
function demo(){let R=[];return{
  list:async()=>I.group(R,new Map()),pics:async r=>r._p||[],drop:async r=>{R=R.filter(x=>x!==r)},
  send:async(s,{info,pics})=>{R=R.filter(r=>r.pid!==s.id);R.push({id:'demo',pid:s.id,name:s.name,addr:s.addr,at:Date.now(),st:'wait',info:I.clean(info),_p:pics,pics:pics.length})}}}

// ── 쓰던 내용은 이 휴대전화에만 둔다. 등록번호와 등록증 사진은 두지 않는다.
const KEY=()=>'shop-draft-'+me;
const keep=()=>{if(TRIAL||!D||D.edit)return;try{localStorage.setItem(KEY(),JSON.stringify({shop:D.shop,info:D.info}))}catch{}};
const kept=()=>{if(TRIAL)return null;try{const v=JSON.parse(localStorage.getItem(KEY())||'null');return v&&I.PID.test(v.shop?.id||'')?v:null}catch{return null}};
const forget=()=>{try{localStorage.removeItem(KEY())}catch{}};
const blank=()=>({type:'etc',reg:'',say:'',open:'',close:'',off:[],rest:'',menu:[{n:'',p:''}],tel:'',link:'',park:''});
const forForm=i=>{const c={...blank(),...I.clean(i)};if(!c.menu.length)c.menu=[{n:'',p:''}];return c};

// ── 화면 넘기기. 휴대전화의 뒤로 단추로도 한 단계씩 돌아간다.
const PREV={find:'home',form:'find',proof:'form'};
function go(s,push=true){
  step=s;if(push)history.pushState({s},'');else history.replaceState({s},'');
  const back=s==='form'&&D?.edit?'home':PREV[s];$('back').hidden=!back;
  $('app').hidden=!!back;$('top').textContent=back?'가게 등록':'가보니 사장님';if(back&&D?.edit)$('top').textContent='가게 정보 수정';
  draw[s]();scrollTo(0,0);main.focus({preventScroll:true})
}
addEventListener('popstate',e=>{
  if(busy){history.pushState({s:step},'');return}
  let s=e.state?.s||'home';if(!me)s='login';else if(!draw[s]||s==='login'||['form','proof'].includes(s)&&!D?.shop)s='home';go(s,false)
});
$('back').onclick=()=>{if(!busy)go(step==='form'&&D?.edit?'home':PREV[step])};

const draw={
  login(){
    main.innerHTML='<h1>우리 가게를<br>데이트 코스에 올려요</h1><p>영업시간, 메뉴, 사진을 직접 등록해요. 무료예요.</p>'+
      (INAPP?'<p class="hint" style="margin-top:28px">이 앱 안에서는 구글 로그인이 막혀 있어요. 주소를 복사해 크롬이나 사파리에서 열어 주세요.</p><button type="button" class="go" data-a="copy">주소 복사</button>':
      '<button type="button" class="'+(TRIAL?'go':'line')+'" data-a="login" style="margin-top:28px">'+(TRIAL?'체험 시작':G+'구글로 로그인')+'</button>')+'<p class="err" id="err" role="alert"></p>'
  },
  wait(){main.innerHTML='<p role="status">불러오는 중</p>'},
  fail(){main.innerHTML='<h1>불러오지 못했어요</h1><p>인터넷 연결을 확인해 주세요.</p><button type="button" class="go" data-a="reload">다시 시도</button>'},
  home(){
    const d=kept(),NAME={wait:'확인 중',back:'다시 보내 주세요',off:'내리는 중',live:'앱에 보이는 중'};
    main.innerHTML=(shops.length?'<h1>내 가게</h1>':'<h1>우리 가게를 등록해요</h1><p>사장님 확인이 끝나면 앱에 보여요.</p>')+
      shops.map((s,i)=>'<article class="card"><span class="st '+s.st+'">'+NAME[s.st]+'</span><br><b>'+esc(s.name)+'</b><p>'+esc(s.addr)+'</p>'+
        (s.st==='wait'&&s.live?'<p>확인이 끝날 때까지 전에 올린 정보가 보여요.</p>':'')+(s.st==='back'?'<p class="why">'+esc(s.last.reply||'가게 정보를 다시 확인해 주세요.')+'</p>':'')+
        '<div class="bar">'+(s.st==='off'?'<button type="button" data-a="undo" data-i="'+i+'">내리기 취소</button>':'<button type="button" class="'+(s.st==='back'?'pri':'')+'" data-a="edit" data-i="'+i+'">'+(s.st==='back'?'수정하고 다시 보내기':'수정')+'</button>'+
          (s.live?'<button type="button" data-a="off" data-i="'+i+'">앱에서 내리기</button>':'<button type="button" data-a="undo" data-i="'+i+'">등록 취소</button>'))+'</div></article>').join('')+
      (d?'<button type="button" class="go" data-a="resume">'+esc(d.shop.name)+' 이어서 쓰기</button><button type="button" class="line" data-a="new">다른 가게 검색</button>':
        '<button type="button" class="'+(shops.length?'line':'go')+'" data-a="new">'+(shops.length?'가게 추가':'가게 검색')+'</button>')+
      (TRIAL?'':'<button type="button" class="text" data-a="out">다른 계정으로 로그인</button>')
  },
  find(){
    main.innerHTML='<h1>가게 이름을 검색해 주세요</h1><form id="ff" role="search"><input id="q" aria-label="가게 이름" style="margin-top:20px" type="search" enterkeyhint="search" autocomplete="off" placeholder="예: 성수동 가게 이름" maxlength="40"></form><div id="found" class="rows" aria-live="polite" style="margin-top:12px"></div>';
    let t;$('q').oninput=()=>{clearTimeout(t);t=setTimeout(find,350)};$('ff').onsubmit=e=>{e.preventDefault();clearTimeout(t);find()};$('q').focus({preventScroll:true})
  },
  form(){
    const v=D.info,T=I.TYPES[v.type],home=v.type==='home',chip=(a,k,t,on)=>'<button type="button" data-a="'+a+'" data-k="'+k+'" aria-pressed="'+on+'">'+t+'</button>';
    main.innerHTML='<div class="at"><h1>'+esc(D.shop.name)+'</h1><p>'+esc(D.shop.addr)+'</p></div>'+
      '<p class="lab">업종</p><div class="chips">'+Object.entries(I.TYPES).map(([k,t])=>chip('type',k,t.name,v.type===k)).join('')+'</div>'+
      (home?'<label for="reg">중개사무소 등록번호</label><input id="reg" maxlength="30" autocomplete="off" value="'+esc(v.reg)+'"><p class="hint">손님에게도 보여요.</p>':'')+
      '<p class="lab">영업시간</p><div class="two"><input type="time" id="open" aria-label="여는 시각" value="'+esc(v.open)+'"><span>~</span><input type="time" id="close" aria-label="닫는 시각" value="'+esc(v.close)+'"></div>'+
      '<p class="lab">쉬는 날</p><div class="chips days">'+I.DAYS.map(d=>chip('day',d,d,v.off!=='none'&&v.off.includes(d))).join('')+chip('day','none','없음',v.off==='none')+'</div>'+
      (home?'':'<p class="lab">대표 '+T.item+'</p><div id="menus">'+v.menu.map((m,i)=>'<div class="menu"><input id="menu'+i+'" data-m="n" data-i="'+i+'" maxlength="30" placeholder="'+T.item+'" aria-label="'+T.item+' '+(i+1)+' 이름" value="'+esc(m.n)+'"><input data-m="p" data-i="'+i+'" inputmode="numeric" maxlength="11" placeholder="가격(원)" aria-label="'+T.item+' '+(i+1)+' 가격" value="'+(+m.p>0?(+m.p).toLocaleString('ko-KR'):'')+'"><button type="button" data-a="unmenu" data-k="'+i+'" aria-label="'+T.item+' '+(i+1)+' 삭제">×</button></div>').join('')+'</div>'+
      (v.menu.length<I.MENUS?'<button type="button" class="add" data-a="menu">+ '+T.item+' 추가</button>':''))+
      '<p class="lab">사진 <small>'+D.pics.length+'/'+I.PICS+'</small></p><div class="pics">'+D.pics.map((p,i)=>'<div><img src="'+p+'" alt="가게 사진 '+(i+1)+'"><button type="button" data-a="unpic" data-k="'+i+'" aria-label="사진 '+(i+1)+' 삭제">×</button></div>').join('')+
      (D.pics.length<I.PICS?'<label class="pick">+ 추가<input type="file" id="pic" accept="image/*" multiple></label>':'')+'</div>'+
      (D.pics.length?'<label class="agree"><input type="checkbox" id="own"'+(D.own?' checked':'')+'><span>직접 찍었거나 사용을 허락받은 사진이고, 가보니 앱에 보여도 돼요.</span></label><p class="hint">손님 얼굴이 나온 사진은 빼 주세요.</p>':'')+
      '<label for="say">한 줄 소개</label><input id="say" maxlength="60" value="'+esc(v.say)+'">'+(home?'<p class="hint">매물은 여기에 적을 수 없어요.</p>':'')+
      '<details class="more"'+(D.more?' open':'')+'><summary>전화, 주차, '+(home?'홈페이지':'예약')+'</summary><label for="tel">가게 전화</label><input id="tel" type="tel" maxlength="20" value="'+esc(v.tel)+'">'+
      '<label for="rest">쉬는 시간</label><input id="rest" maxlength="30" placeholder="예: 15:00~17:00" value="'+esc(v.rest)+'">'+
      '<p class="lab">주차</p><div class="chips">'+chip('park','yes','가능',v.park==='yes')+chip('park','no','불가',v.park==='no')+'</div>'+
      '<label for="link">'+(home?'홈페이지':'예약')+' 주소</label><input id="link" type="url" inputmode="url" maxlength="300" placeholder="https://" value="'+esc(v.link)+'"></details>'+
      '<div class="look" id="look"></div><p class="err" id="err" role="alert"></p><button type="button" class="go" data-a="next">'+(proved()?'수정한 내용 보내기':'다음')+'</button>';
    look()
  },
  proof(){
    const need=I.TYPES[D.info.type].docs;D.docs||={};
    main.innerHTML='<h1>사장님인지 확인할게요</h1><p>확인이 끝나면 등록번호와 사진은 바로 지워요.</p>'+
      '<label for="bno">사업자등록번호</label><input id="bno" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="000-00-00000" value="'+esc(D.bno||'')+'">'+
      need.map(k=>'<p class="lab">'+I.DOCS[k]+' 사진</p><label class="pick proof">'+(D.docs[k]?'<img src="'+D.docs[k]+'" alt="고른 '+I.DOCS[k]+' 사진">':'<span>+ 사진 선택</span>')+'<input type="file" id="cert-'+k+'" data-doc="'+k+'" aria-label="'+I.DOCS[k]+' 사진 선택" accept="image/*"></label>').join('')+'<p class="hint">생년월일과 집 주소는 가리고 찍어 주세요.</p>'+
      '<label class="agree"><input type="checkbox" id="agree"'+(D.agree?' checked':'')+'><span>사업자등록번호와 '+need.map(k=>I.DOCS[k]).join(', ')+' 사진을 사장님 확인에만 쓰는 데 동의해요. 확인이 끝나면 지워요. 동의하지 않으면 가게를 등록할 수 없어요.</span></label><a class="text" style="display:flex;align-items:center;justify-content:center" href="../privacy.html" target="_blank" rel="noopener">개인정보 처리 안내</a>'+
      '<p class="err" id="err" role="alert"></p><button type="button" class="go" data-a="send">등록 신청</button>'
  },
  sent(){main.innerHTML='<h1>'+(TRIAL?'여기까지가 등록 신청이에요':'신청했어요')+'</h1><p>'+(TRIAL?'체험이라 보내지는 않았어요.':'사장님 확인이 끝나면 앱에 보여요. 진행은 이 화면에서 볼 수 있어요.')+'</p><button type="button" class="go" data-a="home">내 가게 보기</button>'}
};
const G='<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2.1 5.1-4.4 6.7v5.5h7.1C42.7 36.8 45 31.2 45 24.5z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.8-12.2-9H4.5v5.7C8.1 41.1 15.5 46 24 46z"/><path fill="#FBBC05" d="M11.8 28.3c-.4-1.3-.7-2.7-.7-4.3s.3-3 .7-4.3V14H4.5C3 17 2 20.4 2 24s1 7 2.5 10z"/><path fill="#EA4335" d="M24 10.7c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4.1 29.9 2 24 2 15.5 2 8.1 6.9 4.5 14l7.3 5.7c1.7-5.2 6.5-9 12.2-9z"/></svg>';
// 이미 확인받은 가게는 업종이 그대로면 서류를 다시 받지 않는다.
const proved=()=>!!D.live&&D.live===D.info.type;
const say=(t,id)=>{const e=$('err');if(e)e.textContent=t;document.querySelectorAll('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));const f=id&&$(id);if(f){f.closest('details')?.setAttribute('open','');f.setAttribute('aria-invalid','true');f.focus()}};
main.addEventListener('toggle',e=>{if(D&&e.target.className==='more')D.more=e.target.open},true);
function look(){
  const el=$('look');if(!el)return;const h=I.empty(I.clean(D.info),D.pics)?'':I.html({info:D.info,pics:D.pics,at:Date.now()});
  el.innerHTML=h?'<h2>손님에게 이렇게 보여요</h2>'+h:'';el.querySelectorAll('a').forEach(a=>{a.removeAttribute('href');a.removeAttribute('target')})
}

// ── 가게 찾기: 카카오 장소 검색. 고른 가게의 번호로 앱의 가게 창과 이어진다.
let kk=null,seq=0,hits=[];
const kakaoReady=()=>kk||=timed(new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&libraries=services&appkey='+encodeURIComponent(window.KAKAO_JS_KEY||'');s.onload=()=>{try{kakao.maps.load(()=>ok(kakao.maps.services))}catch(e){no(e)}};s.onerror=no;document.head.append(s)}),12000).catch(e=>{kk=null;throw e});
async function find(){
  const q=$('q').value.trim(),n=++seq,box=$('found');if(q.length<2){box.textContent='';return}
  box.innerHTML='<p class="hint">검색 중</p>';
  try{
    const sv=await kakaoReady(),L=await timed(new Promise((ok,no)=>new sv.Places().keywordSearch(q,(r,st)=>st===sv.Status.OK?ok(r):st===sv.Status.ZERO_RESULT?ok([]):no(Error('search')),{size:10})),12000);
    if(n!==seq||step!=='find')return;hits=L.filter(x=>I.PID.test(x.id));
    box.innerHTML=hits.map((x,i)=>'<button type="button" data-a="take" data-i="'+i+'"><b>'+esc(x.place_name)+'</b><small>'+esc(x.road_address_name||x.address_name)+'</small></button>').join('')||'<p class="hint">카카오맵에 있는 가게만 등록할 수 있어요. 동네 이름을 함께 적어 보세요.</p>'
  }catch{if(n===seq&&step==='find')box.innerHTML='<p class="err">검색하지 못했어요. 잠시 뒤 다시 검색해 주세요.</p>'}
}

async function shrink(file,edges,max){
  const u=URL.createObjectURL(file);
  try{
    const im=new Image();im.src=u;await im.decode();
    for(const e of edges){
      const k=Math.min(1,e/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
      for(const q of [.8,.65,.5]){const d=c.toDataURL('image/jpeg',q);if(d.length<=max)return d}
    }throw Error('big')
  }finally{URL.revokeObjectURL(u)}
}
main.addEventListener('change',async e=>{
  const t=e.target,d=D;
  if(t.id==='pic'){
    const F=[...t.files].slice(0,I.PICS-d.pics.length);let bad=0;t.disabled=true;
    for(const f of F)try{const p=await shrink(f,[1080,800,600],I.PICMAX);if(d.pics.length<I.PICS){d.pics.push(p);d.own=false}}catch{bad++}
    if(D===d&&step==='form')redraw();if(bad)toast('열지 못한 사진이 있어요. 다른 사진을 골라 주세요.')
  }
  if(t.dataset.doc&&t.files[0]){try{const p=await shrink(t.files[0],[1600,1200,900],I.PROOFMAX);if(D!==d)return;d.docs[t.dataset.doc]=p;if(step==='proof')redraw()}catch{toast('사진을 열지 못했어요. 다른 사진을 골라 주세요.')}}
  if(t.id==='agree')d.agree=t.checked;
  if(t.id==='own')d.own=t.checked
});
const redraw=()=>{const y=scrollY;draw[step]();scrollTo(0,y)};
main.addEventListener('input',e=>{
  const t=e.target;if(!D||step==='find')return;
  if(t.id==='bno'){const n=t.value.replace(/\D/g,'').slice(0,10);t.value=n.length>5?I.bnoText(n):n.length>3?n.slice(0,3)+'-'+n.slice(3):n;D.bno=t.value;return}
  if(step!=='form')return;
  if(t.dataset.m){const m=D.info.menu[+t.dataset.i];if(t.dataset.m==='p'){const n=t.value.replace(/\D/g,'').slice(0,8);m.p=n?+n:'';t.value=n?(+n).toLocaleString('ko-KR'):''}else m.n=t.value}
  else if(t.id in D.info)D.info[t.id]=t.value;
  t.removeAttribute('aria-invalid');$('err').textContent='';keep();look()
});

async function refresh(){
  const u=me,n=++asked;go('wait',false);
  try{const L=await timed(api.list());if(u!==me||n!==asked)return;shops=L;go('home',false)}catch{if(u===me&&n===asked)go('fail',false)}
}
async function run(b,f,bad){
  if(busy)return;busy=true;b.disabled=true;const old=b.textContent;b.textContent='보내는 중';
  try{await timed(f(),40000)}catch{if($('err'))say(bad);else toast(bad)}finally{busy=false;if(b.isConnected){b.disabled=false;b.textContent=old}}
}
const send=b=>run(b,async()=>{
  const u=me;await api.send(D.shop,{info:D.info,pics:D.pics,own:D.own,proof:proved()?null:{bno:I.bno(D.bno),docs:D.docs}});if(u!==me)return;
  if(!D.edit)forget();D=null;const L=await api.list().catch(()=>null);if(L)shops=L;go('sent',false)
},'보내지 못했어요. 연결을 확인하고 다시 눌러 주세요.');

main.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b||busy)return;const a=b.dataset.a,k=b.dataset.k,s=shops[+b.dataset.i];
  if(a==='login'){
    if(TRIAL){me='trial';api=demo();refresh();return}
    if(!auth){say('로그인을 준비하지 못했어요. 새로 고친 뒤 다시 눌러 주세요.');return}
    b.disabled=true;say('');
    try{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});await timed(auth.signInWithPopup(p),90000)}
    catch(x){if(!me)say(['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(x.code)?'로그인 창이 닫혔어요. 다시 눌러 주세요.':'로그인하지 못했어요. 크롬이나 사파리에서 다시 눌러 주세요.')}
    b.disabled=false
  }
  else if(a==='copy'){try{await navigator.clipboard.writeText(location.href);toast('주소를 복사했어요')}catch{say('주소를 복사하지 못했어요. '+location.href)}}
  else if(a==='reload')api?refresh():location.reload();
  else if(a==='out'){if(confirm('이 휴대전화의 가보니 앱에서도 로그아웃돼요. 계속할까요?'))try{await auth.signOut()}catch{toast('로그아웃하지 못했어요. 다시 눌러 주세요.')}}
  else if(a==='home')go('home',false);
  else if(a==='new')go('find');
  else if(a==='resume'){const d=kept();if(d){D={shop:d.shop,info:forForm(d.info),pics:[]};go('form')}}
  else if(a==='take'){
    const x=hits[+b.dataset.i];if(!x)return;if(shops.some(s=>s.pid===x.id)){toast('이미 등록한 가게예요. 내 가게에서 수정해 주세요.');return}
    D={shop:{id:x.id,name:x.place_name,addr:x.road_address_name||x.address_name},info:{...blank(),type:I.typeFor(x.category_group_code),tel:x.phone||''},pics:[]};keep();go('form')
  }
  else if(a==='edit'&&s)await run(b,async()=>{
    // 고치던 신청이 있으면 그것부터, 없으면 앱에 보이는 것부터 이어서 고친다.
    const src=s.last.st!=='done'||s.last.no?{info:s.last.info,pics:await api.pics(s.last)}:s.live,pics=I.picsOf(src?.pics);
    D={shop:{id:s.pid,name:s.name,addr:s.addr},info:forForm(src?.info),pics,own:!!pics.length&&!!s.last.own,edit:true,live:s.live?I.typeOf(s.live.info?.type):''};busy=false;go('form')
  },'가게 정보를 불러오지 못했어요. 다시 눌러 주세요.');
  else if(a==='off'&&s){if(confirm(s.name+' 정보를 앱에서 내릴까요? 관리자가 확인하면 내려가요.'))await run(b,async()=>{await api.send({id:s.pid,name:s.name,addr:s.addr},{off:true});shops=await api.list();busy=false;go('home',false)},'보내지 못했어요. 다시 눌러 주세요.')}
  else if(a==='undo'&&s){if(s.st==='off'||confirm(s.name+' 등록을 취소할까요? 보낸 내용은 지워져요.'))await run(b,async()=>{await api.drop(s.last);shops=await api.list();busy=false;go('home',false)},'취소하지 못했어요. 다시 눌러 주세요.')}
  else if(a==='type'){D.info.type=k;D.agree=false;keep();redraw();main.querySelector('[data-a=type][data-k='+k+']').focus({preventScroll:true})}
  else if(a==='day'){const v=D.info;v.off=k==='none'?(v.off==='none'?[]:'none'):(o=>o.includes(k)?o.filter(d=>d!==k):[...o,k])(v.off==='none'?[]:v.off);
    main.querySelectorAll('[data-a=day]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.k==='none'?v.off==='none':v.off!=='none'&&v.off.includes(x.dataset.k)));keep();look()}
  else if(a==='park'){D.info.park=D.info.park===k?'':k;main.querySelectorAll('[data-a=park]').forEach(x=>x.setAttribute('aria-pressed',D.info.park===x.dataset.k));keep();look()}
  else if(a==='menu'){D.info.menu.push({n:'',p:''});redraw();$('menu'+(D.info.menu.length-1)).focus({preventScroll:true})}
  else if(a==='unmenu'){D.info.menu.splice(+k,1);if(!D.info.menu.length)D.info.menu.push({n:'',p:''});keep();redraw()}
  else if(a==='unpic'){D.pics.splice(+k,1);redraw()}
  else if(a==='next'){
    const w=I.wrong(D.info);if(w){say(w[1],w[0]);return}
    if(I.empty(I.clean(D.info),D.pics)){say('영업시간이나 대표 메뉴를 하나라도 입력해 주세요.','open');return}
    if(D.pics.length&&!D.own){say('사진을 써도 되는지 확인해 주세요.','own');return}
    say('');proved()?send(b):go('proof')
  }
  else if(a==='send'){
    if(!I.bno(D.bno)){say('사업자등록번호 열 자리를 다시 확인해 주세요.','bno');return}
    const no=I.TYPES[D.info.type].docs.find(k=>!D.docs[k]);if(no){say(I.DOCS[no]+' 사진을 선택해 주세요.','cert-'+no);return}
    if(!D.agree){say('확인에 쓰는 데 동의해 주세요.','agree');return}
    send(b)
  }
});

$('trial').hidden=!TRIAL;go('login',false);
if(!TRIAL)try{
  go('wait',false);
  if(!window.firebase||!window.FIREBASE_CONFIG?.apiKey)throw 0;
  firebase.initializeApp(window.FIREBASE_CONFIG);auth=firebase.auth();db=firebase.firestore();
  auth.onAuthStateChanged(u=>{
    if((u?.uid||'')===me&&me)return;
    asked++;me=u?.uid||'';D=null;shops=[];api=me?I.owner(db,me):null;busy=false;me?refresh():go('login',false)
  },()=>go('fail',false))
}catch{go('fail',false)}
})();
