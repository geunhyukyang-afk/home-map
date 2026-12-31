// 추천 맛집: 다녀온 가게를 본인이 고른 것만 다른 사람에게 보인다.
// 가게 이름은 공공 자료의 이름이거나 본인이 적은 이름(nn)이다. 카카오에서 찾은 이름은 올리지 않는다. 예전에 올린 것은 그대로 둔다.
// 밖으로 나가는 것은 가게 이름, 시군구, 음식 종류, 한마디와 별명뿐이다. 사진, 간 날, 점수, 함께 간 사람, 좌표, 장소 번호는 싣지 않는다.
// 서버 규칙(picks, pickflags, pickhold, pickads, pickday)은 app/firestore.rules에 있다. core.js의 PICKON을 끄면 아무것도 부르지 않고 아무것도 보이지 않는다.
(function(root,make){const m=make();if(typeof module==='object'&&module.exports)module.exports=m;else root.PickShare=m})(typeof self!=='undefined'?self:this,()=>{
'use strict';
// DAY: 하루에 새로 추천할 수 있는 수. 광고 신고는 서로 다른 세 사람이 되면 모두에게 가린다. 둘 다 서버 규칙(firestore.rules)이 같은 수로 다시 막는다.
const TOP=10,SPOTS=20,AREAMAX=500,MINE=1000,SAY=40,FEW=5,DAY=10;
const HOME_M=1000,WORK_M=500;
const neat=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
// 가게 하나를 가리키는 이름표. 시군구와 가게 이름으로만 만들고, 서버 규칙이 같은 셈으로 다시 확인한다. 그래서 한 사람은 한 가게를 한 번만 올릴 수 있다.
const flat=s=>neat(s).replace(/[\s/.]/g,'').toLowerCase();
const keyOf=(n,ar)=>flat(ar)+'|'+flat(n);
const far=([a,b],[c,d])=>{const r=Math.PI/180,s=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(s)))};
// 가게 이름 자리에 본인이 적은 말이 들어 있을 때. 한꺼번에 열 때는 빼고, 한 곳씩 추천할 때는 본인이 보고 고른다.
const ODD=/우리\s*집|내\s*집|자취|본가|처가|시댁|친정|회사|사무실|직장|\d{2,4}[-\s]\d{3,4}|\d+동\s*\d+호|@|https?:/;
// 보이면 안 되는 까닭. 빈 글이면 열 수 있다. g.spots는 [위도, 경도, 몇 미터], g.dongs는 사는 동 이름, g.names는 두 사람의 이름이다.
function why(x,g,auto){
  if(!x||x.home)return 'home';
  if(x.c!=='food'&&x.c!=='cafe')return 'kind';
  if(auto&&x.bad)return 'bad';
  if(!x.ar||!flat(x.n))return 'addr';
  if((g.spots||[]).some(([a,b,m])=>x.ll&&far([a,b],x.ll)<m)||(g.dongs||[]).some(d=>d&&(' '+x.addr+' ').includes(' '+d+' ')))return 'near';
  if((g.names||[]).some(n=>flat(n).length>1&&flat(x.n).includes(flat(n))))return 'name';
  if(auto&&ODD.test(x.n))return 'name';
  return auto&&x.no?'noname':''
}
// 같은 가게는 한 번만. 열 수 있는 것과 뺀 까닭별 수를 돌려준다.
function sift(L,g){
  const ok=new Map(),cut={};
  for(const x of L){const w=why(x,g,true);if(w){cut[w]=(cut[w]||0)+1;continue}const k=keyOf(x.n,x.ar);if(!ok.has(k))ok.set(k,{...x,k})}
  return {ok:[...ok.values()],cut}
}
// 한마디: 주소, 전화, 링크, 이름은 남기지 못한다. 고칠 까닭이 있으면 bad에 적는다.
function said(s,names=[]){
  const t=neat(s);
  if([...t].length>SAY)return {t,bad:SAY+'자까지 적을 수 있어요'};
  if(/https?:|www\.|\.(com|net|kr|co)\b|@|\d{2,4}[-.\s]?\d{3,4}[-.\s]?\d{4}|카톡|오픈채팅/i.test(t))return {t,bad:'링크와 연락처는 적을 수 없어요'};
  if(names.some(n=>flat(n).length>1&&flat(t).includes(flat(n))))return {t,bad:'이름은 적을 수 없어요'};
  return {t,bad:''}
}
// 직접 적은 가게 이름. 다른 사람에게 보이므로 연락처, 링크, 사람 이름은 받지 않는다.
function named(s,names=[]){
  const t=neat(s),n=[...t].length;
  if(!flat(t))return {t,bad:'가게 이름을 적어 주세요'};
  if(n>40||said(t.slice(0,SAY)).bad)return {t,bad:'가게 이름만 적어 주세요'};
  if(names.some(n=>flat(n).length>1&&flat(t).includes(flat(n))))return {t,bad:'사람 이름은 적을 수 없어요'};
  return {t,bad:''}
}
const rowOf=(x,r=0,s='')=>({k:keyOf(x.n,x.ar),n:neat(x.n).slice(0,40),ar:neat(x.ar),c:x.c,t:neat(x.t).slice(0,14),s:r?neat(s):'',r:r?1:0});
const okRow=p=>!!p&&p.on===1&&typeof p.uid==='string'&&typeof p.n==='string'&&typeof p.ar==='string'&&['food','cafe'].includes(p.c)&&p.k===keyOf(p.n,p.ar);
// 많이 추천받은 곳: 추천을 누른 사람 수로만 센다. 열기만 한 곳은 세지 않고, 막은 사람과 신고한 것은 뺀다. 수를 보태거나 고치지 않는다.
function tally(L,walls=new Set(),hid=new Set()){
  const M=new Map();
  for(const p of L){if(!okRow(p)||p.r!==1||walls.has(p.uid)||hid.has(p.uid+'_'+p.k))continue;
    const o=M.get(p.k)||{k:p.k,n:p.n,ar:p.ar,c:p.c,t:String(p.t||''),who:[]};if(!o.who.some(w=>w.u===p.uid))o.who.push({u:p.uid,s:String(p.s||'')});M.set(p.k,o)}
  return [...M.values()].map(o=>({...o,num:o.who.length,s:o.who.find(w=>w.s)?.s||''})).sort((a,b)=>b.num-a.num||!a.s-!b.s||a.n.localeCompare(b.n,'ko'))
}
// 자주 가는 곳: 그 가게를 열거나 추천한, 그러니까 다녀온 사람 수로만 센다. 다섯 사람이 안 되면 싣지 않는다. 몇 번, 언제 갔는지는 받지 않아서 알 수 없다.
function often(L,walls=new Set(),hid=new Set()){
  const M=new Map(),all=new Set();
  for(const p of L){if(!okRow(p)||walls.has(p.uid)||hid.has(p.uid+'_'+p.k))continue;all.add(p.uid);const o=M.get(p.k)||{k:p.k,n:p.n,ar:p.ar,c:p.c,t:String(p.t||''),who:new Set()};o.who.add(p.uid);M.set(p.k,o)}
  return {of:all.size,L:[...M.values()].filter(o=>o.who.size>=FEW).map(({who,...o})=>({...o,num:who.size,freq:1})).sort((a,b)=>b.num-a.num||a.n.localeCompare(b.n,'ko')).slice(0,TOP*2)}
}

// 오늘 새로 추천한 수. 한국 날짜로 바뀌면 0부터 센다.
const dayOf=t=>new Date(t+324e5).toISOString().slice(0,10);
const usedOf=(d,t)=>d&&d.t&&dayOf(d.t)===dayOf(t)?+d.n||0:0;

// 서버와 주고받는 일. now()는 이 계정이 그대로일 때만 값을 준다.
function server(fdb,now,stamp,plus=u=>[u]){
  const at=()=>{const x=now();if(!x?.uid)throw Error('session');return x},rows=q=>q.docs.map(d=>d.data()),P=fdb.collection('picks');
  const send=async(L,n,put)=>{const G=[];for(let i=0;i<L.length;i+=n)G.push(L.slice(i,i+n));
    for(let i=0;i<G.length;i+=4){at();await Promise.all(G.slice(i,i+4).map(g=>{const w=fdb.batch();for(const x of g)put(w,x);return w.commit()}))}};
  return{
    area:async ar=>rows(await P.where('ar','==',ar).where('on','==',1).limit(AREAMAX).get()),
    of:async u=>rows(await P.where('uid','==',u).where('on','==',1).limit(MINE).get()),
    mine:async()=>rows(await P.where('uid','==',at().uid).get()),
    // 규칙이 가게마다 문서를 하나씩 더 읽으므로(한 묶음에 스무 번까지) 열다섯 곳씩 나눠 보낸다.
    put:async L=>{const u=at().uid;await send(L,15,(w,x)=>w.set(fdb.doc('picks/'+u+'_'+x.k),{...x,uid:u,on:1}))},
    // 새로 추천할 때는 오늘 센 수를 같은 묶음에서 하나 올린다. 열 곳을 넘으면 'full'을 던진다. 이미 추천한 곳의 한마디를 고칠 때는 put을 쓴다.
    async add(x){const u=at().uid,R=fdb.doc('pickday/'+u),s=await R.get({source:'server'}),d=s.exists?s.data():null,n=usedOf(d&&{n:d.n,t:d.at?.toMillis?.()||0},Date.now());
      if(n>=DAY)throw Error('full');at();const w=fdb.batch();w.set(R,{n:n+1,k:x.k,at:stamp()});w.set(fdb.doc('picks/'+u+'_'+x.k),{...x,uid:u,on:1});await w.commit();return DAY-n-1},
    drop:async K=>{const u=at().uid;await send(K,200,(w,k)=>w.delete(fdb.doc('picks/'+u+'_'+k)))},
    // 날이 지난 하루 추천 수는 앱을 열 때 지운다.
    tidy:async()=>{const r=fdb.doc('pickday/'+at().uid),s=await r.get(),t=s.exists&&s.data().at?.toMillis?.();if(t&&dayOf(t)!==dayOf(Date.now())){at();await r.delete()}},
    // 신고로 가려진 내 가게의 표시. 계정을 지울 때만 함께 지울 수 있다.
    holds:async()=>(await fdb.collection('pickhold').where('uid','==',at().uid).get({source:'server'})).docs.map(d=>d.ref),
    // k가 now(집이나 개인 정보가 드러남)면 모두에게 바로 가리고 다시 올리지 못하게 한다. ad(광고)는 서로 다른 세 사람째일 때 가린다. 나머지는 신고한 사람에게만 안 보인다.
    // 몇 번째인지는 신고한 사람에게 알려 주지 않으므로, 가리기까지 한 묶음으로 먼저 보내 보고 규칙이 막으면 신고만 보낸다.
    async flag(p,k,say){const u=at().uid,id=p.uid+'_'+p.k;
      const go=async hide=>{at();const w=fdb.batch();w.set(fdb.doc('pickflags/'+id+'_'+u),{by:u,pick:id,k,why:String(say||'').slice(0,200),at:stamp()});if(k==='ad')w.set(fdb.doc('pickads/'+id),{by:plus(u)},{merge:true});if(hide){w.set(fdb.doc('pickhold/'+id),{uid:p.uid});w.update(fdb.doc('picks/'+id),{on:0})}await w.commit()};
      if(k!=='ad')return go(k==='now');
      try{await go(true)}catch(e){if(e?.code!=='permission-denied')throw e;await go(false)}},
    hid:async()=>new Set(rows(await fdb.collection('pickflags').where('by','==',at().uid).get()).map(x=>x.pick)),
    // 연결을 끊거나 탈퇴할 때 모두 내린다.
    // 오늘 센 수는 별명까지 지운 뒤(탈퇴)에만 바로 지워진다. 연결만 끊으면 남고, 다음 날부터 지울 수 있다.
    async close(){const u=at().uid;await this.drop((await this.mine()).map(p=>p.k));await fdb.doc('pickday/'+u).delete().catch(()=>{})}
  }
}

const THUMB='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21H4.500A1.500 1.500 0 0 1 3 19.500v-8A1.500 1.500 0 0 1 4.500 10H7zM9 21h7.600a3 3 0 0 0 2.900-2.300l1.400-5.500A2.500 2.500 0 0 0 18.500 10H14V5.500A2.500 2.500 0 0 0 11.500 3L9 10z"/></svg>';
const AGAIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500"/></svg>';
const ASIDE=[[0,0],[0,-26],[0,28],[30,0],[-30,0],[34,-26],[-34,-26],[34,28],[-34,28],[0,-46],[52,0],[-52,0],[0,48]];
const guOf=ar=>String(ar||'').split(' ').at(-1);

// 화면. x는 앱이 빌려주는 것: esc, me, toast, ask, items(내가 간 가게), guard(집과 직장), find, show, add, areas, feed(별명, 팔로우, 막기), draw
function view(sv,x){
  const S={},e=s=>x.esc(String(s??'')),say=t=>x.toast(t),fail=()=>say('잠시 뒤 다시 눌러 주세요.');
  const wipe=u=>Object.assign(S,{uid:u,on:{mine:true,pick:false,freq:false},area:new Map(),tie:null,nick:new Map(),mine:null,spot:new Map(),busy:false,Q:[],n:0,guard:null,synced:false,ties:null,wait:null});
  const fresh=()=>{const u=x.me();if(S.uid!==u)wipe(u);return u};wipe(x.me());
  const keep=(M,k,f)=>{if(!M.has(k)){const o={v:null,p:null};M.set(k,o);o.p=f().then(v=>{o.v=v;return v},z=>{M.delete(k);throw z})}return M.get(k)};
  const ties=()=>S.tie||=Promise.all([x.feed.ties(),sv.hid()]).then(([t,h])=>S.ties={fo:t.fo,walls:t.walls,hid:h}).catch(z=>{S.tie=null;throw z});
  const nick=u=>keep(S.nick,u,()=>x.feed.nick(u).then(n=>n||'별명 없음'));
  const areaNow=ar=>keep(S.area,ar,()=>sv.area(ar));
  // 센 것은 받은 자료, 막은 사람, 신고가 그대로인 동안 다시 세지 않는다.
  const picks=ar=>{const o=S.area.get(ar),t=S.ties;if(!o?.v||!t)return null;const k=t.walls.size+'|'+t.hid.size;if(o.k!==k){o.k=k;o.T=tally(o.v,t.walls,t.hid);o.F=often(o.v,t.walls,t.hid)}return o.T};
  const freq=ar=>picks(ar)?S.area.get(ar).F:null;
  const got=ar=>Promise.all([areaNow(ar).p,ties()]);
  const mineNow=()=>S.mine?Promise.resolve(S.mine):sv.mine().then(L=>S.mine=new Map(L.map(p=>[p.k,p])));
  // 내가 올린 것이 바뀌면 그 동네만 다시 받는다.
  const stale=K=>{for(const ar of new Set(K.map(k=>[...S.area.keys()].find(a=>k.startsWith(flat(a)+'|'))).filter(Boolean)))S.area.delete(ar)};
  const guard=()=>S.guard||=x.guard().catch(z=>{S.guard=null;throw z});

  // 한 가게를 가리킬 수 있는 이름표: 새 이름과 예전에 올린 이름. 둘 다 같은 가게로 본다.
  const nn=i=>i.nn||x.nn?.(i)||null,keys=i=>[...new Set([nn(i)?.n,i.n].filter(Boolean).map(n=>keyOf(n,i.ar)))];
  const mineOf=i=>{const L=keys(i).map(k=>S.mine?.get(k)).filter(Boolean);return L.find(p=>p.on===0)||L[0]||null};
  // 가게 자리는 저장된 것이 없어서 볼 때 찾는다. 내가 간 곳이면 내 기록의 자리를 쓴다. 한 번에 네 곳씩만 묻는다.
  const spot=o=>keep(S.spot,o.k,()=>{const m=x.items().find(i=>keys(i).includes(o.k));if(m?.place)return Promise.resolve(m.place);
    return new Promise(ok=>{S.Q.push([o,ok]);pump()})});
  function pump(){while(S.n<4&&S.Q.length){const [o,ok]=S.Q.shift(),q=S;q.n++;x.find(o).catch(()=>null).then(p=>{q.n--;ok(p);pump()})}}

  // 지도에 놓을 것. 켠 것만, 지도가 있는 시군구 가까운 셋까지, 시군구마다 위의 스무 곳만 찾는다.
  function layer(ll,lv,cat,kind){
    fresh();if(!S.on.pick&&!S.on.freq)return [];
    const A=x.areas(ll),out=new Map();
    for(const ar of A){
      if(lv<9&&!S.area.get(ar)?.v&&!S.wait?.has(ar)){(S.wait||=new Set()).add(ar);got(ar).then(()=>x.draw(),()=>{}).finally(()=>setTimeout(()=>S.wait.delete(ar),3e4))}
      const put=(o,f)=>{if(cat!=='all'&&o.c!==cat)return;const s=spot(o);if(!s.v){if(s.p&&!s.on){s.on=1;s.p.then(v=>{if(v)later()})}return}
        if(kind&&x.kind(s.v)!==kind)return;const w=out.get(o.k)||{...s.v,k:o.k,pick:0,freq:0};w[f]=o.num;out.set(o.k,w)};
      if(S.on.pick)(picks(ar)||[]).slice(0,SPOTS).forEach(o=>put(o,'pick'));
      if(S.on.freq)(freq(ar)?.L||[]).slice(0,SPOTS).forEach(o=>put(o,'freq'))
    }
    return [...out.values()]
  }
  let T=0;const later=()=>{clearTimeout(T);T=setTimeout(()=>x.draw(),120)};
  // 표시를 꽂는다. 하트가 있는 가게면 하트에 엄지만 얹고, 멀리서는 가게 수로 모으고, 이름은 가까이에서 자리가 날 때만 붙인다.
  let V=[],NM=new Map();const FL=new Map(),flatOf=n=>{let f=FL.get(n);if(f===undefined)FL.set(n,f=flat(n));return f};
  const mark=o=>(o.pick?THUMB:AGAIN)+(o.pick||o.freq?'<b>'+(o.pick||o.freq)+'</b>':'');
  function lay(box,{ll,lv,cat,kind,xy,W,H,occ,hearts,group}){
    const L=layer(ll,lv,cat,kind),used=new Set(),no=[...occ];V=[];
    const by=NM=new Map(L.map(o=>[flatOf(o.name),o]));
    for(const h of hearts){const b=h.el;if(!b)continue;const M=by.size?h.all.map(z=>[by.get(flatOf(z.name)),z]).filter(([o,z])=>o&&far([o.lat,o.lng],[+z.lat,+z.lng])<150).map(([o])=>o):[],o=M[0];let i=b.querySelector(':scope>.pkB');
      if(!o){i?.remove();continue}M.forEach(o=>used.add(o.k));if(!i){i=document.createElement('em');i.className='pkB';b.append(i)}const t=h.all.length>1?(M.some(o=>o.pick)?THUMB:AGAIN):mark(o);if(i._h!==t){i._h=t;i.innerHTML=t}}
    const R=L.filter(o=>!used.has(o.k));
    for(const g of lv>5?group(R,lv):R.map(o=>({L:[o],n:1,lat:o.lat,lng:o.lng}))){const q=xy(g.lat,g.lng);if(q.x<-60||q.y<-60||q.x>W+60||q.y>H+60)continue;V.push({g,q,w:g.n>1?52:42})}
    V.sort((a,b)=>b.g.L[0].pick-a.g.L[0].pick);
    const box4=v=>[v.q.x-v.w/2,v.q.y-14,v.q.x+v.w/2,v.q.y+14],hit=(b,o)=>o[0]<b[2]&&o[2]>b[0]&&o[1]<b[3]&&o[3]>b[1];
    // 이미 놓인 것과 겹치면 조금 비키고, 그래도 겹치면 쉬게 한다. 다가가면 나온다.
    V=V.filter(v=>{for(const [dx,dy] of ASIDE){const t={...v,q:{x:v.q.x+dx,y:v.q.y+dy}},b=box4(t);if(!no.some(o=>hit(b,o))){v.q=t.q;no.push(b);return true}}return false});
    if(lv<=4)for(const v of V){if(v.g.n>1)continue;const t=[...v.g.L[0].name],s=t.length>11?t.slice(0,10).join('')+'…':t.join(''),w=t.slice(0,11).reduce((n,c)=>n+(c.charCodeAt(0)>255?12.5:7.5),6)/2,b=[v.q.x-w,v.q.y+15,v.q.x+w,v.q.y+32];if(b[0]<4||b[2]>W-4||no.some(o=>hit(b,o)))continue;no.push(b);v.t=s}
    const key=V.map(v=>v.g.L[0].k+v.g.n+(v.t||'')+v.g.L[0].pick+'/'+v.g.L[0].freq).join();
    if(box._k!==key){box._k=key;box.innerHTML=V.map((v,i)=>{const o=v.g.L[0],m=v.g.n>1,p=m?v.g.L.some(z=>z.pick):o.pick;return '<button type="button" class="pkP'+(p?'':' fr')+'" data-pkp="'+i+'" aria-label="'+e(m?(p?'추천 맛집 ':'자주 가는 곳 ')+v.g.n+'곳, 누르면 가까이 봐요':o.name+(o.pick?' · 추천 '+o.pick+'명':'')+(o.freq?' · 다녀온 사람 '+o.freq+'명':''))+'"><i>'+(m?(p?THUMB:AGAIN)+'<b>'+v.g.n+'곳</b>':mark(o))+'</i>'+(v.t?'<span>'+e(v.t)+'</span>':'')+'</button>'}).join('')}
    V.forEach((v,i)=>{const b=box.children[i];b.style.left=v.q.x+'px';b.style.top=v.q.y+'px'})
  }

  const sheet=(label,cls='')=>{const d=document.createElement('dialog');d.className='dEd plVD pkD '+cls;d.setAttribute('aria-label',label);d.onclose=()=>d.remove();document.body.append(d);d.addEventListener('click',ev=>{if(ev.target.closest('[data-pkx]'))d.close()});return d};
  const shell=(d,label,body,foot='')=>{d.innerHTML='<div class="dEdBox"><header><button type="button" data-pkx aria-label="닫기">×</button><b>'+e(label)+'</b></header><div class="dEdB">'+body+'</div>'+(foot?'<div class="plVF">'+foot+'</div>':'')+'</div>';if(!d.open)d.showModal()};
  const wait='<p class="plVN" role="status">불러오는 중</p>',lost='<p class="plVN" role="status">지금은 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>';
  const line=(o,i)=>'<li><button type="button" class="dEdP" data-pkgo="'+e(o.k)+'">'+(i?'<i class="pkN">'+i+'</i>':'')+'<span><b>'+e(o.n)+'</b><small>'+e([o.t||(o.c==='cafe'?'카페':'맛집'),o.freq?'다녀온 사람 '+o.num+'명':o.num?'추천 '+o.num+'명':''].filter(Boolean).join(' · '))+'</small>'+(o.s?'<q>'+e(o.s)+'</q>':'')+'</span></button><button type="button" class="pkAdd" data-pkadd="'+e(o.k)+'" aria-label="'+e(o.n)+' 코스 담기">담기</button></li>';
  const bind=(d,all)=>d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-pkgo],[data-pkadd]');if(!b)return;const o=all().find(o=>o.k===(b.dataset.pkgo||b.dataset.pkadd));if(!o)return;
    b.disabled=true;const p=await spot(o).p.catch(()=>null);b.disabled=false;if(!p){S.spot.delete(o.k);say('지도에서 이 가게를 찾지 못했어요');return}
    if(b.dataset.pkadd){x.add(p);return}document.querySelectorAll('dialog[open]').forEach(z=>z.close());x.show([p],p.name,p.id)});

  // 추천 맛집 열 곳: 많이 추천받은 곳과 자주 가는 곳. 모자란 자리는 채우지 않고, 앱 점수로 고른 곳은 따로 적는다.
  function top(ar){
    fresh();const d=sheet('추천 맛집','pkTop'),T=guOf(ar)+' 추천 맛집';let tab='pick',L=[],A=[],bad=false,ok=false;
    const draw=()=>{const P=picks(ar)||[],F=freq(ar)||{L:[]};L=(tab==='pick'?P:F.L).slice(0,TOP);const has=new Set(L.map(o=>flat(o.n)));A=L.length<TOP?x.scored(ar).filter(o=>!has.has(flat(o.n))).slice(0,5):[];
      const people=tab==='pick'?new Set(P.flatMap(o=>o.who.map(w=>w.u))).size:F.of;
      shell(d,T,'<div class="pkTab" role="tablist">'+[['pick','많이 추천받은'],['freq','자주 가는']].map(([k,t])=>'<button type="button" role="tab" data-pktab="'+k+'" aria-selected="'+(k===tab)+'">'+t+'</button>').join('')+'</div>'+
       (bad?lost:!ok?wait:(L.length?'<ol>'+L.map((o,i)=>line(o,i+1)).join('')+'</ol><p class="pkF">'+(tab==='pick'?'추천한 '+people+'명':'맛집을 열어 준 '+people+'명')+' · '+e(x.today().replace(/-/g,'.'))+' 기준</p>':'<p class="plVN">'+(tab==='pick'?'아직 추천한 사람이 없어요.':'맛집을 열어 준 사람이 더 모이면 순위가 나와요.')+'</p>')+
        (A.length?'<h3>앱 점수로 고른 곳</h3><ul>'+A.map(o=>'<li><button type="button" class="dEdP" data-pkapp="'+e(o.id)+'"><span><b>'+e(o.n)+'</b><small>'+e(o.t)+'</small></span></button></li>').join('')+'</ul>':'')))};
    bind(d,()=>L);d.addEventListener('click',ev=>{const t=ev.target.closest('[data-pktab]'),a=ev.target.closest('[data-pkapp]');if(t){tab=t.dataset.pktab;draw()}if(a){const o=A.find(o=>o.id===a.dataset.pkapp);if(o){document.querySelectorAll('dialog[open]').forEach(z=>z.close());x.show([o.place],o.n,o.id)}}});
    draw();got(ar).then(()=>{ok=true},()=>{bad=true}).then(()=>d.isConnected&&draw())
  }

  // 한 사람의 맛집: 그 사람이 연 가게만. 지역을 고르면 지도에서 본다.
  function person(u){
    const me=fresh(),d=sheet('이 사람의 맛집','pkWho');let L=null,ar='',bad=false;
    const draw=()=>{const nm=S.nick.get(u)?.v||'별명 없음',A=[...(L||[]).reduce((m,p)=>m.set(p.ar,(m.get(p.ar)||0)+1),new Map())].sort((a,b)=>b[1]-a[1]);if(!ar&&A[0])ar=A[0][0];
      const R=(L||[]).filter(p=>p.ar===ar),fo=S.ties?.fo.has(u);
      shell(d,u===me?'내가 연 맛집':nm+'의 맛집',bad?lost:!L?wait:!L.length?'<p class="plVN">열어 둔 맛집이 없어요.</p>':
       (u===me?'':'<div class="pkAct"><button type="button" class="'+(fo?'':'pri')+'" data-pkfo aria-pressed="'+!!fo+'">'+(fo?'팔로잉':'팔로우')+'</button><button type="button" data-pkwall>이 사람 안 보기</button></div>')+
       (A.length>1?'<div class="pkTab pkAr" role="group" aria-label="지역">'+A.map(([a,n])=>'<button type="button" data-pkar="'+e(a)+'" aria-selected="'+(a===ar)+'">'+e(guOf(a))+' '+n+'</button>').join('')+'</div>':'')+
       '<ul>'+R.slice(0,60).map(p=>line({...p,num:0})).join('')+'</ul>'+(R.length>60?'<p class="pkF">'+R.length+'곳 가운데 60곳</p>':''),L?.length?'<button type="button" class="dGo" data-pkmap>지도에서 보기</button>':'')};
    bind(d,()=>L||[]);d.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const D=b.dataset;
      if(D.pkar){ar=D.pkar;draw();return}
      if('pkfo' in D){const on=!S.ties?.fo.has(u);b.disabled=true;try{await x.feed.follow(u,on);on?S.ties.fo.add(u):S.ties.fo.delete(u)}catch{fail()}draw();return}
      if('pkwall' in D){if(!await x.ask('이 사람의 맛집과 추천을 안 볼까요? 상대에게는 알리지 않아요.','안 보기'))return;b.disabled=true;try{await x.feed.wall(u);S.ties.walls.add(u);S.ties.fo.delete(u);d.close();say('이제 안 보여요');x.draw()}catch{fail();b.disabled=false}return}
      if('pkmap' in D){b.disabled=true;b.textContent='찾는 중';const nm=d.getAttribute('aria-label'),R=(await Promise.all(L.filter(p=>p.ar===ar).slice(0,30).map(p=>spot(p).p.catch(()=>null)))).filter(Boolean);
        if(!d.isConnected)return;if(!R.length){draw();say('지도에서 가게를 찾지 못했어요');return}document.querySelectorAll('dialog[open]').forEach(z=>z.close());x.show(R,(u===me?'내가 연 맛집':(S.nick.get(u)?.v||'별명 없음')+'의 맛집'))}});
    draw();Promise.all([sv.of(u),ties().catch(()=>null),nick(u).p.catch(()=>null)]).then(([R])=>{L=R.filter(p=>okRow(p)&&!S.ties?.hid.has(p.uid+'_'+p.k)).sort((a,b)=>b.r-a.r||a.n.localeCompare(b.n,'ko'));if(S.ties?.walls.has(u))L=[]},()=>{bad=true}).then(()=>{if(d.isConnected){draw();d.setAttribute('aria-label',S.nick.get(u)?.v||'맛집')}})
  }

  // 별명이 없으면 먼저 정한다. 창 하나에서 무엇이 보이는지도 함께 읽힌다.
  const NICK='<label>이름 대신 보일 별명<input name="nick" maxlength="12" minlength="2" autocomplete="off" required placeholder="2~12자"></label>';
  const form=(label,html,yes,read)=>new Promise(done=>{const d=document.createElement('dialog');d.className='ofAsk';d.setAttribute('aria-label',label);
    d.innerHTML='<form method="dialog"><h2>'+e(label)+'</h2>'+html+'<p class="pkBad" role="alert"></p><div><button type="button" data-no>취소</button><button class="pri" value="ok">'+yes+'</button></div></form>';let v=null;
    d.querySelector('[data-no]').onclick=()=>d.close();d.querySelector('form').onsubmit=ev=>{const r=read(d);if(r.bad){ev.preventDefault();d.querySelector('.pkBad').textContent=r.bad;return}v=r};d.onclose=()=>{d.remove();done(v)};document.body.append(d);d.showModal()});
  const nickIn=d=>{const i=d.querySelector('[name=nick]');if(!i)return {nk:''};const n=neat(i.value);return n.length>=2&&n.length<=12?{nk:n}:{bad:'별명은 2자에서 12자까지예요'}};
  async function nicked(n){if(!n)return;await x.feed.setNick(n);S.nick.set(S.uid,{v:n,p:Promise.resolve(n)})}

  // 추천하기: 한 곳씩, 본인이 다녀온 가게만. 보일 것을 그대로 보여 준 뒤 누를 때만 올라간다.
  async function recommend(i,btn){
    const u=fresh();if(!i||S.busy)return;S.busy=true;if(btn)btn.disabled=true;
    try{
      const [m,n,g]=await Promise.all([mineNow(),x.feed.nick(u),guard()]);if(u!==x.me())return;
      const was=mineOf(i),pub=was?null:nn(i)||(await x.names([i])).get(i.id)||null,name=was||pub,w=why({...i,n:name?.n||i.n},g,false);if(u!==x.me())return;
      if(was?.on===0){say('신고로 가려진 가게예요');return}
      if(w){say({near:'집이나 직장과 가까운 곳은 추천에서 빼요',name:'가게 이름에 사람 이름이 들어 있어요',addr:'주소를 모르는 곳은 추천할 수 없어요'}[w]||'음식점과 카페만 추천할 수 있어요');return}
      const r=await form('이 가게를 추천할까요?','<p class="pkSee"><b>'+e(name?.n||i.n)+'</b><small>'+e([guOf(i.ar),name?name.t:i.t].filter(Boolean).join(' · '))+'</small></p>'+(name?'':'<label>가게 이름<input name="shop" maxlength="40" autocomplete="off" required placeholder="간판에 적힌 이름"></label>')+'<label>한마디<input name="say" maxlength="'+SAY+'" autocomplete="off" placeholder="비워도 돼요" value="'+e(was?.s||'')+'"></label>'+(n?'':NICK)+
        '<p>가게 이름, 동네, 별명'+(n?' <b>'+e(n)+'</b>':'')+', 한마디만 가보니에 로그인한 사람에게 보여요. 사진, 간 날, 함께 간 사람은 안 보여요. 취소하면 바로 지워져요.</p><p>돈이나 할인을 받은 가게는 추천할 수 없어요.</p>','추천',d=>{const s=said(d.querySelector('[name=say]').value,g.names),f=d.querySelector('[name=shop]'),z=f?named(f.value,g.names):{t:''};return z.bad||s.bad?{bad:z.bad||s.bad}:{s:s.t,shop:z.t,...nickIn(d)}});
      if(!r||u!==x.me())return;await nicked(r.nk);if(!name&&!await x.keep(i,r.shop))throw Error('keep');const row=rowOf({...i,n:name?.n||r.shop,t:name?.t||''},1,r.s),k=row.k;if(was?.r===1)await sv.put([row]);else await sv.add(row);m.set(k,{...row,uid:u,on:1});stale([k]);say('추천했어요')
    }catch(z){z?.message==='full'?say('하루에 '+DAY+'곳까지 추천할 수 있어요. 내일 다시 해 주세요.'):fail()}finally{S.busy=false;if(btn)btn.disabled=false;x.draw(true)}
  }
  async function undo(i,btn){
    const u=fresh(),was=mineOf(i),all=[...(S.mine?.values()||[])].some(p=>p.r!==1);if(!was)return;const k=was.k;btn.disabled=true;
    // 맛집을 열어 둔 사람은 추천만 거두고 가게는 그대로 둔다.
    try{if(all){const row=rowOf(was,0);await sv.put([row]);S.mine.set(k,{...row,uid:u,on:1})}else{await sv.drop([k]);S.mine.delete(k)}stale([k]);say('추천을 취소했어요')}catch{fail()}btn.disabled=false;x.draw(true)
  }

  // 가게 창에 붙는 칸: 누가 추천했는지와 내 추천 단추. 없으면 자리를 만들지 않는다.
  const slot=p=>{fresh();return '<div class="pkS" data-pks="'+e(p.id)+'"></div>'};
  async function fill(el,p,i){
    const u=fresh(),ar=x.area(p);if(!ar)return;const it=i||{id:p.id,n:p.name,ar,place:p};
    try{await Promise.all([got(ar),mineNow(),nn(it)?0:x.names([it],true).catch(()=>{})])}catch{return}if(u!==x.me()||!el.isConnected)return;
    // 같은 가게가 새 이름과 예전 이름으로 나뉘어 있으면 사람 수로 합친다.
    const K=keys(it),who=[...new Map(picks(ar).filter(o=>K.includes(o.k)).flatMap(o=>o.who.map(w=>[w.u,{...w,k:o.k}]))).values()],o={num:who.length},mine=mineOf(it),W=who.slice(0,3);await Promise.all(W.map(w=>nick(w.u).p.catch(()=>null)));if(!el.isConnected)return;
    el.innerHTML=(W.length?'<h3>추천 <b>'+o.num+'명</b></h3>'+W.map(w=>'<div class="pkW"><button type="button" data-pkwho="'+e(w.u)+'"><b>'+e(S.nick.get(w.u)?.v||'별명 없음')+'</b>'+(w.s?'<q>'+e(w.s)+'</q>':'<small>맛집 보기</small>')+'</button>'+(w.u===u?'':'<button type="button" class="pkM" data-pkflag="'+e(w.u)+'" aria-label="신고">신고</button>')+'</div>').join(''):'')+
      (mine?.on===0?'<p class="pkF">신고로 가려졌어요. 문의로 다시 보이게 해 달라고 할 수 있어요.</p>':i&&!why(i,{},false)?'<button type="button" class="pkRec" data-pkrec aria-pressed="'+(mine?.r===1)+'">'+THUMB+(mine?.r===1?'추천했어요':'다른 사람에게 추천하기')+'</button>':'');
    el.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const D=b.dataset;
      if(D.pkwho)person(D.pkwho);else if(D.pkflag)report({uid:D.pkflag,k:W.find(w=>w.u===D.pkflag).k});else if('pkrec' in D)(mine?.r===1?undo:recommend)(i,b)}
  }
  const WHY=[['now','집이나 개인 정보가 드러남'],['ad','광고·협찬'],['etc','가게가 아니거나 거짓'],['etc','욕설·괴롭힘']];
  const report=p=>{const d=document.createElement('dialog');d.className='ofAsk ofWhy';d.setAttribute('aria-label','신고하기');
    d.innerHTML='<h2>신고 이유</h2><p>개인 정보가 드러난 추천은 모두에게 바로 가려져요. 광고는 세 사람이 신고하면 모두에게 가려지고, 나머지는 확인할 때까지 나에게만 안 보여요.</p>'+WHY.map((w,i)=>'<button type="button" data-w="'+i+'">'+w[1]+'</button>').join('')+'<button type="button" class="no">취소</button>';
    d.onclick=async ev=>{const b=ev.target.closest('button');if(!b){if(ev.target===d)d.close();return}const w=WHY[b.dataset.w];d.close();if(!w)return;try{await sv.flag(p,w[0],w[1]);S.ties?.hid.add(p.uid+'_'+p.k);say('신고했어요');x.draw(true)}catch{fail()}};d.onclose=()=>d.remove();document.body.append(d);d.showModal()};

  // 내 맛집 열어 주기: 처음에는 닫혀 있다. 몇 곳이 보이고 몇 곳을 뺐는지 먼저 보여 주고, 한 번 더 물은 뒤에만 연다. 나중에 간 곳은 저절로 열리지 않는다.
  async function gate(){
    const u=fresh(),d=sheet('내 맛집 열어 주기','pkGate');let M,g,Z,n='',q='',sel,step='',busy='';shell(d,'내 맛집 열어 주기',wait);
    try{[M,g,n]=await Promise.all([mineNow(),guard(),x.feed.nick(u)])}catch{if(d.isConnected)shell(d,'내 맛집 열어 주기',lost);return}
    if(u!==x.me()||!d.isConnected)return;
    // 공공 자료에서 이름을 찾은 곳만 한꺼번에 연다. 나머지는 이름을 적어 한 곳씩 추천한다. 이미 연 곳은 그때 이름 그대로 둔다.
    try{const I=x.items();await x.names(I.filter(i=>!nn(i)&&!mineOf(i)&&!why(i,g,true)));Z=sift(I.map(i=>{const v=mineOf(i)||nn(i);return v?{...i,n:v.n,t:v.t}:{...i,no:1}}),g)}catch{if(d.isConnected)shell(d,'내 맛집 열어 주기',lost);return}
    if(u!==x.me()||!d.isConnected)return;const by=new Map(Z.ok.map(i=>[i.k,i]));sel=new Set([...M.keys()].filter(k=>by.has(k)));
    const num=L=>['food','cafe'].map(c=>[c==='food'?'음식점':'카페',L.filter(i=>i.c===c).length]).filter(z=>z[1]).map(z=>z[0]+' '+z[1].toLocaleString()+'곳').join(', ');
    const CUT={bad:'비호감으로 남긴 곳',near:'집이나 직장 가까운 곳',addr:'주소를 모르는 곳',name:'이름에 개인 정보가 있을 수 있는 곳',noname:'이름을 직접 적어야 하는 곳'};
    const out=()=>Object.entries(CUT).filter(([k])=>Z.cut[k]).map(([k,t])=>'<li><span>'+t+'</span><b>'+Z.cut[k].toLocaleString()+'곳</b></li>').join('');
    const row=i=>'<li><label class="pkC"><input type="checkbox" data-pkc="'+e(i.k)+'"'+(sel.has(i.k)?' checked':'')+'><span><b>'+e(i.n)+'</b><small>'+e([guOf(i.ar),i.t].filter(Boolean).join(' · '))+'</small></span></label></li>';
    const list=()=>{const W=q.split(/\s+/).filter(Boolean);return Z.ok.filter(i=>W.every(w=>flat(i.n+i.ar+i.t).includes(flat(w)))).slice(0,80)};
    const draw=()=>{const now=[...M.values()].filter(p=>p.on===1).length;
      if(step==='pick'){shell(d,'고른 곳만 열기','<input type="search" class="pkQ" placeholder="이름, 동네, 종류" aria-label="맛집 찾기" value="'+e(q)+'"><ul class="pkL">'+list().map(row).join('')+'</ul>','<button type="button" class="dGo" data-pkdo="sel"'+(busy?' disabled':'')+'>'+(busy||sel.size.toLocaleString()+'곳 열기')+'</button>');return}
      if(step==='all'){shell(d,'모두 열기','<p class="pkBig">'+(Z.ok.length?num(Z.ok)+'이 보여요':'한꺼번에 열 수 있는 곳이 없어요')+'</p>'+(out()?'<h3>빼는 곳</h3><ul class="pkCut">'+out()+'</ul>':'')+(g.unsure?'<p class="pkF">'+e(g.unsure)+'</p>':'')+'<p class="pkF">앞으로 가는 곳은 저절로 열리지 않아요.</p><button type="button" class="dEdS" data-pkgate="pick">하나씩 보고 빼기</button>','<button type="button" class="dGo" data-pkdo="all"'+(busy||!Z.ok.length?' disabled':'')+'>'+(busy||Z.ok.length.toLocaleString()+'곳 열기')+'</button>');return}
      shell(d,'내 맛집 열어 주기','<p class="pkBig">'+(now?now.toLocaleString()+'곳이 보여요':'지금은 아무에게도 안 보여요')+'</p><ul class="pkSay"><li><b>보여요</b>가게 이름, 동네, 음식 종류, 별명</li><li><b>안 보여요</b>사진, 간 날, 점수, 함께 간 사람</li></ul><p class="pkF">가보니에 로그인한 사람에게 보여요. 다녀온 사람 수로 순위에도 들어가요. 닫으면 바로 지워지고, 열지 않아도 앱은 그대로 쓸 수 있어요.</p><ul class="pkGo">'+
        '<li><button type="button" class="dEdP" data-pkgate="pick"><span><b>고른 곳만 열기</b><small>하나씩 골라요</small></span></button></li><li><button type="button" class="dEdP" data-pkgate="all"><span><b>모두 열기</b><small>몇 곳인지 먼저 보여 드려요</small></span></button></li>'+
        (now?'<li><button type="button" class="dEdP" data-pkwho="'+e(u)+'"><span><b>남에게 보이는 모습</b></span></button></li><li><button type="button" class="dEdP" data-pkdo="shut"'+(busy?' disabled':'')+'><span><b>'+(busy||'모두 닫기')+'</b><small>추천도 함께 내려가요</small></span></button></li>':'')+'</ul>')};
    // 고른 것과 서버에 있는 것을 견줘 바뀐 것만 보낸다. 방문 횟수는 연 가게 것만 남긴다.
    const save=async want=>{const W=new Set(want.map(i=>i.k)),add=want.filter(i=>!M.has(i.k)).map(i=>rowOf(i)),del=[...M.keys()].filter(k=>!W.has(k));
      await sv.drop(del);del.forEach(k=>M.delete(k));for(let i=0;i<add.length;i+=60){busy=(i+Math.min(60,add.length-i))+'/'+add.length;if(d.isConnected)draw();const G=add.slice(i,i+60);await sv.put(G);G.forEach(r=>M.set(r.k,{...r,uid:u,on:1}))}
      stale([...del,...add.map(r=>r.k)])};
    d.addEventListener('input',ev=>{if(!ev.target.matches('.pkQ'))return;q=ev.target.value.trim();d.querySelector('.pkL').innerHTML=list().map(row).join('')});
    d.addEventListener('change',ev=>{const k=ev.target.dataset?.pkc;if(!k)return;ev.target.checked?sel.add(k):sel.delete(k);const b=d.querySelector('[data-pkdo=sel]');if(b)b.textContent=sel.size.toLocaleString()+'곳 열기'});
    d.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const D=b.dataset;
      if(D.pkwho){person(D.pkwho);return}
      if(D.pkgate){if(D.pkgate==='pick'&&step==='all')sel=new Set(by.keys());step=D.pkgate;draw();return}
      if(!D.pkdo||busy)return;const k=D.pkdo,want=k==='shut'?[]:k==='all'?Z.ok:[...sel].map(z=>by.get(z)).filter(Boolean);
      if(k==='shut'){if(!await x.ask('연 맛집과 추천을 모두 내릴까요?','모두 닫기'))return}
      else{const r=await form(want.length.toLocaleString()+'곳을 열까요?','<p>'+num(want)+'이 가보니에 로그인한 사람 누구에게나 보여요. 언제든 닫을 수 있어요.</p>'+(n?'<p>별명 <b>'+e(n)+'</b></p>':want.length?NICK:''),'열기',nickIn);if(!r)return;if(r.nk){try{await nicked(r.nk);n=r.nk}catch{fail();return}}}
      if(u!==x.me())return;busy=k==='shut'?'닫는 중':'여는 중';draw();try{await save(want);say(k==='shut'?'모두 닫았어요':'열었어요')}catch{S.mine=null;fail()}busy='';step='';sel=new Set([...M.keys()]);if(d.isConnected)draw();x.draw(true)});
    draw()
  }
  // 기록을 서버에서 다 받은 뒤에만 견준다. 덜 받은 채로 견주면 멀쩡한 것을 내린다.
  // 지운 기록이나 새로 막아야 하는 곳(이사, 이직)이 남에게 남아 있으면 내린다. 앱을 연 뒤 한 번만 본다.
  async function sync(){
    const u=fresh();if(S.synced||!u||!x.ready())return;S.synced=true;sv.tidy?.().catch(()=>{});
    try{const M=await mineNow();if(!M.size||u!==x.me())return;const g=await guard(),J=x.items(),I=J.filter(i=>!why(i,g,false)),lost=new Set(J.filter(i=>!i.ar&&!i.place&&nn(i)).map(i=>flat(nn(i).n))),look=()=>{const ok=new Set(I.flatMap(keys));return [...M.keys()].filter(k=>!ok.has(k)&&!lost.has(k.split('|')[1]))};
      // lost: 기록은 있는데 지금 지도에서 다시 찾지 못한 곳. 지운 것이 아니므로 내리지 않는다.
      // 이 기기에 아직 이름을 받아 두지 않은 곳은 받아서 다시 견준다. 받지 못하면 내리지 않는다.
      let del=look();if(del.length){const A=new Set(del.map(k=>M.get(k).ar)),L=I.filter(i=>!nn(i)&&A.has(i.ar));if(L.length){await x.names(L);del=look()}}if(u!==x.me()||!del.length)return;await sv.drop(del);del.forEach(k=>M.delete(k));stale(del)}catch{}
  }
  const click=t=>{const v=V[+t.dataset.pkp];if(!v)return;v.g.n>1?x.near(v.g):x.open(v.g.L[0])};
  return {S,fresh,mineOf,has:n=>NM.has(flatOf(n)),lay,layer,top,person,slot,fill,recommend,gate,sync,click,count:()=>[...(S.mine?.values()||[])].filter(p=>p.on===1).length,on:k=>!!(fresh(),S.on[k]),set:k=>{fresh();S.on[k]=!S.on[k];x.draw()}}
}
const CSS=`
.pkP.pkP.pkP{position:absolute;display:block;width:auto;height:auto;min-width:0;min-height:0;margin:0;padding:8px 4px;border:0;background:none;box-shadow:none;transform:translate(-50%,-50%);color:#1D1B1A;pointer-events:auto;touch-action:manipulation}
.pkP i{display:flex;align-items:center;gap:3px;height:26px;padding:0 7px;border:1.500px solid #fff;border-radius:9px;background:#FFC09C;box-shadow:0 1px 3px rgba(36,48,72,.35);box-sizing:border-box;font-style:normal;white-space:nowrap}
.pkP.fr i{border-color:#1D1B1A;border-radius:13px;background:#fff}
.pkP svg,.pkB svg{width:13px;height:13px;fill:#1D1B1A}.pkP.fr svg{fill:none;stroke:#1D1B1A;stroke-width:2.400;stroke-linecap:round;stroke-linejoin:round}
.pkP b{font-size:13px;font-weight:700;line-height:1;letter-spacing:-.02em}
.pkP>span{position:absolute;left:50%;top:calc(100% - 7px);transform:translateX(-50%);white-space:nowrap;font-size:13px;font-weight:700;line-height:17px;letter-spacing:-.02em;text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 3px #fff,0 0 4px #fff}
.pkB.pkB{position:absolute;left:calc(100% - 9px);top:-7px;z-index:2;display:flex;align-items:center;gap:2px;height:18px;min-width:0;padding:0 5px;border:1.500px solid #fff;border-radius:7px;background:#FFC09C;color:#1D1B1A;font-style:normal;white-space:nowrap;box-sizing:border-box}
.pkB b{position:static!important;display:block!important;color:#1D1B1A!important;font-size:12px!important;font-weight:700;line-height:1}.pkB.pkB svg{width:10px!important;height:10px!important;fill:#1D1B1A!important;stroke:none!important;filter:none!important}
.rhNPin>.pkB.pkB{left:calc(50% + 7px);top:-9px}.rhNPin.tg>.pkB.pkB{left:calc(50% + 11px);top:calc(50% - 6px)}.rhNPin.tg.low>.pkB.pkB{top:calc(50% - 30px)}.rhMiniPins.far .pkB{display:none}
html[data-design] body .pkD .pkTab{display:flex;gap:6px;margin:0 -20px;padding:4px 20px 8px;overflow-x:auto;scrollbar-width:none}.pkTab::-webkit-scrollbar{display:none}
html[data-design] body .pkD .pkTab button:not(#_):not(#__):not(#___){flex:none;width:auto;height:36px;min-height:36px!important;padding:0 14px!important;border-radius:18px;background:#F7F4F2;color:#1D1B1A;font-size:14px!important;font-weight:500!important}
html[data-design] body .pkD .pkTab [aria-selected=true]:not(#_):not(#__):not(#___){background:#1D1B1A;color:#fff;font-weight:700!important}
html[data-design] body .pkD li .dEdP:not(#_):not(#__):not(#___){display:flex;align-items:center;gap:12px;min-height:60px!important}.pkD .dEdP>span{flex:1;min-width:0}
.pkN{flex:none;width:22px;text-align:center;font-style:normal;font-size:16px;font-weight:700}
.pkD .dEdP q,.pkW q{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px;font-size:14px;line-height:20px;color:#1D1B1A;quotes:none}
html[data-design] body .pkD .pkAdd:not(#_):not(#__):not(#___){flex:none;width:auto;height:44px;min-height:44px!important;padding:0 0 0 12px!important;background:none;color:#716B67;font-size:14px!important;font-weight:500!important}
.pkF{margin:10px 0 0;font-size:13px;line-height:19px;color:#716B67;word-break:keep-all}html[data-design] body .pkD .pkBig:not(#_):not(#__):not(#___){margin:8px 0 14px;font-size:20px!important;font-weight:700!important;line-height:1.35;color:#1D1B1A;word-break:keep-all}
html[data-design] body .pkD .pkSay li:not(#_):not(#__):not(#___){display:flex!important;gap:12px;min-height:0;padding:3px 0;border:0;font-size:15px;line-height:22px}.pkSay b{flex:none;width:62px;font-weight:700}.pkGo{margin-top:16px!important}
.ofAsk .pkSee+label+p,.ofAsk .pkSee+label+label+p{margin-top:14px}
.pkAct{display:flex;gap:8px;padding:4px 0 10px}html[data-design] body .pkD .pkAct button:not(#_):not(#__):not(#___){flex:1;height:44px;min-height:44px!important;border-radius:12px;background:#F7F4F2;color:#1D1B1A;font-size:14px!important;font-weight:700!important}html[data-design] body .pkD .pkAct .pri:not(#_):not(#__):not(#___){background:#1D1B1A;color:#fff}
html[data-design] body .pkD .pkQ:not(#_):not(#__):not(#___){width:100%;height:48px;margin:0 0 6px;padding:0 14px;border:0;border-radius:12px;background:#F7F4F2;font-size:16px!important;box-sizing:border-box}
.pkC{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;cursor:pointer}.pkC input{flex:none;width:22px;height:22px;margin:0;accent-color:#1D1B1A}.pkC span{min-width:0}.pkC b,.pkC small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pkC b{font-size:16px;font-weight:500}.pkC small{color:#716B67}
html[data-design] body .pkD .pkCut li:not(#_):not(#__):not(#___){display:flex!important;justify-content:space-between;min-height:44px;font-size:15px}
.pkSee b,.pkSee small{display:block}.pkSee b{font-size:17px;color:#1D1B1A}.ofAsk .pkBad:empty{display:none}.ofAsk .pkBad{color:#CF3419}
.pkS:empty{display:none}.pkS{margin:4px 0 14px}.pkS h3{margin:0 0 4px;font-size:15px;font-weight:700}
.pkW{display:flex;align-items:center;gap:8px}html[data-design] body #p-apt .pkW button:not(#_):not(#__):not(#___){min-height:44px!important;margin:0;padding:4px 0!important;border:0!important;background:none!important;color:#1D1B1A!important;text-align:left;box-shadow:none!important}
html[data-design] body #p-apt .pkW button:first-child:not(#_):not(#__):not(#___){flex:1;min-width:0}.pkW b{display:block;font-size:14px;font-weight:700}.pkW small{font-size:13px;color:#716B67}
html[data-design] body #p-apt .pkW .pkM:not(#_):not(#__):not(#___){flex:none;width:44px;color:#716B67!important;font-size:13px!important;text-align:right}
html[data-design] body #p-apt .pkRec:not(#_):not(#__):not(#___){display:flex;align-items:center;justify-content:center;gap:7px;width:100%;min-height:48px!important;margin:6px 0 0;border:0!important;border-radius:12px;background:#F7F4F2!important;color:#1D1B1A!important;font-size:15px!important;font-weight:700!important;box-shadow:none!important}
.pkRec svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.800;stroke-linejoin:round}.pkRec[aria-pressed=true] svg{fill:#FFC09C}
html[data-design] body #p-apt .pkTo:not(#_):not(#__):not(#___){display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px;min-height:52px!important;padding:8px 0!important;border:0!important;background:none!important;color:#1D1B1A!important;font-size:15px!important;font-weight:700!important;text-align:left;box-shadow:none!important}.pkTo small{margin-left:auto;font-weight:500;color:#716B67;font-size:13px}
html[data-design] body #p-apt .rkS+.pkTo:not(#_):not(#__):not(#___){width:calc(100% - 40px);margin:0 20px}
`;
return {TOP,SAY,FEW,DAY,dayOf,usedOf,HOME_M,WORK_M,neat,flat,keyOf,far,why,sift,said,named,rowOf,okRow,tally,often,server,view,CSS,THUMB}
});
