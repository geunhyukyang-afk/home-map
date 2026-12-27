// 사장님이 등록한 가게 정보. 사장님 화면(shop/), 가게 창(index.html), 관리자 화면(admin/)이 함께 쓴다.
// 신청은 문의함(reports)에 넣고, 관리자가 사장님인지 확인하면 pub/shop_{카카오 장소 번호}에 올린다. 지금 서버 규칙 그대로 쓴다.
(function(root,make){const m=make();if(typeof module==='object'&&module.exports)module.exports=m;else root.ShopInfo=m})(typeof self!=='undefined'?self:this,()=>{
'use strict';
// 받을 정보의 범위와 개인정보 안내가 정해지면 켠다. 꺼져 있으면 앱에는 흔적이 없고, 사장님 화면은 보내지 않는 체험으로만 열린다.
const ON=false;
const DAYS=['월','화','수','목','금','토','일'],MENUS=10,PICS=3,PICMAX=200000,PROOFMAX=800000;
const PID=/^\d{3,15}$/,RID=/^[a-z0-9]{10,40}$/,PIC=/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
const line=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const time=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||'')?v:'';
const link=v=>{try{const u=new URL(String(v||'').trim());return u.protocol==='https:'&&!u.username&&u.href.length<=300?u.href:''}catch{return''}};
const phone=v=>{const s=line(v,20);return /^[0-9+][0-9 -]{6,18}$/.test(s)?s:''};
// 사업자등록번호 열 자리의 마지막 자리가 맞는지 본다. 잘못 누른 번호만 걸러내고, 진짜인지는 관리자가 확인한다.
function bno(v){
  const n=String(v||'').replace(/\D/g,'');if(n.length!==10||/^0+$/.test(n))return'';
  const w=[1,3,7,1,3,7,1,3,5],s=w.reduce((a,k,i)=>a+k*n[i],0)+Math.floor(5*n[8]/10);
  return (10-s%10)%10===+n[9]?n:''
}
const bnoText=n=>n.slice(0,3)+'-'+n.slice(3,5)+'-'+n.slice(5);
// 정한 칸만, 정한 길이로. 서버에서 받은 값도 화면에 내기 전에 다시 거친다.
function clean(v){
  v=v&&typeof v==='object'?v:{};
  const open=time(v.open),close=time(v.close),off=v.off==='none'?'none':DAYS.filter(d=>Array.isArray(v.off)&&v.off.includes(d));
  return{say:line(v.say,60),open:open&&close?open:'',close:open&&close?close:'',off,rest:line(v.rest,30),
    menu:(Array.isArray(v.menu)?v.menu:[]).map(m=>({n:line(m?.n,30),p:Math.round(+m?.p)})).filter(m=>m.n&&m.p>0&&m.p<1e8).slice(0,MENUS),
    tel:phone(v.tel),link:link(v.link),park:['yes','no'].includes(v.park)?v.park:''}
}
const picsOf=v=>(Array.isArray(v)?v:[]).filter(p=>typeof p==='string'&&p.length<=PICMAX&&PIC.test(p)).slice(0,PICS);
const empty=(i,pics)=>!(i.say||i.open||i.off==='none'||i.off.length||i.menu.length||i.link||i.park||pics?.length);
// 적은 것이 거르는 동안 말없이 사라지지 않게, 고칠 칸을 알려 준다.
function wrong(v){
  if(!!v.open!==!!v.close)return['open','여는 시각과 닫는 시각을 모두 골라 주세요.'];
  const i=(v.menu||[]).findIndex(m=>!!line(m.n,30)!==(+m.p>0)||+m.p>=1e8);if(i>=0)return['menu'+i,'메뉴 이름과 가격을 모두 입력해 주세요.'];
  if(line(v.tel,20)&&!phone(v.tel))return['tel','전화번호를 다시 확인해 주세요.'];
  if(String(v.link||'').trim()&&!link(v.link))return['link','https로 시작하는 주소를 입력해 주세요.'];
  return null
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const won=n=>n.toLocaleString('ko-KR')+'원';
const day=t=>t>0?new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'}).format(new Date(t)):'';
const hours=i=>[i.open?i.open+'~'+(i.close<=i.open?'다음 날 ':'')+i.close:'',i.off==='none'?'쉬는 날 없음':i.off.length?i.off.join(', ')+' 휴무':''].filter(Boolean).join(' · ');
// 가게 창에 보이는 묶음. 우리가 확인한 사실이 아니라 사장님이 쓴 글이라는 것을 제목에 밝힌다.
function html(raw){
  const i=clean(raw?.info),P=picsOf(raw?.pics);if(empty(i,P)&&!i.tel)return'';
  const row=(k,v)=>v?'<div class="siR"><dt>'+k+'</dt><dd>'+v+'</dd></div>':'';
  return'<section class="siBox" aria-label="사장님이 쓴 가게 정보"><h3>사장님이 쓴 가게 정보<small>'+day(+raw.at||0)+'</small></h3>'+
    (i.say?'<p class="siSay">'+esc(i.say)+'</p>':'')+
    (P.length?'<div class="siPh">'+P.map((p,n)=>'<img src="'+p+'" alt="사장님이 올린 사진 '+(n+1)+'">').join('')+'</div>':'')+
    '<dl>'+row('영업',esc(hours(i)).replace(/ (휴무|없음)/,'\u00a0$1').replace(' · ',' ·<wbr> '))+row('쉬는 시간',esc(i.rest))+row('주차',i.park==='yes'?'가능':i.park==='no'?'불가':'')+row('전화',i.tel?'<a href="tel:'+i.tel.replace(/[^\d+]/g,'')+'">'+esc(i.tel)+'</a>':'')+'</dl>'+
    (i.menu.length?'<ul class="siMenu">'+i.menu.map(m=>'<li><span>'+esc(m.n)+'</span><b>'+won(m.p)+'</b></li>').join('')+'</ul>':'')+
    (i.link?'<a class="siGo" href="'+esc(i.link)+'" target="_blank" rel="noopener noreferrer nofollow">예약하기</a>':'')+'</section>'
}
const CSS='.siBox{margin:16px 0;padding:16px;border-radius:16px;background:#F7F7F6;color:#243048}.siBox h3{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 8px;margin:0 0 10px;font-size:15px;line-height:1.4}.siBox h3 small{font-size:13px;font-weight:500;color:#667085}.siBox .siSay{margin:0 0 12px;font-size:15px;line-height:1.5;overflow-wrap:anywhere}.siPh{display:flex;gap:8px;overflow-x:auto;margin:0 0 12px;scrollbar-width:none}.siPh img{flex:none;width:132px;height:132px;object-fit:cover;border-radius:12px}.siBox dl{margin:0}.siR{display:flex;gap:12px;padding:5px 0;font-size:14px;line-height:1.5}.siR dt{flex:none;width:64px;color:#667085}.siR dd{margin:0;min-width:0;overflow-wrap:anywhere}.siR a{color:inherit}.siMenu{list-style:none;margin:8px 0 0;padding:8px 0 0;border-top:1px solid #E6E7EA}.siMenu li{display:flex;justify-content:space-between;gap:12px;padding:5px 0;font-size:14px;line-height:1.5}.siMenu span{min-width:0;overflow-wrap:anywhere}.siMenu b{flex:none;font-weight:600}.siBox .siGo{display:flex;align-items:center;justify-content:center;min-height:44px;margin-top:12px;border-radius:12px;background:#fff;border:1px solid #D1D6DB;color:#243048;font-size:14px;font-weight:600;text-decoration:none}';

// 가게 창에서 읽기: 등록된 가게 번호만 한 번 받고, 거기 있는 가게만 하나씩 받는다. 없는 가게는 서버에 묻지 않는다.
function reader(get){
  let ids=null;const got=new Map();
  const list=()=>ids||=get('pub/shops').then(d=>new Set(Object.keys(d?.ids||{})),e=>{ids=null;throw e});
  return id=>{
    if(!PID.test(id||''))return Promise.resolve(null);
    if(!got.has(id))got.set(id,list().then(s=>s.has(id)?get('pub/shop_'+id):null).catch(()=>{got.delete(id);return null}));
    return got.get(id)
  }
}
function fill(box,read){
  for(const el of box?.querySelectorAll?.('[data-shopinfo]:empty')||[])read(el.dataset.shopinfo).then(d=>{if(d&&el.isConnected&&!el.firstChild)el.innerHTML=html(d)})
}

// 한 가게가 지금 어떤 상태인지. L은 내 신청, live는 지금 앱에 보이는 것(내 것일 때만).
// wait: 확인 중, back: 다시 보내야 함, off: 내리는 중, live: 보이는 중
function status(L,live){
  const n=[...L].sort((a,b)=>b.at-a.at)[0];
  if(n&&n.st!=='done')return n.off?'off':'wait';
  if(n?.no)return'back';
  return live?'live':'gone'
}
function group(reqs,lives){
  const M=new Map();
  for(const r of reqs)if(PID.test(r.pid||'')){if(!M.has(r.pid))M.set(r.pid,[]);M.get(r.pid).push(r)}
  return[...M].map(([pid,L])=>{L.sort((a,b)=>b.at-a.at);const live=lives.get(pid)||null;return{pid,name:L[0].name,addr:L[0].addr,last:L[0],live,st:status(L,live)}}).filter(s=>s.st!=='gone').sort((a,b)=>b.last.at-a.last.at)
}

// 사장님이 서버와 주고받는 일. 자기 신청만 넣고, 읽고, 지운다. 보이는 것을 바꾸는 일은 관리자만 한다.
function owner(fdb,uid,now=Date.now){
  const at=id=>fdb.doc('reports/'+id),S={source:'server'};
  const newId=()=>now().toString(36)+Math.random().toString(36).slice(2,10).padEnd(8,'0');
  const reqs=async()=>(await fdb.collection('reports').where('uid','==',uid).where('kind','==','store').get(S)).docs.map(d=>({id:d.id,...d.data()}));
  const live=async pid=>{const s=await fdb.doc('pub/shop_'+pid).get(S),d=s.exists?s.data():null;return d?.by===uid?d:null};
  const parts=r=>[r.id,...Array.from({length:Math.min(PICS,r.pics||0)},(_,i)=>r.id+'_p'+i),...(r.proof?[r.id+'_c']:[])];
  // 새 것을 다 넣은 뒤에만, 기다리던 옛 신청을 지운다. 이미 확인받은 신청은 관리자가 새 것을 확인할 때 지운다.
  async function send(shop,info,pics,proof,off){
    if(!PID.test(shop.id))throw Error('place');
    const old=(await reqs()).filter(r=>r.pid===shop.id&&(r.st!=='done'||r.no)),id=newId(),w=fdb.batch(),P=off?[]:picsOf(pics);
    P.forEach((d,i)=>w.set(at(id+'_p'+i),{fp:id,i,d,uid}));
    if(proof)w.set(at(id+'_c'),{fp:id,d:proof.d,uid});
    w.set(at(id),{text:(off?'[가게 내리기] ':'[가게 등록] ')+line(shop.name,60),biz:1,kind:'store',org:line(shop.name,60),uid,at:now(),st:'wait',pid:shop.id,name:line(shop.name,60),addr:line(shop.addr,120),
      ...(off?{off:true}:{info:clean(info),pics:P.length}),...(proof?{proof:{bno:proof.bno}}:{})});
    for(const r of old)for(const x of parts(r))w.delete(at(x));
    await w.commit();return id
  }
  return{reqs,live,send,
    list:async()=>{const R=await reqs(),L=new Map();await Promise.all([...new Set(R.map(r=>r.pid))].filter(p=>PID.test(p||'')).map(async p=>{const d=await live(p);if(d)L.set(p,d)}));return group(R,L)},
    pics:async r=>picsOf(await Promise.all(Array.from({length:Math.min(PICS,r.pics||0)},(_,i)=>at(r.id+'_p'+i).get(S).then(s=>s.data()?.d)))),
    drop:async r=>{const w=fdb.batch();for(const x of parts(r))w.delete(at(x));await w.commit()}}
}

// 관리자가 하는 일. 확인이 끝나면 등록번호와 등록증 사진은 바로 지운다.
function keeper(fdb,FV,stamp=Date.now){
  const at=id=>fdb.doc('reports/'+id),S={source:'server'},index=fdb.doc('pub/shops');
  const strip=(tx,r)=>{for(let i=0;i<Math.min(PICS,r.pics||0);i++)tx.delete(at(r.id+'_p'+i));if(r.proof)tx.delete(at(r.id+'_c'))};
  const fresh=async(tx,r)=>{const s=await tx.get(at(r.id));if(!s.exists||s.data().st==='done')throw Error('changed')};
  return{
    waiting:async()=>(await fdb.collection('reports').where('kind','==','store').where('st','in',['wait','working']).limit(200).get(S)).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.at-b.at),
    ids:async()=>Object.keys((await index.get(S)).data()?.ids||{}).filter(p=>PID.test(p)),
    live:async pid=>{const s=await fdb.doc('pub/shop_'+pid).get(S);return s.exists?s.data():null},
    // 등록한 사람이 탈퇴하면 신청 기록이 함께 지워진다. 그런 가게를 찾아 내릴 수 있게 한다.
    left:async d=>!RID.test(d?.rid||'')||!(await at(d.rid).get(S)).exists,
    pics:async r=>picsOf(await Promise.all(Array.from({length:Math.min(PICS,r.pics||0)},(_,i)=>at(r.id+'_p'+i).get(S).then(s=>s.data()?.d)))),
    proof:async r=>{const d=(await at(r.id+'_c').get(S)).data()?.d;return typeof d==='string'&&PIC.test(d)?d:''},
    approve:(r,pics,log)=>fdb.runTransaction(async tx=>{
      const pub=fdb.doc('pub/shop_'+r.pid);await fresh(tx,r);const was=await tx.get(pub),old=was.exists?was.data():null;
      if(old?.by!==r.uid&&!r.proof)throw Error('proof');
      const prior=old?.rid&&old.rid!==r.id&&RID.test(old.rid)?await tx.get(at(old.rid)):null;
      tx.set(pub,{by:r.uid,rid:r.id,name:line(r.name,60),addr:line(r.addr,120),info:clean(r.info),pics:picsOf(pics),at:stamp()});
      tx.set(index,{ids:{[r.pid]:1}},{merge:true});
      strip(tx,r);tx.update(at(r.id),{st:'done',reply:'가게 정보가 우리터에 보여요.',pics:0,proof:FV.delete(),updatedAt:FV.serverTimestamp()});
      if(prior?.exists)tx.delete(at(old.rid));log?.(tx)
    }),
    refuse:(r,why,log)=>fdb.runTransaction(async tx=>{
      await fresh(tx,r);if(r.proof)tx.delete(at(r.id+'_c'));
      tx.update(at(r.id),{st:'done',no:true,reply:line(why,200),proof:FV.delete(),updatedAt:FV.serverTimestamp()});log?.(tx)
    }),
    // 내려 달라는 신청이거나, 관리자가 직접 내릴 때.
    remove:(pid,req,log)=>fdb.runTransaction(async tx=>{
      const pub=fdb.doc('pub/shop_'+pid),s=await tx.get(pub),d=s.exists?s.data():null;if(req)await fresh(tx,req);
      if(req&&d&&d.by!==req.uid)throw Error('owner');
      const src=d?.rid&&RID.test(d.rid)?await tx.get(at(d.rid)):null;
      tx.delete(pub);tx.set(index,{ids:{[pid]:FV.delete()}},{merge:true});
      if(src?.exists)tx.delete(at(d.rid));if(req)tx.delete(at(req.id));log?.(tx)
    })
  }
}
return{ON,DAYS,MENUS,PICS,PICMAX,PROOFMAX,PID,bno,bnoText,clean,picsOf,empty,wrong,hours,html,CSS,reader,fill,status,group,owner,keeper,esc,line}
});
