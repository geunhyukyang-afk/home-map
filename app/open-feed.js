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
// 좋은 소식: 기록에 nw로 남고, 공개 글에는 cat 칸에 'nw:이름'으로 실린다. 정해 둔 말만 쓴다.
const NEWS={home:'집 계약했어요',move:'이사했어요',car:'차 샀어요',wed:'결혼해요',job:'취업했어요',pass:'합격했어요',trip:'여행 왔어요',gift:'선물 받았어요',pet:'새 식구가 생겼어요'};
const newsKey=c=>{const k=typeof c?.nw==='string'?c.nw:/^nw:/.test(c?.cat||'')?String(c.cat).slice(3):'';return Object.hasOwn(NEWS,k)?k:''};
const newsOf=c=>NEWS[newsKey(c)]||'';
// 집 계약과 이사는 사는 곳을 알리는 일이라, 붙인 장소가 있어도 이름과 번호를 싣지 않는다.
const hidden=c=>c?.hid===true||c?.ps==='ll'||['home','move'].includes(newsKey(c));
const placeOf=c=>String(c?.item||'').startsWith('apt:')||!spotOK(c)||hidden(c)?'':String(c?.alias||'').trim().slice(0,40);
const rateOf=c=>{const n=Number(c?.rt);return n>=.5&&n<=5?n:0};
// 카카오 장소만 번호로 묶는다. 집 기록에는 싣지 않는다.
const pidOf=c=>c?.item==='us'&&spotOK(c)&&!hidden(c)&&c.ps==='kakao'&&/^\d{3,15}$/.test(String(c.place||''))?String(c.place):'';
const openable=c=>picsOf(c).length>0||rateOf(c)>0;
// 한 가게의 가보니 평점: 한 사람은 가장 최근 것 하나만 센다. 별점을 준 사람 수를 꼭 함께 보인다.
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
const postOf=(c,uid,now)=>({...(Array.isArray(c.stops)&&c.stops.length?{stops:c.stops}:{}),rt:c.rt??0,pid:pidOf(c),pk:pidOf(c)?pidOf(c)+'_'+now:'',uid,text:String(c.text||''),place:placeOf(c),pics:c.pics||[],on:now,uo:uid+'_'+now,cat:newsKey(c)?'nw:'+newsKey(c):String(c.fd||'').slice(0,20)});
const shown=(L,walls,fo,only,hid)=>L.filter(p=>p.on>0&&!hid?.has(p.id)&&p.pics?.length&&!walls.has(p.uid)&&(!only||fo.has(p.uid)));
const merge=(a,b)=>[...new Map([...a,...b].map(p=>[p.id,p])).values()].sort((x,y)=>y.on-x.on);

// 사진이 얼마나 보기 좋은지 0~100. 밝기, 선명함, 색, 명암만 이 기기에서 재고 사진을 밖으로 보내지 않는다.
// px는 한 점에 네 칸(빨강, 초록, 파랑, 투명)인 사진 자료다. 사람이나 장소를 알아보지 않는다.
function look(px,w,h){
  const n=w*h;if(!n||px.length<n*4)return 50;
  const Y=new Float32Array(n);const flat=new Uint32Array(32);let m=0,dark=0,burn=0,a=0,b=0,a2=0,b2=0;
  for(let i=0,k=0;i<n;i++,k+=4){
    const r=px[k],g=px[k+1],l=px[k+2],y=.299*r+.587*g+.114*l,hi=Math.max(r,g,l),lo=Math.min(r,g,l),p=r-g,q=(r+g)/2-l;
    Y[i]=y;m+=y;if(y<22)dark++;if(y>250)burn++;if(hi-lo<24)flat[y>>3]++;a+=p;b+=q;a2+=p*p;b2+=q*q
  }
  m/=n;a/=n;b/=n;let v=0,s=0,s2=0,c=0;
  for(let i=0;i<n;i++)v+=(Y[i]-m)**2;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,z=4*Y[i]-Y[i-1]-Y[i+1]-Y[i-w]-Y[i+w];s+=z;s2+=z*z;c++}
  const cl=z=>Math.max(0,Math.min(1,z)),edge=c?s2/c-(s/c)**2:0;
  const sharp=cl((Math.log10(edge+1)-1.1)/1.5),con=cl((Math.sqrt(v/n)-14)/46),
    lit=cl(1-(Math.abs(m/255-.5)-.12)/.3)*cl(1.1-(dark+burn)/n*1.4),
    hue=cl((Math.sqrt(Math.max(0,a2/n-a*a)+Math.max(0,b2/n-b*b))+.3*Math.hypot(a,b)-8)/52);
  // 글자를 찍은 종이나 화면 갈무리: 색 없는 밝은 바탕이 넓게 깔린 사진. 선명해도 뒤로 보낸다.
  let paper=0;for(let i=12;i<32;i++){let z=0;for(let k=-4;k<5;k++)z+=flat[i+k]||0;if(z>paper)paper=z}
  // 흐린 사진은 색이 고와도 앞에 오지 않게, 선명한 만큼만 점수를 준다.
  return Math.round(Math.max(0,100*(.2*sharp+.3*lit+.18*con+.32*hue)*(.3+.7*Math.min(1,sharp*2.2))-50*cl((paper/n-.5)/.25)))
}
// 여러 장이라는 표시와, 사진 아래 몇 번째인지 보이는 점
const MULTI='<svg class="ofMul" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="14" height="14" rx="3"/><path d="M8 3.500h9.500a3 3 0 0 1 3 3V16"/></svg>';
const dots=n=>n<2?'':'<span class="fpN" aria-hidden="true">1/'+n+'</span>'+(n<11?'<div class="ofDots" aria-hidden="true">'+'<i class="on"></i>'+'<i></i>'.repeat(n-1)+'</div>':'');
const LOW=34;
// 보기 좋은 사진부터. 새 글과 좋은 소식은 조금 앞으로, 같은 사람의 글은 이어서 나오지 않게 한다.
function rank(L,score,now=Date.now(),mix=true){
  const base=p=>{const s=score(p);return(Number.isFinite(s)?s:50)+14*Math.exp(-Math.max(0,now-p.on)/864e6)+(newsOf(p)?12:0)};
  const left=L.map(p=>({p,v:base(p)})).sort((x,y)=>y.v-x.v||y.p.on-x.p.on),out=[];
  while(left.length){
    let at=0;
    if(mix){let top=-Infinity;const near=out.slice(-6);left.forEach((z,i)=>{const v=z.v-10*near.filter(q=>q.uid===z.p.uid).length-(near.at(-1)?.uid===z.p.uid?20:0);if(v>top){top=v;at=i}})}
    out.push(left.splice(at,1)[0].p)
  }
  return out
}
// 흐리거나 어두운 사진은 지우지 않고 맨 끝에 둔다. 끝까지 폈거나 그것뿐이면 보인다.
const line2=(L,score,end)=>{const bad=p=>!newsOf(p)&&score(p)<LOW,ok=L.filter(p=>!bad(p));return end||!ok.length?[...ok,...L.filter(bad)]:ok};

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
    of:async(u,n=10,before='')=>rows(await P.where('uo','>=',u+'_').where('uo','<',before||u+'_~').orderBy('uo','desc').limit(n).get()),
    at:async id=>rows(await P.where('pk','>=',id+'_').where('pk','<',id+'_~').orderBy('pk','desc').limit(30).get()),
    // 글 하나. 올린 사람이 내렸거나 가려진 글은 읽을 수 없으므로 없는 것으로 본다.
    post:id=>fdb.doc('posts/'+id).get().then(s=>s.exists&&s.data().on>0?{id,...s.data()}:null,e=>{if(e?.code==='permission-denied')return null;throw e}),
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
    // 내가 팔로우한 사람과 나를 팔로우한 사람. 새로 맺은 차례로 준다. 규칙이 나와 이어진 것만 읽게 한다.
    mates:async()=>{const u=at().uid,F=fdb.collection('follows'),L=(q,k)=>[...new Set(rows(q).sort((a,b)=>(b.at?.toMillis?.()||0)-(a.at?.toMillis?.()||0)).map(x=>x[k]))].filter(v=>typeof v==='string'&&v&&v!==u),[f,b]=await Promise.all([F.where('by','==',u).get(),F.where('to','==',u).get()]);return{fo:L(f,'to'),by:L(b,'by')}},
    // 나를 팔로우한 사람을 뺀다. 상대가 다시 누르면 다시 이어진다. 못 오게 하려면 숨기기(wall)를 쓴다.
    shed:who=>fdb.doc('follows/'+who+'_'+at().uid).delete(),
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
  const S={uid:'',seg:'all',list:[],fol:[],last:0,end:false,busy:false,err:false,fo:new Set(),walls:new Set(),hid:new Set(),nick:null,mine:null,ready:false,put:new Set()};
  const e=s=>x.esc(String(s??'')),fresh=()=>{if(S.uid!==x.me())Object.assign(S,{uid:x.me(),seg:'all',list:[],fol:[],last:0,end:false,busy:false,err:false,fo:new Set(),walls:new Set(),hid:new Set(),nick:null,mine:null,ready:false,put:new Set()})};
  const names=new Map(),say=t=>x.toast(t),fail=()=>say('잠시 뒤 다시 눌러 주세요.');
  const L=()=>S.seg==='fo'?line2(shown(S.fol,S.walls,S.fo,true,S.hid),grade,true):line2(shown(S.list,S.walls,S.fo,false,S.hid),grade,S.end);
  // 한 번 잰 사진 점수는 이 기기에만 적어 두고 다시 재지 않는다.
  const MK='hc-of-look',marks=new Map();try{for(const [k,v] of JSON.parse(localStorage.getItem(MK)||'[]'))if(PICID.test(k)&&Number.isFinite(v))marks.set(k,v)}catch{}
  const grade=p=>marks.get(p.pics?.[0])??50;
  const keepMarks=()=>{try{localStorage.setItem(MK,JSON.stringify([...marks].slice(-600)))}catch{}};
  async function mark(id){
    const d=await sv.pic(id);if(!/^data:image\//.test(d))return;
    const im=new Image();im.src=d;await im.decode();
    const k=Math.min(1,320/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*k)),h=Math.max(1,Math.round(im.naturalHeight*k)),c=document.createElement('canvas');
    c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,w,h);marks.set(id,look(g.getImageData(0,0,w,h).data,w,h))
  }
  // 첫 사진들을 여섯 장씩 받아 잰다. 느린 곳에서는 2.5초까지만 기다리고, 못 잰 것은 가운데 점수로 둔다.
  async function judge(R){
    if(navigator.connection?.saveData)return;
    const Q=[...new Set(R.filter(p=>p.pics?.length).map(p=>p.pics[0]))].filter(i=>!marks.has(i));if(!Q.length)return;
    const run=async()=>{for(let i;i=Q.shift();)await mark(i).catch(()=>{})};
    await Promise.race([Promise.all(Array.from({length:6},run)).then(keepMarks),new Promise(z=>setTimeout(z,2500))])
  }
  const best=(R,mix)=>rank(R,grade,Date.now(),mix);
  async function load(more){
    fresh();if(S.busy||!S.uid||navigator.onLine===false&&!(S.err=true))return;
    const u=S.uid;S.busy=true;S.err=false;
    try{
      if(!S.ready){const t=await sv.ties();if(u!==x.me())return;S.fo=t.fo;S.walls=t.walls;S.hid=t.hid;S.ready=true}
      if(S.seg==='fo'){const r=await Promise.all([...S.fo].slice(0,FOMAX).map(i=>sv.of(i)));if(u!==x.me())return;const M=merge([],r.flat());await judge(M.slice(0,60));if(u!==x.me())return;S.fol=best(M,true)}
      else{const r=await sv.page(more&&S.last||0);if(u!==x.me())return;await judge(r);if(u!==x.me())return;
        // 이미 본 순서는 그대로 두고 새로 받은 것만 골라 뒤에 잇는다.
        const had=more?S.list:[],ids=new Set(had.map(p=>p.id));S.list=[...had,...best(r.filter(p=>!ids.has(p.id)),true)];S.last=r.at(-1)?.on||0;S.end=r.length<PAGE}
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
      for(const c of want)if(!S.mine.has(c.id)){await sv.put(c);if(u!==x.me())return;spots.clear();S.mine.set(c.id,{id:c.id,on:1,pics:picsOf(c)});
        // 방금 공개한 글은 다시 받지 않아도 둘러보기 맨 앞에 보인다.
        if(S.ready&&picsOf(c).length){const n=await sv.nick(u).catch(()=>'');if(u!==x.me())return;names.set(u,n||'별명 없음');S.list=[{id:c.id,...postOf(c,u,Date.now())},...S.list.filter(p=>p.id!==c.id)]}}
      x.draw()}catch{}
  }
  const pic=(id,alt)=>'<img alt="'+e(alt)+'" data-ofpic="'+e(id)+'">';
  function fill(box){
    const go=i=>sv.pic(i.dataset.ofpic).then(d=>{if(/^data:image\//.test(d))i.src=d},()=>{});
    const all=[...box.querySelectorAll('img[data-ofpic]:not([src])')];
    if(!('IntersectionObserver' in window)){all.forEach(go);return}
    const o=new IntersectionObserver(r=>r.forEach(z=>{if(z.isIntersecting){o.unobserve(z.target);go(z.target)}}),{rootMargin:'300px'});all.forEach(i=>o.observe(i))
  }
  // 큰 사진 하나와 작은 사진을 섞어 빈칸 없이 깐다. 앞에 올수록 보기 좋은 사진이라 큰 자리도 앞의 것이 받는다.
  const big=(i,n,p)=>n>2&&(!p||newsOf(p)||grade(p)>=LOW)&&(i%12===0&&i+2<n?' l':i%12===7&&i+1<n?' r':'');
  const tiles=(P,cut=1e9)=>P.map((p,i)=>'<button type="button" class="rhPT'+(big(i,P.length,p)||'')+'" data-of="open" data-id="'+e(p.id)+'" aria-label="'+e([names.get(p.uid),newsOf(p)].filter(Boolean).join(' '))+' 사진 보기">'+pic(p.pics[0],'')+(p.pics.length>1?MULTI:'')+(newsOf(p)?'<small>'+newsOf(p)+'</small>':'')+'</button>'+(i===cut-1?home():'')).join('');
  const grid=(P,cut)=>'<div class="ofG n'+Math.min(P.length,3)+'">'+tiles(P,cut)+'</div>';
  const home=()=>x.home?.()||'';
  const face=(u,c='')=>{const p=[...S.list,...S.fol,...(WHO?.L||[])].find(z=>z.uid===u&&z.pics?.length);return '<i class="ofFace'+c+'" aria-hidden="true">'+(p?pic(p.pics[0],''):'')+'</i>'};
  const day=t=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'}).format(new Date(t));
  function html(){
    fresh();if(!S.ready&&!S.busy&&!S.err)queueMicrotask(()=>load());
    const tab=(k,n)=>'<button type="button" role="tab" data-of="seg-'+k+'" aria-selected="'+(S.seg===k)+'">'+n+'</button>',P=L(),wait=S.busy||!S.ready;
    const none=S.err?'<div class="ofNone"><b>불러오지 못했어요</b><button type="button" data-of="again">다시 시도</button></div>':wait?'<div class="ofG n3 wait" role="status" aria-label="불러오는 중">'+Array.from({length:9},(_,i)=>'<i class="rhPT'+(big(i,9)||'')+'"></i>').join('')+'</div>':
      '<div class="ofNone"><b>'+(S.seg==='fo'?'팔로우하면 새 사진이 여기 모여요':'첫 사진을 기다리는 중')+'</b></div>'+(S.seg==='fo'?'':home());
    const people=S.seg==='fo'?[...new Set(P.map(p=>p.uid))]:[];
    return '<div class="ofSeg" role="tablist" aria-label="둘러보기">'+tab('all','추천')+tab('fo','팔로우')+'</div>'+
      (people.length?'<div class="ofRing">'+people.map(u=>'<button type="button" data-of="who" data-u="'+e(u)+'">'+face(u)+'<span>'+e(names.get(u)||'')+'</span></button>').join('')+'</div>':'')+
      (P.length?grid(P,S.seg==='all'?Math.min(6,P.length):0)+(S.seg==='all'&&!S.end?'<button type="button" class="btn" data-of="more"'+(S.busy?' disabled':'')+'>'+(S.busy?'불러오는 중':'더 보기')+'</button>':''):none)
  }
  const fobtn=u=>u===S.uid?'':'<button type="button" class="ofFo" data-of="fo" data-u="'+e(u)+'" aria-pressed="'+S.fo.has(u)+'">'+(S.fo.has(u)?'팔로잉':'팔로우')+'</button>';
  const nick=u=>e(names.get(u)||'별명 없음');
  const post=p=>'<article class="rhPost ofP" data-ofpost="'+e(p.id)+'" data-ofu="'+e(p.uid)+'"><div class="ofH"><button type="button" class="ofWho" data-of="who" data-u="'+e(p.uid)+'">'+face(p.uid)+'<span><b>'+nick(p.uid)+'</b>'+(p.place?'<small>'+e(p.place)+'</small>':'')+'</span></button>'+fobtn(p.uid)+(x.save?.(p)||'')+'<details class="rhPoAct ofAct"><summary aria-label="메뉴">···</summary>'+(p.uid===S.uid?'<button type="button" data-of="down" data-id="'+e(p.id)+'">공개 취소</button>':'<button type="button" data-of="flag" data-id="'+e(p.id)+'">신고</button><button type="button" data-of="wall" data-u="'+e(p.uid)+'">이 사람 글 숨기기</button>')+'</details></div>'+
    '<div class="fpPics"><div class="rhPoPics'+(p.pics.length>1?' many':'')+'">'+p.pics.map(i=>'<div class="rhFdImg"'+(p.stops&&x.at?' data-cs="'+x.at(p,i)+'"':'')+'>'+pic(i,p.place||'사진')+(p.stops&&x.badge?x.badge(p,i):'')+'</div>').join('')+'</div>'+dots(p.pics.length)+'</div>'+
    '<div class="ofC">'+(newsOf(p)?'<p class="ofNews">'+newsOf(p)+'</p>':'')+(p.pid&&p.place&&x.shop&&!p.stops?'<button type="button" class="fpAt" data-of="shop" data-id="'+e(p.id)+'"><b>'+e(p.place)+'</b>'+(rateOf(p)?'<em>'+Math.round(rateOf(p)*20)+'점</em><small class="vF'+(rateOf(p)>=4?'':' no')+'">'+(rateOf(p)>=4?'호감':'비호감')+'</small>':'')+'<i class="mGo" aria-hidden="true"></i></button>':'')+(p.text?'<p class="rhFdTx">'+e(p.text)+'</p>':'')+(p.stops&&x.stops?x.stops(p):'')+'<small>'+day(p.on)+'</small></div></article>';
  const sheet=(cls,label,html)=>{
    const d=document.createElement('dialog');d.className='rhFd ofFd '+cls;d.setAttribute('aria-label',label);
    d.innerHTML='<div class="rhFdBox"><header class="rhFdH"><button type="button" class="rhFdX" data-ofx aria-label="닫기">×</button><b>'+label+'</b></header>'+html+'</div>';
    d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('[data-ofx]'))d.close()});return d
  };
  function open(id,from){
    const P=from||L(),i=P.findIndex(p=>p.id===id);if(i<0)return;
    const d=sheet('','둘러보기','<div class="rhPosts">'+P.slice(i).map(post).join('')+'</div>');
    d.onclose=()=>{d.remove();if(x.on())x.draw()};
    document.body.append(d);d.showModal();fill(d)
  }
  // 저장해 둔 공개 글을 지금 볼 수 있는 것만 돌려준다. 내린 글, 가려진 글, 내가 막거나 신고한 글은 빠진다.
  async function saved(ids){
    fresh();const u=S.uid;if(!u)return null;
    if(!S.ready){const t=await sv.ties();if(u!==x.me())return null;S.fo=t.fo;S.walls=t.walls;S.hid=t.hid;S.ready=true}
    const L=shown((await Promise.all(ids.map(sv.post))).filter(Boolean),S.walls,S.fo,false,S.hid);
    await Promise.all([...new Set(L.map(p=>p.uid))].filter(i=>!names.has(i)).map(i=>sv.nick(i).then(n=>names.set(i,n||'별명 없음'),()=>{})));
    return u===x.me()?L:null
  }
  // 한 사람의 피드: 그 사람이 공개한 사진만, 보기 좋은 것부터.
  let WHO=null;
  const whoList=()=>line2(shown(WHO.L,S.walls,S.fo,false,S.hid),grade,WHO.end),whoBody=()=>{const P=whoList();
    return P.length?grid(P,0)+(WHO.end?'':'<button type="button" class="btn" data-of="whomore"'+(WHO.busy?' disabled':'')+'>더 보기</button>'):
      WHO.err?'<div class="ofNone"><b>불러오지 못했어요</b><button type="button" data-of="whomore">다시 시도</button></div>':WHO.end?'<div class="ofNone"><b>공개한 사진이 없어요</b></div>':'<div class="ofG n3 wait" role="status" aria-label="불러오는 중">'+Array.from({length:9},(_,i)=>'<i class="rhPT'+(big(i,9)||'')+'"></i>').join('')+'</div>'};
  async function whoLoad(){
    const w=WHO;if(!w||w.busy)return;w.busy=true;w.err=false;const u=x.me();
    try{const r=await sv.of(w.u,PAGE,w.last);await judge(r);if(w!==WHO||u!==x.me())return;const ids=new Set(w.L.map(p=>p.id));w.L.push(...best(r.filter(p=>!ids.has(p.id)),false));w.last=r.at(-1)?.uo||w.last;w.end=r.length<PAGE;
      if(!names.has(w.u))await sv.nick(w.u).then(n=>names.set(w.u,n||'별명 없음'),()=>{})}catch{w.err=true}
    w.busy=false;if(w===WHO&&w.d.isConnected){const b=w.d.querySelector('.ofWB');b.innerHTML=whoBody();const f=w.d.querySelector('.ofMe .ofFace');if(f&&!f.firstChild)f.outerHTML=face(w.u);fill(w.d)}
  }
  function who(u){
    if(WHO?.u===u&&WHO.d.isConnected){for(const d of [...document.querySelectorAll('dialog.ofFd')].reverse()){if(d===WHO.d)break;d.close()}return}
    WHO?.d.close();const w=WHO={u,L:[],last:'',end:false,busy:false,err:false,d:null};
    w.d=sheet('ofW',nick(u),'<div class="rhPosts"><div class="ofMe">'+face(u)+'<b>'+nick(u)+'</b>'+fobtn(u)+'</div><div class="ofWB">'+whoBody()+'</div></div>');
    w.d.onclose=()=>{w.d.remove();if(WHO===w)WHO=null;if(x.on())x.draw()};
    document.body.append(w.d);w.d.showModal();fill(w.d);whoLoad()
  }
  // 팔로워와 팔로잉: 실제로 이어진 사람만 센다. 숨긴 사람은 양쪽에서 뺀다. 연결된 상대는 따로 팔로우했을 때만 든다.
  let MT=null,ML=null;const moved=()=>{MT=null;ML?.();x.mates?.()};
  async function mates(again){
    fresh();const u=S.uid;if(!u)return null;
    if(again||MT?.u!==u||Date.now()-MT.t>6e4){const m={u,t:Date.now()};m.p=Promise.all([sv.mates(),S.ready?null:sv.ties()]).then(([v,t])=>{if(u!==x.me())return null;if(t){S.walls=t.walls;S.hid=t.hid;S.ready=true}S.fo=new Set(v.fo);S.by=new Set(v.by);return true}).catch(z=>{if(MT===m)MT=null;throw z});MT=m}
    if(!await MT.p||u!==x.me())return null;const ok=L=>[...L].filter(i=>!S.walls.has(i));return{fo:ok(S.fo),by:ok(S.by)}
  }
  const count=()=>mates().then(m=>m&&{fo:m.fo.length,by:m.by.length});
  function matesOpen(k){
    const d=sheet('ofM','팔로우','<div class="rhPosts"><div class="ofSeg" role="tablist" aria-label="팔로우"></div><div class="ofMB"></div></div>');let M=null,bad=false,n=50,run=0;
    const row=i=>'<div class="ofMe ofMR" data-ofu="'+e(i)+'"><button type="button" class="ofWho" data-of="who" data-u="'+e(i)+'">'+face(i)+'<b>'+nick(i)+'</b></button>'+fobtn(i)+(k==='by'?'<button type="button" class="ofShed" data-ofshed="'+e(i)+'" aria-label="'+nick(i)+' 팔로워에서 빼기">빼기</button>':'')+'</div>';
    const draw=()=>{const L=M?.[k]||[];
      d.querySelector('.ofSeg').innerHTML=[['by','팔로워'],['fo','팔로잉']].map(([v,t])=>'<button type="button" role="tab" data-ofmt="'+v+'" aria-selected="'+(k===v)+'">'+t+(M?' '+[...S[v]].filter(i=>!S.walls.has(i)).length.toLocaleString():'')+'</button>').join('');
      d.querySelector('.ofMB').innerHTML=bad?'<div class="ofNone"><b>불러오지 못했어요</b><button type="button" data-ofmt="'+k+'">다시 시도</button></div>':!M?'<div class="ofNone" role="status"><b>불러오는 중</b></div>':L.length?L.slice(0,n).map(row).join('')+(L.length>n?'<button type="button" class="btn" data-ofmmore>더 보기</button>':''):
        '<div class="ofNone"><b>'+(k==='by'?'아직 팔로워가 없어요':'아직 팔로우한 사람이 없어요')+'</b></div>';fill(d)};
    const get=async force=>{const at=++run;bad=false;try{const v=await mates(force);if(!v)return d.close();const L=v[k].slice(0,n).filter(i=>!names.has(i));await Promise.all(L.map(i=>sv.nick(i).then(t=>names.set(i,t||'별명 없음'),()=>{})));if(at===run)M=v}catch{if(at===run)bad=true}if(at===run&&d.isConnected)draw()};
    d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-ofmt],[data-ofmmore],[data-ofshed]');if(!b)return;
      if('ofmmore' in b.dataset)n+=50;else if(b.dataset.ofmt){k=b.dataset.ofmt;n=50;if(M)draw()}
      else{const u=b.dataset.ofshed;if(!await x.ask('이 사람을 팔로워에서 뺄까요? 상대에게는 알리지 않아요.','빼기'))return;b.disabled=true;try{await sv.shed(u);S.by.delete(u);if(M)M.by=M.by.filter(i=>i!==u);say('팔로워에서 뺐어요')}catch{b.disabled=false;return fail()}draw();moved();return}
      get()});
    ML=()=>{if(M)d.querySelectorAll('[role=tab]').forEach(b=>{const v=b.dataset.ofmt;b.textContent=(v==='by'?'팔로워 ':'팔로잉 ')+[...S[v]].filter(i=>!S.walls.has(i)).length.toLocaleString()})};
    d.onclose=()=>{d.remove();ML=null;if(x.on())x.draw()};document.body.append(d);d.showModal();draw();get(true)
  }
  // 신고하는 까닭. 앞의 셋은 모두에게 바로 가린다.
  const WHY=[['now','개인정보 노출'],['now','노출이 심한 사진'],['now','내 사진이나 얼굴을 허락 없이 사용'],['etc','광고·도배'],['etc','욕설·괴롭힘'],['etc','기타']];
  const whyAsk=()=>new Promise(done=>{
    const d=document.createElement('dialog');d.className='ofAsk ofWhy';d.setAttribute('aria-label','신고하기');
    d.innerHTML='<h2>신고 이유</h2><p>개인정보나 몸이 드러난 사진·글은 바로 가려져요. 가린 글은 30일까지 가려 둔 뒤 확인해서 지우거나 다시 보이게 해요. 올린 사람은 문의로 다시 보이게 해 달라고 할 수 있어요.</p>'+WHY.map((w,i)=>'<button type="button" data-w="'+i+'">'+w[1]+'</button>').join('')+'<button type="button" class="no">취소</button>';
    let v=null;d.onclick=e=>{const b=e.target.closest('button');if(b){v=WHY[b.dataset.w]||null;d.close()}else if(e.target===d)d.close()};
    d.onclose=()=>{d.remove();done(v)};document.body.append(d);d.showModal()
  });
  // 처음 공개할 때 한 번 별명을 정하고, 무엇이 보이는지 확인한다.
  async function agree(c){
    fresh();const u=S.uid;
    let n='';try{n=await sv.nick(u)}catch{fail();return false}
    const two=x.members().length>1,ask=c.uid!==u,OKD='hc-of-ok-'+u;
    // 무엇이 보이는지 한 번 확인한 사람은 다음부터 고른 대로 바로 공개한다. 상대 기록에 답할 때는 늘 묻는다.
    let seen=false;try{seen=!!n&&!ask&&localStorage.getItem(OKD)==='1'}catch{}
    const r=seen?n:await new Promise(done=>{
      const d=document.createElement('dialog');d.className='ofAsk';d.setAttribute('aria-label','전체 공개');
      d.innerHTML='<form method="dialog"><h2>전체 공개할까요?</h2><p>'+(picsOf(c).length?'사진, ':'')+'글, 점수'+(c.stops?.length?', 들른 곳이':pidOf(c)||placeOf(c)?', 가게가':'이')+' 함께 보여요. 가보니에 로그인한 사람이면 누구나 볼 수 있고, 언제든 취소할 수 있어요. 이름과 집은 보이지 않아요.</p>'+
        '<p>직접 찍은 사진만 올려 주세요. 다른 사람 얼굴은 허락을 받아 주세요. 돈이나 할인을 받고 쓴 글은 맨 앞에 "광고"라고 적어 주세요.</p>'+
        (two&&!ask?'<p>상대도 동의해야 공개돼요.</p>':'')+
        (n||ask?(ask?'':'<p>별명 <b>'+e(n)+'</b>'+'</p>'):'<label>이름 대신 보일 별명<input name="nick" maxlength="12" autocomplete="off" required minlength="2" placeholder="2~12자"></label>')+
        '<div><button type="button" data-no>'+(two?'둘만 보기':'나만 보기')+'</button><button class="pri" value="ok">공개</button></div></form>';
      let v=null;d.querySelector('[data-no]').onclick=()=>d.close();
      d.querySelector('form').onsubmit=ev=>{const i=d.querySelector('input');if(i){v=nickOK(i.value);if(!v){ev.preventDefault();i.focus();return}}else v=n||'-'};
      d.onclose=()=>{d.remove();done(v)};document.body.append(d);d.showModal()
    });
    if(!r||u!==x.me())return false;
    try{if(!n&&!ask)await sv.setNick(r);await sv.agree(c.id,true);if(!ask)try{localStorage.setItem(OKD,'1')}catch{}S.put.delete(c.id);
      say(two&&!ask?'상대가 동의하면 전체 공개돼요':'전체 공개했어요');setTimeout(sync,0);return true}catch{fail();return false}
  }
  async function down(c){
    try{await sv.pull(c.id,picsOf(c));spots.clear();S.mine?.delete(c.id);S.put.delete(c.id);S.list=S.list.filter(p=>p.id!==c.id);S.fol=S.fol.filter(p=>p.id!==c.id);say('공개를 취소했어요');return true}catch{fail();return false}
  }
  // 내 기록 글 아래 한 줄
  function line(c){
    fresh();const u=S.uid,s=state(c,u,x.members(),x.since),b=(k,t)=>'<button type="button" data-of="'+k+'" data-id="'+e(c.id)+'">'+t+'</button>';
    if(!u||!openable(c))return '';
    if(s==='ask')return '<div class="ofLine"><span>전체 공개해도 될까요?</span>'+b('yes','동의')+'</div>';
    if(s==='wait')return '<div class="ofLine"><span>상대 동의 대기 중</span>'+b('off','취소')+'</div>';
    if(s==='open')return S.mine?.get(c.id)?.on===0?'<div class="ofLine"><span>신고로 숨겨졌어요</span>'+b('off','공개 취소')+'</div>':'<div class="ofLine"><span>전체 공개</span>'+b('off','공개 취소')+'</div>';
    return c.uid===u?'<div class="ofLine"><span>'+(x.members().length>1?'둘만 보기':'나만 보기')+'</span>'+(s==='shut'?'':b('yes','전체 공개로 변경'))+'</div>':''
  }
  // 장소 창: 가보니 사람이 남긴 별점과 글. 없으면 자리를 만들지 않는다.
  const spots=new Map();
  // 목록에 붙일 평점만. 막은 사람과 숨긴 글은 창과 같이 뺀다.
  async function mark(id){
    if(!/^\d{3,15}$/.test(String(id||'')))return null;fresh();const u=S.uid;if(!u)return null;
    if(!S.ready){const t=await sv.ties();if(u!==x.me())return null;S.fo=t.fo;S.walls=t.walls;S.hid=t.hid;S.ready=true}
    if(!spots.has(id))spots.set(id,sv.at(id).catch(z=>{spots.delete(id);throw z}));
    const T=tally((await spots.get(id)).filter(p=>!S.hid.has(p.id)),S.walls);return u===x.me()&&T.n?{n:T.n,avg:T.avg,good:T.rows.filter(p=>rateOf(p)>=4).length,pic:T.rows.find(p=>p.pics?.length)?.pics[0]||'',say:String(T.rows.find(p=>p.text)?.text||'').trim().split('\n')[0].slice(0,60)}:null
  }
  async function spot(el){
    const id=el.dataset.ofplace;if(!/^\d{3,15}$/.test(id))return;fresh();const u=S.uid;
    try{
      if(!S.ready){const t=await sv.ties();if(u!==x.me())return;S.fo=t.fo;S.walls=t.walls;S.hid=t.hid;S.ready=true}
      if(!spots.has(id))spots.set(id,sv.at(id).catch(z=>{spots.delete(id);throw z}));
      const T=tally((await spots.get(id)).filter(p=>!S.hid.has(p.id)),S.walls);if(!T.n||u!==x.me()||!el.isConnected)return;
      const top=T.rows.slice(0,3);await Promise.all(top.map(p=>names.has(p.uid)?0:sv.nick(p.uid).then(n=>names.set(p.uid,n||'별명 없음'),()=>{})));
      el.innerHTML='<h3>가보니 이용자 점수 <b>'+Math.round(T.avg*20)+'점</b><small>'+T.n+'명</small></h3>'+top.map(p=>'<p data-ofu="'+e(p.uid)+'"><b>'+e(names.get(p.uid)||'별명 없음')+'</b><span>'+(rateOf(p)>=4?'호감 ':'비호감 ')+rateOf(p)*20+'점</span>'+(p.text?'<q>'+e(p.text)+'</q>':'')+'</p>').join('')
    }catch{}
  }
  async function click(t){
    const k=t.dataset.of,id=t.dataset.id,c=x.comments().find(z=>z.id===id);fresh();
    if(k.startsWith('seg-')){S.seg=k.slice(4);x.draw();load();return}
    if(k==='again'||k==='more'){load(k==='more');return}
    if(k==='open'){open(id,WHO&&t.closest('.ofW')?whoList():null);return}
    if(k==='who'){who(t.dataset.u);return}
    if(k==='whomore'){t.disabled=true;whoLoad();return}
    if(k==='shop'){const p=[...S.list,...S.fol,...(WHO?.L||[]),...(x.kept?.()||[])].find(z=>z.id===id);if(p){t.disabled=true;await x.shop(p);t.disabled=false}return}
    if(k==='yes'||k==='off'||k==='down'){
      if(!c){if(k!=='down')return;t.disabled=true;const p=[...S.list,...S.fol,...(WHO?.L||[])].find(z=>z.id===id);try{await sv.drop(id,p?.pics);t.closest('article')?.remove();S.list=S.list.filter(z=>z.id!==id);say('공개를 취소했어요')}catch{fail();t.disabled=false}return}
      t.disabled=true;const done=k==='yes'?await agree(c):await down(c);t.disabled=false;if(!done)return;
      if(k==='down')t.closest('article')?.remove();else{const l=t.closest('.ofLine'),now={...c,ok:{...c.ok,[S.uid]:k==='yes'}};if(l)l.outerHTML=line(now)}
      return}
    if(k==='fo'){const u=t.dataset.u,on=!S.fo.has(u);t.disabled=true;
      try{await sv.follow(u,on);on?S.fo.add(u):S.fo.delete(u);document.querySelectorAll('.ofFo').forEach(b=>{if(b.dataset.u===u){b.setAttribute('aria-pressed',on);b.textContent=on?'팔로잉':'팔로우'}});moved()}catch{fail()}t.disabled=false;return}
    if(k==='flag'){const w=await whyAsk();if(!w)return;
      try{await sv.flag(id,w[0],w[1]);S.hid.add(id);t.closest('article')?.remove();say('신고했어요')}catch{fail()}return}
    if(k==='wall'){const u=t.dataset.u;if(!await x.ask('이 사람의 글을 숨길까요? 서로 팔로우도 끊겨요.','숨기기'))return;
      try{await sv.wall(u);S.walls.add(u);S.fo.delete(u);S.by?.delete(u);moved();if(WHO?.u===u)WHO.d.close();document.querySelectorAll('.ofFd [data-ofu]').forEach(a=>{if(a.dataset.ofu===u)a.remove()});say('숨겼어요')}catch{fail()}}
  }
  return{who,open,saved,count,matesOpen,spot,mark,html,load,sync,fill,line,click,agree,down,S}
}
return{NEWS,newsKey,newsOf,look,rank,line2,MULTI,dots,tally,pidOf,openable,state,postOf,placeOf,nickOK,shown,merge,picsOf,server,view}
});
