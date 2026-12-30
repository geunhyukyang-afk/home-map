// 나만의 맛집: 가보니에 없는 가게를 회원이 올리고, 관리자가 승인한 것만 모두에게 보인다.
// 올린 것은 문의함(reports)에 '기다리는 중'(st=wait)으로 넣는다. 본인과 관리자만 읽고, 본인은 고칠 수 없다. 지금 서버 규칙 그대로 쓴다.
// 승인한 것은 pub/myspots 한 장에 모은다. 관리자만 쓸 수 있다. 누가 올렸는지는 싣지 않는다.
// 이름은 본인이 적은 것, 자리는 본인이 핀으로 맞춘 것만 받는다. 카카오에서 찾은 이름, 주소, 좌표는 저장하지 않는다.
(function(root,make){const m=make();if(typeof module==='object'&&module.exports)module.exports=m;else root.MySpot=m})(typeof self!=='undefined'?self:this,()=>{
'use strict';
// 끄면 앱에 단추도 나오지 않고 서버에도 묻지 않는다. 관리자 화면은 그대로 열린다.
const ON=true;
// WAIT: 한 사람이 한꺼번에 기다리게 할 수 있는 수. MAX: 한 장에 담는 수(문서 하나는 1MB까지라 넉넉히 둔다).
const WAIT=5,MAX=3000,NAME=40,SAY=40;
// 갈래 이름은 공공 자료(shop-base.js)와 같은 말로 적어, 있던 '음식 종류로 거르기'에 그대로 걸린다.
const KINDS=['한식','중식','일식','양식','분식','치킨','술집','간식','카페','그 밖'];
const line=(v,n)=>String(v??'').normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const inKorea=(a,b)=>a>=33&&a<=38.7&&b>=124.5&&b<=132;
const LINK=/https?:|www\.|\.(com|net|kr|co)\b|@|\d{2,4}[-.\s]?\d{3,4}[-.\s]?\d{4}|카톡|오픈채팅/i;
// 정한 칸만, 정한 길이로. 서버에서 받은 값도 화면에 내기 전에 다시 거친다. 모자라면 null.
function clean(v){
  const n=line(v?.n,NAME),k=KINDS.includes(v?.k)?v.k:'',ll=Array.isArray(v?.ll)?v.ll.map(x=>Math.round(+x*1e5)/1e5):[];
  return [...n].length>1&&k&&ll.length===2&&inKorea(...ll)?{n,k,s:line(v.s,SAY),ll}:null
}
// 고칠 칸과 까닭. 없으면 null.
function wrong(v){
  const n=line(v.n,99);
  if([...n].length<2)return['n','가게 이름을 적어 주세요.'];
  if([...n].length>NAME||LINK.test(n))return['n','가게 이름만 적어 주세요.'];
  if(!v.moved)return['ll','지도를 움직여 가게에 핀을 맞춰 주세요.'];
  if(!Array.isArray(v.ll)||!inKorea(...v.ll))return['ll','우리나라 안에서 골라 주세요.'];
  if(!KINDS.includes(v.k))return['k','음식 종류를 골라 주세요.'];
  if(LINK.test(v.s||''))return['s','링크와 연락처는 적을 수 없어요.'];
  return null
}
const metres=([a,b],[c,d])=>Math.hypot((a-c)*111195,(b-d)*111195*Math.cos((a+c)/2*Math.PI/180));
// 화면에서 쓰는 가게 모양. 공공 자료의 가게(base)처럼 점수, 사진, 전화 없이 다뤄진다.
function shape(id,v,from){
  const x=clean(v);if(!x)return null;const cafe=x.k==='카페',kind=x.k==='그 밖'?'':x.k;
  return{id:'s'+id,name:x.n,base:true,spot:true,say:x.s,group:cafe?'cafe':'food',cat:'음식점'+(kind?' > '+kind:''),catShort:kind,addr:'',jb:'',phone:'',url:'https://map.kakao.com/link/map/'+encodeURIComponent(x.n.replace(/[,/]/g,' '))+','+x.ll.join(),lat:x.ll[0],lng:x.ll[1],dist:from?Math.round(metres(from,x.ll)):0}
}
// 승인된 것: 앱을 연 동안 한 번만 받는다.
function reader(get){
  let all=null;
  const load=()=>all||=get('pub/myspots').then(d=>Object.entries(d?.L||{}),e=>{all=null;throw e});
  const pick=async(ll,ok)=>(await load().catch(()=>[])).map(([id,v])=>shape(id,v,ll)).filter(x=>x&&ok(x)).sort((a,b)=>a.dist-b.dist);
  const flat=s=>line(s,99).replace(/\s/g,'').toLowerCase();
  return{fresh:()=>{all=null},
    near:(ll,r,group)=>pick(ll,x=>x.dist<=r&&[].concat(group||['food','cafe']).includes(x.group)),
    find:(q,ll)=>{const w=flat(q);return w.length<2?Promise.resolve([]):pick(ll,x=>flat(x.name).includes(w)||w.length>2&&w.includes(flat(x.name))).then(L=>L.slice(0,10))}}
}

// 내가 올린 것 하나가 지금 어떤 상태인지. wait 기다림, ok 승인, no 거절, off 내려 달라고 함
const state=(r,offs)=>r.st!=='done'?'wait':r.no?'no':offs?.has(r.id)?'off':'ok';
const SAYS={wait:'승인 기다리는 중',ok:'승인됐어요',no:'거절됐어요',off:'내리는 중'};
// 회원이 하는 일: 자기 것만 넣고, 읽고, 지운다. now()는 이 계정이 그대로일 때만 값을 준다.
function member(fdb,now,clock=Date.now){
  const me=()=>{const x=now();if(!x?.uid)throw Error('session');return x.uid},at=id=>fdb.doc('reports/'+id);
  const newId=()=>clock().toString(36)+Math.random().toString(36).slice(2,10).padEnd(8,'0');
  const mine=async()=>{
    const R=(await fdb.collection('reports').where('uid','==',me()).where('kind','==','spot').get({source:'server'})).docs.map(d=>({id:d.id,...d.data()})),offs=new Set(R.filter(r=>r.off&&r.st!=='done').map(r=>r.off));
    return R.filter(r=>!r.off&&clean(r.spot)).map(r=>({id:r.id,at:+r.at||0,spot:clean(r.spot),st:state(r,offs),why:r.no?line(r.reply,200):''})).sort((a,b)=>b.at-a.at)
  };
  return{mine,get:async p=>{const s=await fdb.doc(p).get();return s.exists?s.data():null},
    async send(v){const spot=clean(v);if(!spot)throw Error('bad');const u=me(),L=await mine();if(L.filter(r=>r.st==='wait').length>=WAIT)throw Error('full');me();const id=newId();await at(id).set({kind:'spot',uid:u,at:clock(),st:'wait',spot});return id},
    // 기다리는 것과 거절된 것은 바로 지운다. 이미 보이는 것은 관리자가 내린다.
    drop:id=>{me();return at(id).delete()},
    async off(r){const u=me(),L=(await fdb.collection('reports').where('uid','==',u).where('kind','==','spot').get({source:'server'})).docs;if(L.some(d=>d.data().off===r.id&&d.data().st!=='done'))return;me();await at(newId()).set({kind:'spot',uid:u,at:clock(),st:'wait',off:r.id})}}
}

// 관리자가 하는 일. 본 내용과 서버의 내용이 다르면 올리지 않는다.
function keeper(fdb,FV,clock=Date.now){
  const at=id=>fdb.doc('reports/'+id),pub=fdb.doc('pub/myspots'),S={source:'server'},same=(a,b)=>JSON.stringify(clean(a))===JSON.stringify(clean(b));
  const all=q=>q.limit(500).get(S).then(s=>s.docs.map(d=>({id:d.id,...d.data()}))),spots=()=>fdb.collection('reports').where('kind','==','spot');
  const fresh=async(tx,r)=>{const s=await tx.get(at(r.id)),d=s.exists?s.data():null;if(!d||d.st==='done'||(d.off||'')!==(r.off||'')||!r.off&&!same(d.spot,r.spot))throw Error('changed');return d};
  const done=o=>({st:'done',updatedAt:FV.serverTimestamp(),...o});
  return{
    waiting:async()=>(await all(spots().where('st','in',['wait','working']))).filter(r=>r.off||clean(r.spot)).sort((a,b)=>a.at-b.at),
    live:async()=>{const s=await pub.get(S);return Object.entries((s.exists?s.data():{}).L||{}).map(([id,v])=>({id,at:+v?.at||0,spot:clean(v)})).filter(x=>x.spot).sort((a,b)=>b.at-a.at)},
    // 올린 사람이 탈퇴하면 올린 기록이 함께 지워진다. 그런 가게를 찾아 내릴 수 있게 한다.
    left:async L=>{const R=await all(spots().where('st','==','done'));if(R.length>=500)return new Set();const has=new Set(R.map(r=>r.id));return new Set(L.map(x=>x.id).filter(id=>!has.has(id)))},
    approve:(r,log)=>fdb.runTransaction(async tx=>{await fresh(tx,r);const s=await tx.get(pub),n=Object.keys((s.exists?s.data():{}).L||{}).length;if(n>=MAX)throw Error('max');
      tx.set(pub,{L:{[r.id]:{...clean(r.spot),at:clock()}}},{merge:true});tx.update(at(r.id),done({}));log?.(tx)}),
    refuse:(r,why,log)=>fdb.runTransaction(async tx=>{await fresh(tx,r);tx.update(at(r.id),done({no:true,reply:line(why,200)}));log?.(tx)}),
    // req가 있으면 올린 사람이 내려 달라고 한 것이다. 남의 것을 내려 달라고 한 것이면 막는다.
    remove:(id,req,why,log)=>fdb.runTransaction(async tx=>{if(req)await fresh(tx,req);const s=await tx.get(at(id)),src=s.exists?s.data():null;if(req&&src&&src.uid!==req.uid)throw Error('owner');
      tx.set(pub,{L:{[id]:FV.delete()}},{merge:true});if(req){tx.delete(at(req.id));if(src)tx.delete(at(id))}else if(src)tx.update(at(id),done({no:true,reply:line(why,200)||'관리자가 내렸어요.'}));log?.(tx)}),
    ignore:(req,log)=>fdb.runTransaction(async tx=>{await fresh(tx,req);tx.delete(at(req.id));log?.(tx)})
  }
}

// 화면. x는 앱이 빌려주는 것: esc, me, toast, ask, store, at(시작할 자리), find(카카오에서 찾기), twin(바로 옆의 같은 가게), map(지도 만들기), show, near(승인된 것)
function view(sv,x){
  const e=s=>x.esc(String(s??'')),S={uid:'',L:null,news:''},KEY='hc-spots';let open=null;
  const fresh=()=>{const u=x.me();if(S.uid!==u)Object.assign(S,{uid:u,L:null,news:'',p:null});return u};
  const seen=()=>{const v=x.store.get(KEY,null);return v?.u===S.uid?v.s||{}:null},keep=()=>x.store.set(KEY,{u:S.uid,s:Object.fromEntries((S.L||[]).map(r=>[r.id,r.st]))});
  const tell=()=>{const L=S.L||[],was=seen()||{},n=L.find(r=>r.st!=='wait'&&r.st!=='off'&&was[r.id]&&was[r.id]!==r.st),w=L.filter(r=>r.st==='wait').length;S.news=n?SAYS[n.st]:w?w+'곳 기다리는 중':'';document.querySelectorAll('[data-msopen]>small').forEach(b=>{b.textContent=S.news})};
  const load=async()=>{const u=fresh(),L=await sv.mine();if(u===x.me()){S.L=L;tell()}return L};
  // 데이트 화면에 붙는 한 줄. 올린 적이 있는 사람만 상태를 묻는다.
  const row=()=>{fresh();if(!S.L&&!S.p&&seen())S.p=load().catch(()=>{S.p=null});return '<button type="button" class="pkTo" data-msopen><span>나만의 맛집 등록하기</span><small>'+e(S.news)+'</small><i class="mGo" aria-hidden="true"></i></button>'};

  function start(q=''){
    const u=fresh();if(!u||open?.isConnected)return;
    const d=open=document.createElement('dialog');d.className='dEd plVD pkD msD';d.setAttribute('aria-label','나만의 맛집 등록');d.onclose=()=>{d.remove();open=null};document.body.append(d);
    let step='find',R=null,n=0,late=0,busy=false,bad='';const V={n:q,k:'',s:'',ll:null,moved:false};let map=null;
    const shell=(title,body,foot='')=>{d.innerHTML='<div class="dEdBox"><header><button type="button" data-msx aria-label="'+(step==='form'?'뒤로':'닫기')+'">'+(step==='form'?'‹':'×')+'</button><b>'+e(title)+'</b></header>'+body+(foot?'<div class="plVF">'+foot+'</div>':'')+'</div>';if(!d.open)d.showModal()};
    const mine=()=>{const L=S.L;if(!L)return '';if(!L.length)return '';
      return '<h3>내가 올린 곳</h3><ul>'+L.map(r=>{const t='<span><b>'+e(r.spot.n)+'</b><small class="ms-'+r.st+'">'+SAYS[r.st]+(r.why?' · '+e(r.why):'')+'</small></span>';return '<li>'+(r.st==='ok'?'<button type="button" class="dEdP" data-msgo="'+e(r.id)+'">'+t+'</button>':'<div class="msR">'+t+'</div>')+(r.st==='off'?'':'<button type="button" class="pkAdd" data-msdel="'+e(r.id)+'" aria-label="'+e(r.spot.n)+' '+DEL[r.st]+'">'+DEL[r.st]+'</button>')+'</li>'}).join('')+'</ul>'};
    const DEL={wait:'취소',ok:'내리기',no:'지우기'};
    const hits=()=>{const s=line(V.n,NAME);if([...s].length<2)return mine()||'<p class="plVN">이름을 적으면 가보니에 있는지 먼저 찾아요.</p>';
      if(!R)return '<p class="plVN" role="status">찾는 중</p>';const L=R.L.slice(0,6);
      return (L.length?'<h3>이 가게인가요?</h3><ul>'+L.map((p,i)=>'<li><button type="button" class="dEdP" data-mshit="'+i+'"><span><b>'+e(p.name)+'</b><small>'+e([p.catShort,p.addr||p.jb].filter(Boolean).join(' · '))+'</small></span></button></li>').join('')+'</ul>':'<p class="plVN" role="status">'+(R.fail?'지금은 찾지 못했어요. 바로 등록해도 돼요.':'가보니에 없는 곳이에요.')+'</p>')};
    const find=()=>{step='find';map=null;shell('나만의 맛집 등록','<form class="plF msF" role="search"><input type="search" name="n" enterkeyhint="search" autocomplete="off" maxlength="'+NAME+'" aria-label="가게 이름" placeholder="가게 이름" value="'+e(V.n)+'"></form><div class="dEdB">'+hits()+'</div>','<button type="button" class="dGo" data-msnew'+([...line(V.n,NAME)].length<2?' disabled':'')+'>새로 등록하기</button>')};
    const paint=()=>{if(step!=='find'||!d.isConnected)return;d.querySelector('.dEdB').innerHTML=hits();const b=d.querySelector('[data-msnew]'),ok=[...line(V.n,NAME)].length>1;b.disabled=!ok;b.textContent=ok&&R?.L.length?'여기 없어요, 새로 등록하기':'새로 등록하기'};
    const seek=now=>{const s=line(V.n,NAME),k=++n;R=null;clearTimeout(late);paint();if([...s].length<2)return;late=setTimeout(()=>x.find(s).then(r=>{if(k===n){R=r;paint()}}),now?0:350)};
    const chips=()=>KINDS.map(k=>'<button type="button" data-msk="'+k+'" aria-pressed="'+(V.k===k)+'">'+k+'</button>').join('');
    function form(){
      step='form';bad='';
      shell('새로 등록하기','<div class="dEdB msB"><label>가게 이름<input name="n" maxlength="'+NAME+'" autocomplete="off" value="'+e(line(V.n,NAME))+'"></label><div class="msL"><b>위치</b><form class="msG"><input name="g" type="search" autocomplete="off" enterkeyhint="search" aria-label="동네나 길 이름으로 지도 옮기기" placeholder="동네, 길 이름"><button>이동</button></form></div><div class="plM"><div></div><i aria-hidden="true"></i></div><p class="msP">지도를 움직여 가게에 핀을 맞춰 주세요.</p><div class="msL"><b>음식 종류</b></div><div class="msK" role="group" aria-label="음식 종류">'+chips()+'</div><label>한마디<input name="s" maxlength="'+SAY+'" autocomplete="off" placeholder="비워도 돼요" value="'+e(V.s)+'"></label><p class="pkF">승인되면 가보니에 로그인한 사람에게 이름, 위치, 종류, 한마디가 보여요. 누가 올렸는지는 관리자만 봐요.</p><p class="pkF">돈이나 할인을 받은 가게는 올릴 수 없어요. <a href="shop/">내 가게라면 사장님 등록</a></p></div>','<p class="pkBad" role="alert"></p><button type="button" class="dGo" data-mssend>승인 요청하기</button>');
      const box=d.querySelector('.plM');x.map(box,V.ll||x.at(),ll=>{V.ll=ll;V.moved=true;d.querySelector('.msP').textContent='핀 자리로 등록돼요.';warn()}).then(m=>{map=m},()=>{box.hidden=true;d.querySelector('.msP').textContent='지도를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.'})
    }
    const warn=(t='')=>{bad=t;const b=d.querySelector('.pkBad');if(b)b.textContent=t};
    async function send(b){
      if(busy)return;const w=wrong(V);if(w){warn(w[1]);(w[0]==='ll'?d.querySelector('.plM'):w[0]==='k'?d.querySelector('.msK'):d.querySelector('.msB [name='+w[0]+']'))?.scrollIntoView({block:'center'});return}
      busy=true;b.disabled=true;b.textContent='보내는 중';
      try{
        const t=await x.twin({name:line(V.n,NAME),lat:V.ll[0],lng:V.ll[1]}).catch(()=>null);
        if(t&&!await x.ask('바로 옆에 “'+t.name+'”가 이미 있어요. 다른 가게인가요?','다른 가게예요')){return}
        if(u!==x.me())return;await sv.send(V);await load().catch(()=>{});keep();tell();Object.assign(V,{n:'',k:'',s:'',ll:null,moved:false});R=null;find();x.toast('승인을 요청했어요')
      }catch(z){warn(z?.message==='full'?WAIT+'곳까지 기다릴 수 있어요. 승인된 뒤에 더 올려 주세요.':'보내지 못했어요. 잠시 뒤 다시 눌러 주세요.')}
      finally{busy=false;if(b.isConnected){b.disabled=false;b.textContent='승인 요청하기'}}
    }
    d.addEventListener('input',ev=>{const k=ev.target.name;if(k==='n'||k==='s'){V[k]=ev.target.value;if(step==='find')seek();else if(bad)warn()}});
    d.addEventListener('submit',ev=>{ev.preventDefault();const g=ev.target.querySelector('[name=g]');if(!g){seek(true);d.querySelector('input').blur();return}
      const s=g.value.trim();g.blur();if(s.length<2||!map)return;x.go(s).then(ll=>{if(!d.isConnected||step!=='form')return;if(ll)map(ll);else x.toast('찾지 못했어요. 다른 이름으로 적어 주세요.')})});
    d.addEventListener('cancel',ev=>{if(step==='form'){ev.preventDefault();find();seek(true)}});
    d.addEventListener('click',async ev=>{
      if(ev.target===d&&step==='find'){d.close();return}const b=ev.target.closest('button');if(!b)return;const D=b.dataset;
      if('msx' in D){if(step==='form'){find();seek(true)}else d.close()}
      else if('msnew' in D){
        // 바뀐 개인정보 안내에 동의하기를 미룬 사람은 동의한 뒤에 올린다. 앱을 다시 열면 동의 화면이 나온다.
        if(sv.agreed?.()===false){if(await x.ask('등록하려면 바뀐 개인정보 안내에 동의해야 해요.','동의 화면 열기'))location.reload();return}
        form()}
      else if(D.msk){V.k=D.msk;d.querySelectorAll('[data-msk]').forEach(c=>c.setAttribute('aria-pressed',c===b));if(bad)warn()}
      else if('mssend' in D)send(b);
      else if(D.mshit){const p=R?.L[+D.mshit];if(p){d.close();x.show(p)}}
      else if(D.msgo){const r=S.L.find(r=>r.id===D.msgo);if(r){d.close();x.show(shape(r.id,r.spot))}}
      else if(D.msdel){const r=S.L.find(r=>r.id===D.msdel);if(!r||busy)return;if(r.st==='ok'&&!await x.ask('“'+r.spot.n+'”을 내려 달라고 할까요? 관리자가 확인하고 내려요.','내리기'))return;busy=true;b.disabled=true;
        try{if(r.st==='ok')await sv.off(r);else await sv.drop(r.id);await load();keep();paint()}catch{x.toast('잠시 뒤 다시 눌러 주세요.');b.disabled=false}finally{busy=false}}
    });
    find();if(q)seek(true);
    load().then(()=>{keep();paint()},()=>{})
  }
  // 가게 창의 한 칸: 한마디와, 틀렸을 때 알리는 단추
  const WHY=['가게가 없어요','위치나 이름이 달라요','광고예요','개인 정보가 보여요'];
  const note=p=>'<div class="msN">'+(p.say?'<q>'+e(p.say)+'</q>':'')+'<p>회원이 알려 준 곳이에요. 지금 여는지는 가기 전에 확인하세요. <button type="button" data-msflag="'+e(p.id)+'">신고</button></p></div>';
  function flag(p){const d=document.createElement('dialog');d.className='ofAsk ofWhy';d.setAttribute('aria-label','신고하기');d.innerHTML='<h2>신고 이유</h2>'+WHY.map((w,i)=>'<button type="button" data-w="'+i+'">'+w+'</button>').join('')+'<button type="button" class="no">취소</button>';
    d.onclick=async ev=>{const b=ev.target.closest('button');if(!b){if(ev.target===d)d.close();return}const w=WHY[b.dataset.w];d.close();if(!w)return;try{await x.report('[나만의 맛집 신고] '+p.name+' ('+p.id+') · '+w);x.toast('신고했어요')}catch{x.toast('잠시 뒤 다시 눌러 주세요.')}};d.onclose=()=>d.remove();document.body.append(d);d.showModal()}
  return{S,row,start,note,flag,load}
}
const CSS=`
html[data-design] body .msD .msF input:not(#_):not(#__):not(#___){width:100%;height:50px;margin:0;padding:0 16px;border:0;border-radius:14px;background:#F7F4F2;color:#1D1B1A;font-size:17px!important;box-sizing:border-box}.msD .msF{flex:none;padding:0 20px 10px}
.msD .ms-ok{color:#1D7A46}.msD .ms-no{color:#CF3419}
.msB label,.msB .msL b{display:block;margin:0;font-size:14px;font-weight:700;color:#1D1B1A}.msB label+label,.msB .msL{margin-top:16px}
html[data-design] body .msB label input:not(#_):not(#__):not(#___){display:block;width:100%;height:50px;margin:6px 0 0;padding:0 16px;border:0;border-radius:14px;background:#F7F4F2;color:#1D1B1A;font-size:16px!important;font-weight:500;box-sizing:border-box}
.msB .msL{display:flex;align-items:center;gap:12px;margin-bottom:8px}.msB .msG{display:flex;flex:1;gap:6px;min-width:0}
html[data-design] body .msB .msG input:not(#_):not(#__):not(#___){flex:1;min-width:0;height:44px;margin:0;padding:0 12px;border:0;border-radius:12px;background:#F7F4F2;font-size:16px!important;box-sizing:border-box}
html[data-design] body .msB .msG button:not(#_):not(#__):not(#___){flex:none;width:auto;height:44px;min-height:44px!important;padding:0 14px!important;border:0;border-radius:12px;background:#F7F4F2;color:#1D1B1A;font-size:14px!important;font-weight:700!important}
.msB .plM{border-radius:14px;overflow:hidden}.msB .msP{margin:8px 0 0;font-size:14px;color:#716B67}
.msB .msK{display:flex;flex-wrap:wrap;gap:6px}
html[data-design] body .msB .msK button:not(#_):not(#__):not(#___){flex:none;width:auto;height:44px;min-height:44px!important;padding:0 14px!important;border:0;border-radius:22px;background:#F7F4F2;color:#1D1B1A;font-size:14px!important;font-weight:500!important}
html[data-design] body .msB .msK [aria-pressed=true]:not(#_):not(#__):not(#___){background:#1D1B1A;color:#fff;font-weight:700!important}
.msB .msK+label{margin-top:16px}.msB .pkF a{color:#1D1B1A;font-weight:700}.msD .plVF .pkBad{margin:0 0 8px;font-size:14px;color:#CF3419}.msD .plVF .pkBad:empty{display:none}
.msN{margin:4px 0 14px}.msN q{display:block;margin:0 0 6px;font-size:16px;line-height:1.5;color:#1D1B1A;quotes:none}.msN p{margin:0;font-size:13px;line-height:19px;color:#716B67}
html[data-design] body #p-apt .msN button:not(#_):not(#__):not(#___){display:inline;width:auto;min-height:0!important;margin:0;padding:8px 6px!important;border:0!important;background:none!important;color:#716B67!important;font-size:13px!important;text-decoration:underline;box-shadow:none!important}
html[data-design] body #p-apt .rkS+.pkTo+.pkTo:not(#_):not(#__):not(#___){width:calc(100% - 40px);margin:0 20px}
.msD .msR{display:flex;align-items:center;flex:1;min-width:0;min-height:60px}.msD .msR b,.msD .msR small{display:block}.msD .msR b{font-size:16px;font-weight:500;line-height:1.4}.msD .msR small{font-size:13px;line-height:19px}.msD .msR small:not(.ms-no){color:#716B67}
html[data-design] body .msD .dGo:disabled:not(#_):not(#__):not(#___){background:#F0ECE9!important;color:#A39C97!important}
.mfMs{margin:8px 0 0}
`;
return{ON,WAIT,MAX,KINDS,clean,wrong,shape,reader,state,SAYS,member,keeper,view,CSS}
});
