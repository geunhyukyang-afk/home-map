// 둘러보기와 팔로우: 고른 사진과 글만 다른 사람에게 보인다.
// 서버 규칙(people, posts, postpics, flags, follows, walls)이 게시되기 전에는 index.html의 OPENON이 꺼져 있어 아무것도 부르지 않는다.
(function(root,make){const m=make();if(typeof module==='object'&&module.exports)module.exports=m;else root.OpenFeed=m})(typeof self!=='undefined'?self:this,()=>{
'use strict';
const PICID=/^[a-z0-9]{6,40}$/,PAGE=30,FOMAX=30;
const nickOK=s=>{const n=String(s||'').trim();return n.length>=2&&n.length<=12?n:''};
const picsOf=c=>(Array.isArray(c?.pics)?c.pics:[]).filter(x=>PICID.test(x));
// 집 기록은 이름도 자리도 싣지 않는다. 가게는 직접 적은 이름만 싣는다.
// 집 폴더와 직접 만든 폴더의 기록은 사는 곳을 알릴 수 있어 자리를 싣지 않는다.
const spotOK=c=>['','food','must','etc'].includes(String(c?.fd||''));
// 숙소, 사는 집, 직접 찍은 자리는 이름도 번호도 싣지 않는다.
const hidden=c=>c?.hid===true||c?.ps==='ll';
const placeOf=c=>String(c?.item||'').startsWith('apt:')||!spotOK(c)||hidden(c)?'':String(c?.alias||'').trim().slice(0,40);
const rateOf=c=>{const n=Number(c?.rt);return n>=.5&&n<=5?n:0};
// 카카오 장소만 번호로 묶는다. 집 기록에는 싣지 않는다.
const pidOf=c=>c?.item==='us'&&spotOK(c)&&!hidden(c)&&c.ps==='kakao'&&/^\d{3,15}$/.test(String(c.place||''))?String(c.place):'';
const openable=c=>picsOf(c).length>0||rateOf(c)>0;
// 한 가게의 우리터 평점: 한 사람은 가장 최근 것 하나만 센다. 별점을 준 사람 수를 꼭 함께 보인다.
function tally(L,walls){
  const by=new Map();for(const p of [...L].sort((a,b)=>b.on-a.on))if(p.on>0&&!walls.has(p.uid)&&!by.has(p.uid)&&rateOf(p))by.set(p.uid,p);
  const V=[...by.values()];return{n:V.length,avg:V.length?Math.round(V.reduce((n,p)=>n+rateOf(p),0)/V.length*10)/10:0,rows:V}
}
// 내 기록이 지금 어떤 상태인지: none(둘만), wait(상대 답 기다림), ask(내 답이 필요함), open(모두 좋다고 함), shut(함께 쓰다 떠난 사람의 동의가 없어 공개할 수 없음)
// since: 켜기 전에 이미 헤어진 사이의 옛 기록에는 동의 안 함이 남아 있지 않다. 혼자일 때는 켠 뒤에 쓴 기록만 공개한다.
function state(c,uid,members,since=0){
  const M=Array.isArray(members)?members:[],ok=c?.ok&&typeof c.ok==='object'?c.ok:{};
  if(!M.includes(uid)||!M.includes(c?.uid)||!openable(c))return 'none';
  if(Object.keys(ok).some(u=>ok[u]===false&&!M.includes(u)))return 'shut';
  if(M.length===1&&!((+c.at||0)>=since))return 'shut';
  if(ok[c.uid]!==true)return 'none';
  if(M.every(u=>ok[u]===true))return 'open';
  return ok[uid]===true?'wait':'ask';
}
// 코스의 장소와 글은 가게 기록에만 있다. 있으면 기록 그대로 싣는다(서버 규칙이 같은지 본다).
const postOf=(c,uid,now)=>({...(Array.isArray(c.stops)&&c.stops.length?{stops:c.stops}:{}),rt:c.rt??0,pid:pidOf(c),pk:pidOf(c)?pidOf(c)+'_'+now:'',uid,text:String(c.text||''),place:placeOf(c),pics:c.pics||[],on:now,uo:uid+'_'+now,cat:String(c.fd||'').slice(0,20)});
const shown=(L,walls,fo,only,hid)=>L.filter(p=>p.on>0&&!hid?.has(p.id)&&p.pics?.length&&!walls.has(p.uid)&&(!only||fo.has(p.uid)));
const merge=(a,b)=>[...new Map([...a,...b].map(p=>[p.id,p])).values()].sort((x,y)=>y.on-x.on);

// 서버와 주고받는 일. now()는 이 계정이 그대로일 때만 값을 준다.
function server(fdb,now,stamp){
  const at=()=>{const x=now();if(!x?.uid)throw Error('session');return x},rows=q=>q.docs.map(d=>({id:d.id,...d.data()})),P=fdb.collection('posts');
  const pics=new Map(),nicks=new Map();
  const own=id=>fdb.doc('couples/'+at().cid+'/comments/'+id);
  async function drop(id,list){
    await fdb.doc('posts/'+id).delete();
    if(list?.length){const w=fdb.batch();for(const x of list)w.delete(fdb.doc('postpics/'+x));await w.commit()}
  }
  return{
    page:async before=>rows(await P.where('on','>',0).orderBy('on','desc').startAfter(before||Number.MAX_SAFE_INTEGER).limit(PAGE).get()),
    of:async u=>rows(await P.where('uo','>=',u+'_').where('uo','<',u+'_~').orderBy('uo','desc').limit(10).get()),
    at:async id=>rows(await P.where('pk','>=',id+'_').where('pk','<',id+'_~').orderBy('pk','desc').limit(30).get()),
    mine:async()=>rows(await P.where('uid','==',at().uid).get()),
    pic:id=>{if(!pics.has(id))pics.set(id,fdb.doc('postpics/'+id).get().then(s=>{if(!s.exists)throw Error('gone');return s.data().d}).catch(e=>{pics.delete(id);throw e}));return pics.get(id)},
    nick:u=>{if(!nicks.has(u))nicks.set(u,fdb.doc('people/'+u).get().then(s=>s.exists?String(s.data().nick):'').catch(e=>{nicks.delete(u);throw e}));return nicks.get(u)},
    setNick:async n=>{const u=at().uid;await fdb.doc('people/'+u).set({nick:n,at:stamp()});nicks.set(u,Promise.resolve(n))},
    agree:(id,on)=>own(id).update({['ok.'+at().uid]:on}),
    // 동의를 거두는 것과 글을 내리는 것은 한 번에 한다. 하나만 되면 거둔 글이 계속 보인다.
    async pull(id,list){
      const w=fdb.batch();w.update(own(id),{['ok.'+at().uid]:false});w.delete(fdb.doc('posts/'+id));await w.commit();
      if(list?.length){const p=fdb.batch();for(const x of list)p.delete(fdb.doc('postpics/'+x));await p.commit().catch(()=>{})}
    },
    async put(c){
      // 화면 값은 다듬어져 있을 수 있어 서버에 있는 글 그대로를 다시 읽는다.
      const x=at(),src=await own(c.id).get();if(!src.exists)throw Error('gone');c={id:c.id,...src.data()};
      const w=fdb.batch(),list=picsOf(c);
      const data=await Promise.all(list.map(p=>fdb.doc('couples/'+x.cid+'/pics/'+p).get()));
      if(data.some(s=>!s.exists)||at().uid!==x.uid)throw Error('pics');
      w.set(fdb.doc('posts/'+c.id),{...postOf(c,x.uid,Date.now()),at:stamp()});
      const put=(b,i)=>b.set(fdb.doc('postpics/'+list[i]),{uid:x.uid,post:c.id,d:data[i].data().d});
      for(let i=0;i<list.length&&i<8;i++)put(w,i);
      await w.commit();
      for(let i=8;i<list.length;i+=8){const b=fdb.batch();for(let k=i;k<list.length&&k<i+8;k++)put(b,k);await b.commit()}
    },
    drop,
    // k가 now(개인 정보나 몸이 드러남)면 모두에게 바로 가리고, etc면 신고한 사람에게만 안 보인다.
    async flag(id,k,why){const u=at().uid,w=fdb.batch();w.set(fdb.doc('flags/'+id+'_'+u),{by:u,post:id,k,why:String(why||'').slice(0,200),at:stamp()});if(k==='now')w.update(fdb.doc('posts/'+id),{on:0,uo:'',pk:''});await w.commit()},
    follow:(to,on)=>{const u=at().uid,r=fdb.doc('follows/'+u+'_'+to);return on?r.set({by:u,to,at:stamp()}):r.delete()},
    wall:async(to)=>{const u=at().uid,w=fdb.batch();w.set(fdb.doc('walls/'+u+'_'+to),{by:u,to,at:stamp()});w.delete(fdb.doc('follows/'+u+'_'+to));w.delete(fdb.doc('follows/'+to+'_'+u));await w.commit()},
    ties:async()=>{const u=at().uid,[f,b,g]=await Promise.all([fdb.collection('follows').where('by','==',u).get(),fdb.collection('walls').where('by','==',u).get(),fdb.collection('flags').where('by','==',u).get()]);return{hid:new Set(rows(g).map(x=>x.post)),fo:new Set(rows(f).map(x=>x.to)),walls:new Set(rows(b).map(x=>x.to))}},
    // 연결을 끊거나 탈퇴할 때: 내 글과, 내가 좋다고 한 상대 글을 먼저 내린다.
    async close(comments,quit){
      const u=at().uid,mine=await this.mine();
      for(const p of mine)await drop(p.id,p.pics);
      for(const c of comments||[])if(c.uid!==u&&c.ok?.[u]===true)await drop(c.id,picsOf(c));
      // 떠난 뒤 남은 사람이 혼자 공개하지 못하게, 함께 쓰던 상대 기록마다 동의하지 않음을 남긴다.
      const no=(comments||[]).filter(c=>c.uid!==u&&c.ok?.[u]!==false);
      for(let i=0;i<no.length;i+=200){const w=fdb.batch();for(const c of no.slice(i,i+200))w.update(own(c.id),{['ok.'+u]:false});await w.commit()}
      if(!quit)return;
      const refs=(await Promise.all(['by','to'].map(k=>fdb.collection('follows').where(k,'==',u).get()))).flatMap(q=>q.docs.map(d=>d.ref));
      refs.push(...(await fdb.collection('walls').where('by','==',u).get()).docs.map(d=>d.ref),fdb.doc('people/'+u));
      for(let i=0;i<refs.length;i+=200){const w=fdb.batch();for(const r of refs.slice(i,i+200))w.delete(r);await w.commit()}
    }
  };
}

// 화면. x는 앱이 빌려주는 것: esc, me, members, comments, toast, ask, draw, on(둘러보기를 보는 중인지)
function view(sv,x){
  const S={uid:'',seg:'all',list:[],fol:[],end:false,busy:false,err:false,fo:new Set(),walls:new Set(),hid:new Set(),nick:null,mine:null,ready:false,put:new Set()};
  const e=s=>x.esc(String(s??'')),fresh=()=>{if(S.uid!==x.me())Object.assign(S,{uid:x.me(),seg:'all',list:[],fol:[],end:false,busy:false,err:false,fo:new Set(),walls:new Set(),hid:new Set(),nick:null,mine:null,ready:false,put:new Set()})};
  const names=new Map(),say=t=>x.toast(t),fail=()=>say('잠시 뒤 다시 눌러 주세요.');
  const L=()=>shown(S.seg==='fo'?S.fol:S.list,S.walls,S.fo,S.seg==='fo',S.hid);
  async function load(more){
    fresh();if(S.busy||!S.uid||navigator.onLine===false&&!(S.err=true))return;
    const u=S.uid;S.busy=true;S.err=false;
    try{
      if(!S.ready){const t=await sv.ties();if(u!==x.me())return;S.fo=t.fo;S.walls=t.walls;S.hid=t.hid;S.ready=true}
      if(S.seg==='fo'){const r=await Promise.all([...S.fo].slice(0,FOMAX).map(sv.of));if(u!==x.me())return;S.fol=merge([],r.flat())}
      else{const r=await sv.page(more&&S.list.length?S.list.at(-1).on:0);if(u!==x.me())return;S.list=merge(more?S.list:[],r);S.end=r.length<PAGE}
      await Promise.all([...new Set(L().map(p=>p.uid))].filter(i=>!names.has(i)).map(i=>sv.nick(i).then(n=>names.set(i,n||'별명 없음'),()=>{})));
    }catch{S.err=true}
    finally{if(S.uid===u){S.busy=false;if(x.on())x.draw()}}
  }
  // 모두 좋다고 한 내 기록을 올린다. 한 번 실패한 것은 앱을 다시 열 때 해 본다.
  async function sync(){
    fresh();const u=S.uid,own=x.comments().filter(c=>c.uid===u&&c.ok),is=c=>state(c,u,x.members(),x.since)==='open',want=own.filter(c=>is(c)&&!S.put.has(c.id));if(!u||!own.length||navigator.onLine===false||!want.length&&S.mine&&!own.some(c=>S.mine.has(c.id)&&!is(c)))return;
    want.forEach(c=>S.put.add(c.id));
    try{if(!S.mine){const m=await sv.mine();if(u!==x.me())return;S.mine=new Map(m.map(p=>[p.id,p]))}
      // 동의가 사라진 기록의 글이 남아 있으면 내린다.
      for(const c of own)if(S.mine.has(c.id)&&!is(c)){await sv.drop(c.id,S.mine.get(c.id).pics||picsOf(c));if(u!==x.me())return;S.mine.delete(c.id);spots.clear()}
      for(const c of want)if(!S.mine.has(c.id)){await sv.put(c);if(u!==x.me())return;spots.clear();S.mine.set(c.id,{id:c.id,on:1,pics:picsOf(c)})}
      x.draw()}catch{}
  }
  const pic=(id,alt)=>'<img alt="'+e(alt)+'" data-ofpic="'+e(id)+'">';
  function fill(box){
    const go=i=>sv.pic(i.dataset.ofpic).then(d=>{if(/^data:image\//.test(d))i.src=d},()=>{});
    const all=[...box.querySelectorAll('img[data-ofpic]:not([src])')];
    if(!('IntersectionObserver' in window)){all.forEach(go);return}
    const o=new IntersectionObserver(r=>r.forEach(z=>{if(z.isIntersecting){o.unobserve(z.target);go(z.target)}}),{rootMargin:'300px'});all.forEach(i=>o.observe(i))
  }
  const day=t=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'}).format(new Date(t));
  function html(){
    fresh();if(!S.ready&&!S.busy&&!S.err)queueMicrotask(()=>load());
    const tab=(k,n)=>'<button type="button" role="tab" data-of="seg-'+k+'" aria-selected="'+(S.seg===k)+'">'+n+'</button>',P=L();
    const none=S.err?'<div class="ofNone"><b>불러오지 못했어요</b><button type="button" data-of="again">다시 보기</button></div>':S.busy||!S.ready?'<p class="ofNone" role="status">불러오는 중</p>':
      '<div class="ofNone"><b>'+(S.seg==='fo'?'팔로우한 사람의 사진이 여기 모여요':'아직 공개된 사진이 없어요')+'</b></div>';
    return '<div class="ofSeg" role="tablist" aria-label="둘러보기">'+tab('all','모두')+tab('fo','팔로우')+'</div>'+
      (P.length?'<div class="rhPGrid3">'+P.map(p=>'<button type="button" class="rhPT" data-of="open" data-id="'+e(p.id)+'" aria-label="'+e(names.get(p.uid)||'')+' 사진 보기">'+pic(p.pics[0],'')+(p.pics.length>1?'<em aria-hidden="true">+'+(p.pics.length-1)+'</em>':'')+'<small>'+e(names.get(p.uid)||'')+'</small></button>').join('')+'</div>'+
        (S.seg==='all'&&!S.end?'<button type="button" class="btn" data-of="more"'+(S.busy?' disabled':'')+'>더 보기</button>':''):none)
  }
  const fobtn=u=>u===S.uid?'':'<button type="button" class="ofFo" data-of="fo" data-u="'+e(u)+'" aria-pressed="'+S.fo.has(u)+'">'+(S.fo.has(u)?'팔로잉':'팔로우')+'</button>';
  const post=p=>'<article class="rhPost" data-ofpost="'+e(p.id)+'" data-ofu="'+e(p.uid)+'"><div class="rhPoH ofH"><b>'+e(names.get(p.uid)||'별명 없음')+'</b><span>'+day(p.on)+'</span>'+fobtn(p.uid)+'<details class="rhPoAct ofAct"><summary aria-label="메뉴">···</summary>'+(p.uid===S.uid?'<button type="button" data-of="down" data-id="'+e(p.id)+'">내리기</button>':'<button type="button" data-of="flag" data-id="'+e(p.id)+'">신고</button><button type="button" data-of="wall" data-u="'+e(p.uid)+'">이 사람 안 보기</button>')+'</details></div>'+
    '<div class="rhPoPics'+(p.pics.length>1?' many':'')+'">'+p.pics.map(i=>'<div class="rhFdImg"'+(p.stops&&x.at?' data-cs="'+x.at(p,i)+'"':'')+'>'+pic(i,p.place||'사진')+(p.stops&&x.badge?x.badge(p,i):'')+'</div>').join('')+'</div>'+
    '<div class="rhFdC">'+(p.place?'<div class="rhFdTop"><b>'+e(p.place)+'</b></div>':'')+(p.text?'<p class="rhFdTx">'+e(p.text)+'</p>':'')+(p.stops&&x.stops?x.stops(p):'')+
    '</div></article>';
  function open(id){
    const P=L(),i=P.findIndex(p=>p.id===id);if(i<0)return;
    const d=document.createElement('dialog');d.className='rhFd ofFd';d.setAttribute('aria-label','둘러보기');
    d.innerHTML='<div class="rhFdBox"><header class="rhFdH"><button type="button" class="rhFdX" data-ofx aria-label="닫기">×</button><b>둘러보기</b></header><div class="rhPosts">'+P.slice(i).map(post).join('')+'</div></div>';
    d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('[data-ofx]'))d.close()});d.onclose=()=>{d.remove();if(x.on())x.draw()};
    document.body.append(d);d.showModal();fill(d)
  }
  // 신고하는 까닭. 앞의 셋은 모두에게 바로 가린다.
  const WHY=[['now','개인 정보가 보여요'],['now','몸이 드러난 사진이에요'],['now','내 사진이나 얼굴이에요'],['etc','광고나 도배예요'],['etc','욕설이나 괴롭힘이에요'],['etc','다른 문제가 있어요']];
  const whyAsk=()=>new Promise(done=>{
    const d=document.createElement('dialog');d.className='ofAsk ofWhy';d.setAttribute('aria-label','신고하기');
    d.innerHTML='<h2>무엇이 문제인가요?</h2>'+WHY.map((w,i)=>'<button type="button" data-w="'+i+'">'+w[1]+'</button>').join('')+'<button type="button" class="no">그만두기</button>';
    let v=null;d.onclick=e=>{const b=e.target.closest('button');if(b){v=WHY[b.dataset.w]||null;d.close()}else if(e.target===d)d.close()};
    d.onclose=()=>{d.remove();done(v)};document.body.append(d);d.showModal()
  });
  // 처음 공개할 때 한 번 별명을 정하고, 무엇이 보이는지 확인한다.
  async function agree(c){
    fresh();const u=S.uid;
    let n='';try{n=await sv.nick(u)}catch{fail();return false}
    const two=x.members().length>1,ask=c.uid!==u;
    const r=await new Promise(done=>{
      const d=document.createElement('dialog');d.className='ofAsk';d.setAttribute('aria-label','모두에게 보이기');
      d.innerHTML='<form method="dialog"><h2>모두에게 보일까요?</h2><p>'+(picsOf(c).length?'사진, ':'')+'글, 별점'+(c.stops?.length?', 들른 곳이':pidOf(c)||placeOf(c)?', 가게가':'이')+' 함께 보여요. 우리터에 로그인한 사람이면 누구나 볼 수 있고, 언제든 내릴 수 있어요. 이름과 집은 보이지 않아요.</p>'+
        '<p>직접 찍은 사진만 올려 주세요. 다른 사람 얼굴은 허락을 받아 주세요. 돈이나 할인을 받고 쓴 글은 맨 앞에 "광고"라고 적어 주세요.</p>'+
        (two&&!ask?'<p>상대도 좋다고 해야 보여요.</p>':'')+
        (n||ask?(ask?'':'<p>별명 <b>'+e(n)+'</b>'+'</p>'):'<label>이름 대신 보일 별명<input name="nick" maxlength="12" autocomplete="off" required minlength="2" placeholder="2~12자"></label>')+
        '<div><button type="button" data-no>'+(two?'둘만 보기':'나만 보기')+'</button><button class="pri" value="ok">보이기</button></div></form>';
      let v=null;d.querySelector('[data-no]').onclick=()=>d.close();
      d.querySelector('form').onsubmit=ev=>{const i=d.querySelector('input');if(i){v=nickOK(i.value);if(!v){ev.preventDefault();i.focus();return}}else v=n||'-'};
      d.onclose=()=>{d.remove();done(v)};document.body.append(d);d.showModal()
    });
    if(!r||u!==x.me())return false;
    try{if(!n&&!ask)await sv.setNick(r);await sv.agree(c.id,true);S.put.delete(c.id);
      say(two&&!ask?'상대가 좋다고 하면 모두에게 보여요':'모두에게 보여요');setTimeout(sync,0);return true}catch{fail();return false}
  }
  async function down(c){
    try{await sv.pull(c.id,picsOf(c));spots.clear();S.mine?.delete(c.id);S.put.delete(c.id);S.list=S.list.filter(p=>p.id!==c.id);S.fol=S.fol.filter(p=>p.id!==c.id);say('내렸어요');return true}catch{fail();return false}
  }
  // 내 기록 글 아래 한 줄
  function line(c){
    fresh();const u=S.uid,s=state(c,u,x.members(),x.since),b=(k,t)=>'<button type="button" data-of="'+k+'" data-id="'+e(c.id)+'">'+t+'</button>';
    if(!u||!openable(c))return '';
    if(s==='ask')return '<div class="ofLine"><span>모두에게 보여도 될까요?</span>'+b('yes','좋아요')+'</div>';
    if(s==='wait')return '<div class="ofLine"><span>상대 답을 기다려요</span>'+b('off','그만두기')+'</div>';
    if(s==='open')return S.mine?.get(c.id)?.on===0?'<div class="ofLine"><span>신고를 받아 가려졌어요</span>'+b('off','내리기')+'</div>':'<div class="ofLine"><span>모두에게 보여요</span>'+b('off','내리기')+'</div>';
    return c.uid===u?'<div class="ofLine"><span>'+(x.members().length>1?'둘만 봐요':'나만 봐요')+'</span>'+(s==='shut'?'':b('yes','모두에게 보이기'))+'</div>':''
  }
  // 장소 창: 우리터 사람이 남긴 별점과 글. 없으면 자리를 만들지 않는다.
  const spots=new Map();
  async function spot(el){
    const id=el.dataset.ofplace;if(!/^\d{3,15}$/.test(id))return;fresh();const u=S.uid;
    try{
      if(!S.ready){const t=await sv.ties();if(u!==x.me())return;S.fo=t.fo;S.walls=t.walls;S.hid=t.hid;S.ready=true}
      if(!spots.has(id))spots.set(id,sv.at(id).catch(z=>{spots.delete(id);throw z}));
      const T=tally((await spots.get(id)).filter(p=>!S.hid.has(p.id)),S.walls);if(!T.n||u!==x.me()||!el.isConnected)return;
      const top=T.rows.slice(0,3);await Promise.all(top.map(p=>names.has(p.uid)?0:sv.nick(p.uid).then(n=>names.set(p.uid,n||'별명 없음'),()=>{})));
      el.innerHTML='<h3>우리터 평점 <b><i aria-hidden="true">★</i>'+T.avg+'</b><small>'+T.n+'명</small></h3>'+top.map(p=>'<p data-ofu="'+e(p.uid)+'"><b>'+e(names.get(p.uid)||'별명 없음')+'</b><span>★'+rateOf(p)+'</span>'+(p.text?'<q>'+e(p.text)+'</q>':'')+'</p>').join('')
    }catch{}
  }
  async function click(t){
    const k=t.dataset.of,id=t.dataset.id,c=x.comments().find(z=>z.id===id);fresh();
    if(k.startsWith('seg-')){S.seg=k.slice(4);x.draw();load();return}
    if(k==='again'||k==='more'){load(k==='more');return}
    if(k==='open'){open(id);return}
    if(k==='yes'||k==='off'||k==='down'){
      if(!c){if(k!=='down')return;t.disabled=true;const p=[...S.list,...S.fol].find(z=>z.id===id);try{await sv.drop(id,p?.pics);t.closest('article')?.remove();S.list=S.list.filter(z=>z.id!==id);say('내렸어요')}catch{fail();t.disabled=false}return}
      t.disabled=true;const done=k==='yes'?await agree(c):await down(c);t.disabled=false;if(!done)return;
      if(k==='down')t.closest('article')?.remove();else{const l=t.closest('.ofLine'),now={...c,ok:{...c.ok,[S.uid]:k==='yes'}};if(l)l.outerHTML=line(now)}
      return}
    if(k==='fo'){const u=t.dataset.u,on=!S.fo.has(u);t.disabled=true;
      try{await sv.follow(u,on);on?S.fo.add(u):S.fo.delete(u);document.querySelectorAll('.ofFo').forEach(b=>{if(b.dataset.u===u){b.setAttribute('aria-pressed',on);b.textContent=on?'팔로잉':'팔로우'}})}catch{fail()}t.disabled=false;return}
    if(k==='flag'){const w=await whyAsk();if(!w)return;
      try{await sv.flag(id,w[0],w[1]);S.hid.add(id);t.closest('article')?.remove();say('신고했어요')}catch{fail()}return}
    if(k==='wall'){const u=t.dataset.u;if(!await x.ask('이 사람의 글을 안 볼까요? 서로 팔로우도 끊겨요.','안 보기'))return;
      try{await sv.wall(u);S.walls.add(u);S.fo.delete(u);document.querySelectorAll('.ofFd [data-ofu]').forEach(a=>{if(a.dataset.ofu===u)a.remove()});say('이제 안 보여요')}catch{fail()}}
  }
  return{spot,html,load,sync,fill,line,click,agree,down,S}
}
return{tally,pidOf,openable,state,postOf,placeOf,nickOK,shown,merge,picsOf,server,view}
});
