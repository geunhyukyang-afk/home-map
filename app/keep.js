/* 추억을 잃지 않게 지키는 부품: 저장 확인, 휴지통, 파일로 받기, 파일로 되살리기, 이 휴대전화의 사본, 끊을 때 가지고 나오기.
   저장 규칙은 바꾸지 않는다. 휴지통은 나만 읽는 private/{uid} 안에, 지웠다는 표시는 couples/{cid}/gone 안에 둔다. */
(function(root){
'use strict';
const DAY=86400000,BIN=30,ID=/^[A-Za-z0-9_-]{1,60}$/,PIC=/^[a-z0-9]{6,40}$/,JPG=/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/,SRV={source:'server'};
const at=cid=>'couples/'+cid,mine=uid=>'private/'+uid,picsOf=n=>[...new Set((Array.isArray(n?.pics)?n.pics:[]).filter(x=>typeof x==='string'&&PIC.test(x)))];
const rows=q=>q.docs.map(d=>({id:d.id,data:d.data()}));
// 여럿을 몇 개씩 나눠 한다. 하나라도 실패하면 멈춘다.
async function each(L,n,f){for(let i=0;i<L.length;i+=n)await Promise.all(L.slice(i,i+n).map((x,k)=>f(x,i+k)))}
const live=alive=>{if(alive&&!alive())throw Error('session')};

/* 1. 저장 확인: 서버에서 다시 읽어 올린 것과 똑같은지 본다. 빠졌으면 다시 올린다. 끝까지 안 맞으면 멈추고 알린다. */
async function ensure(fdb,cid,id,note,pics=[],{alive,uid=note.uid}={}){
  const ref=fdb.doc(at(cid)+'/comments/'+id);
  for(let t=0;t<3;t++){
    live(alive);
    const s=await ref.get(SRV),want=picsOf(note),have=s.exists?picsOf(s.data()):[],bad=[];
    await each(pics,4,async p=>{const x=await fdb.doc(at(cid)+'/pics/'+p.id).get(SRV);if(!x.exists||x.data().d!==p.d)bad.push(p)});
    const noteOk=s.exists&&s.data().uid===uid&&s.data().text===note.text&&want.length===have.length&&want.every((x,i)=>x===have[i]);
    if(noteOk&&!bad.length)return true;
    if(t===2)break;
    live(alive);
    await each(bad,4,p=>fdb.doc(at(cid)+'/pics/'+p.id).set({uid,note:id,at:note.at,d:p.d}));
    if(!noteOk){live(alive);await ref.set(note)}
  }
  throw Error('unsure')
}

/* 2. 휴지통: 지우기 전에 내 기록과 사진을 나만 읽는 자리에 옮겨 담는다. 다 담긴 것을 확인한 뒤에만 지워도 된다. */
async function bin(fdb,uid,cid,id,{alive,now=Date.now()}={}){
  const s=await fdb.doc(at(cid)+'/comments/'+id).get(SRV);if(!s.exists)return false;
  const n=s.data();if(n.uid!==uid)throw Error('owner');
  const L=picsOf(n),kept=[];
  await each(L,4,async p=>{
    const x=await fdb.doc(at(cid)+'/pics/'+p).get(SRV);live(alive);
    if(!x.exists)return;
    await fdb.doc(mine(uid)+'/trashpics/'+p).set({note:id,d:x.data().d});kept.push(p)
  });
  const R=rows(await fdb.collection(at(cid)+'/replies').where('to','==',id).get(SRV)).filter(r=>r.data.uid===uid);
  live(alive);
  await fdb.doc(mine(uid)+'/trash/'+id).set({cid,gone:now,note:n,replies:R,pics:L.filter(x=>kept.includes(x))});
  // 이 표시가 있으면 상대 휴대전화의 사본도 함께 지워진다. 글이나 사진은 담지 않는다.
  await fdb.doc(at(cid)+'/gone/'+id).set({by:uid,at:now});
  return true
}
const binList=async(fdb,uid,now=Date.now())=>rows(await fdb.collection(mine(uid)+'/trash').get(SRV)).map(x=>({id:x.id,...x.data,left:Math.max(0,Math.ceil((x.data.gone+BIN*DAY-now)/DAY))})).sort((a,b)=>b.gone-a.gone);
const same=(n,cid,from)=>{const o={...n,ok:{}};if(cid!==from){delete o.like;if(o.ck===true&&o.ps==='ll')for(const k of ['ps','lat','lng','ll'])delete o[k]}return o};
async function unbin(fdb,uid,cid,id,{alive}={}){
  const s=await fdb.doc(mine(uid)+'/trash/'+id).get(SRV);if(!s.exists)return false;
  const t=s.data(),to=fdb.doc(at(cid)+'/comments/'+id);live(alive);
  // 사진을 먼저, 글을 마지막에. 끊겨도 휴지통에 그대로 있어 다시 누르면 된다.
  await each(t.pics||[],4,async p=>{
    const x=await fdb.doc(mine(uid)+'/trashpics/'+p).get(SRV);live(alive);
    if(!x.exists)throw Error('pics');
    await fdb.doc(at(cid)+'/pics/'+p).set({uid,note:id,at:t.note.at,d:x.data().d})
  });
  live(alive);
  if(!(await to.get(SRV)).exists)await to.set(same(t.note,cid,t.cid));
  for(const r of t.replies||[]){live(alive);await fdb.doc(at(cid)+'/replies/'+r.id).set(r.data)}
  await fdb.doc(at(cid)+'/gone/'+id).delete();
  await drop(fdb,uid,id,t.pics);return true
}
async function drop(fdb,uid,id,pics){
  const L=pics||(await fdb.doc(mine(uid)+'/trash/'+id).get(SRV)).data()?.pics||[];
  await each(L,8,p=>fdb.doc(mine(uid)+'/trashpics/'+p).delete());await fdb.doc(mine(uid)+'/trash/'+id).delete()
}
// 앱을 열 때 30일이 지난 것만 치운다.
async function sweep(fdb,uid,now=Date.now()){let n=0;for(const x of await binList(fdb,uid,now))if(x.gone+BIN*DAY<=now){await drop(fdb,uid,x.id,x.pics);n++}return n}
// 탈퇴: 휴지통도 남김없이 비운다. 글을 못 담고 끊긴 사진까지 지운다.
async function purge(fdb,uid){for(const k of ['trashpics','trash'])await each((await fdb.collection(mine(uid)+'/'+k).get(SRV)).docs,8,d=>d.ref.delete())}

/* 3. 파일로 받기: 압축 파일 하나. 사진은 그냥 사진 파일이고, 글과 장소는 어디서나 열리는 글 파일이다. */
// 이 목록에 있는 칸만 담는다. 소득, 자산, 직장은 다른 문서에 있어 여기로 들어오지 않는다.
const FIELDS=['item','text','at','hn','hs','alias','pn','pa','place','ps','pu','lat','lng','area','cat','fd','rt','rv','kw','tg','lk','pics','stops','priv','sp','vis','hid','ck'];
const pack=(n,own)=>{const o={};for(const k of FIELDS)if(n[k]!==undefined)o[k]=n[k];
  // 상대 휴대전화가 잰 좌표는 담지 않는다. 직접 찍은 자리는 담는다.
  if(!own&&o.ck===true&&o.ps==='ll')for(const k of ['ps','lat','lng'])delete o[k];return o};
const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^c>>>1:c>>>1;t[i]=c>>>0}return t})();
const crc=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^c>>>8;return (c^0xFFFFFFFF)>>>0};
const enc=s=>new TextEncoder().encode(s),kst=t=>new Date(+t+9*3600000);
const day=t=>kst(t).toISOString().slice(0,10);
function zipper(){
  const parts=[],dir=[];let off=0;
  const add=(name,data,t)=>{
    const n=enc(name),c=crc(data),d=kst(t),y=Math.max(1980,d.getUTCFullYear()),dt=(y-1980)<<9|(d.getUTCMonth()+1)<<5|d.getUTCDate(),tm=d.getUTCHours()<<11|d.getUTCMinutes()<<5|d.getUTCSeconds()>>1;
    const h=(sig,cen)=>{const b=new DataView(new ArrayBuffer(cen?46:30));let p=0;const s=v=>{b.setUint16(p,v,true);p+=2},l=v=>{b.setUint32(p,v,true);p+=4};
      l(sig);if(cen)s(20);s(20);s(0x800);s(0);s(tm);s(dt);l(c);l(data.length);l(data.length);s(n.length);s(0);if(cen){s(0);s(0);s(0);l(0);l(off)}return new Uint8Array(b.buffer)};
    if(off+data.length>0xF0000000||dir.length>60000)throw Error('huge');
    const c0=h(0x02014b50,true),l0=h(0x04034b50,false);
    // 사진마다 덩어리로 바꿔 두면 브라우저가 기억 공간 대신 저장 공간에 둘 수 있다.
    parts.push(new Blob([l0,n,data]));dir.push(c0,n);off+=30+n.length+data.length
  };
  const done=()=>{const size=dir.reduce((s,x)=>s+x.length,0),e=new DataView(new ArrayBuffer(22)),k=dir.length/2;e.setUint32(0,0x06054b50,true);e.setUint16(8,k,true);e.setUint16(10,k,true);e.setUint32(12,size,true);e.setUint32(16,off,true);return new Blob([...parts,...dir,new Uint8Array(e.buffer)],{type:'application/zip'})};
  return {add,done}
}
const bytes=d=>{const s=atob(d.slice(d.indexOf(',')+1)),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b};
const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return 'data:image/jpeg;base64,'+btoa(s)};
// 사진 파일에 찍은 날(기록의 날)을 적는다. 사진첩에 넣으면 그날 자리에 놓인다. 되살릴 때는 이 줄만 떼면 처음 그대로다.
const EXIF=t=>{const b=new Uint8Array(82),v=new DataView(b.buffer),s=kst(t).toISOString().slice(0,19).replace(/-/g,':').replace('T',' ');
  b.set([0xFF,0xE1,0,80,69,120,105,102,0,0,0x49,0x49,42,0,8,0,0,0]);const e=(p,tag,ty,n,x)=>{v.setUint16(p,tag,true);v.setUint16(p+2,ty,true);v.setUint32(p+4,n,true);v.setUint32(p+8,x,true)};
  v.setUint16(18,1,true);e(20,0x8769,4,1,26);v.setUint16(36,1,true);e(38,0x9003,2,20,44);b.set(enc(s),54);return b};
const dated=(b,t)=>{const x=EXIF(t),o=new Uint8Array(b.length+x.length);o.set(b.subarray(0,2));o.set(x,2);o.set(b.subarray(2),2+x.length);return o};
const undated=b=>{const x=EXIF(0);for(let i=0;i<54;i++)if(b[i+2]!==x[i])return b;const o=new Uint8Array(b.length-82);o.set(b.subarray(0,2));o.set(b.subarray(84),2);return o};
const mark=async uid=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',enc('uriteo:'+uid)))].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('');
const placeOf=n=>[n.alias,n.pn,n.hn].find(x=>typeof x==='string'&&x.trim())?.trim()||'';
const fileName=s=>String(s).replace(/[\\/:*?"<>|\u0000-\u001f\u200e\u200f\u202a-\u202e]/g,' ').replace(/\s+/g,' ').trim().replace(/^\.+|\.+$/g,'').slice(0,30);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const web=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:''}catch{return ''}};
const lines=n=>{const L=[],S=Array.isArray(n.stops)?n.stops:[],p=placeOf(n);
  if(p)L.push('장소: '+p);if(/^\d{3,15}$/.test(n.place||''))L.push('지도: https://place.map.kakao.com/'+n.place);else if(Number.isFinite(n.lat)&&Number.isFinite(n.lng))L.push('지도: https://map.kakao.com/link/map/'+n.lat+','+n.lng);
  if(web(n.pu))L.push('가게: '+web(n.pu));if(web(n.lk))L.push('링크: '+web(n.lk));if(n.rt>0)L.push('점수: '+n.rt*20+'점');
  if(n.text)L.push(n.text);
  S.forEach((s,i)=>{const v=(Array.isArray(n.priv)?n.priv:[]).find(x=>x?.i===i)||{},q=s.p||v.p;L.push((i+1)+'. '+(s.n||v.n||'들른 곳')+(s.t?' - '+s.t:''));if(/^\d{3,15}$/.test(q||''))L.push('   지도: https://place.map.kakao.com/'+q);else if(Number.isFinite(v.la)&&Number.isFinite(v.ln))L.push('   지도: https://map.kakao.com/link/map/'+v.la+','+v.ln)});
  if(Array.isArray(n.kw)&&n.kw.length)L.push(n.kw.map(k=>'#'+k).join(' '));return L};
async function make(fdb,{uid,cid,members=[uid],name=()=>'',step=()=>{},alive,local,now=Date.now()}){
  const ok=new Set(members),N=rows(await fdb.collection(at(cid)+'/comments').get(SRV)).filter(x=>ID.test(x.id)&&ok.has(x.data.uid)).sort((a,b)=>(+a.data.at||0)-(+b.data.at||0)),R=rows(await fdb.collection(at(cid)+'/replies').get(SRV)).filter(r=>ok.has(r.data.uid)&&typeof r.data.text==='string');
  live(alive);
  const z=zipper(),who={},all=N.reduce((s,x)=>s+picsOf(x.data).length,0),used=new Set(),notes=[],txt=[],htm=[];let n=0,lost=0;
  for(const u of members)who[u]=await mark(u);
  const say=u=>name(u)||(u===uid?'나':'상대');
  step(0,all);
  for(const {id,data:c} of N){
    const P=picsOf(c),files={},t=+c.at||now,got=new Array(P.length);
    for(let i=0;i<P.length;i+=4){
      await Promise.all(P.slice(i,i+4).map(async(p,k)=>{let d=await local?.(p)||'';if(!JPG.test(d))d=(await fdb.doc(at(cid)+'/pics/'+p).get(SRV)).data()?.d;got[i+k]=JPG.test(d||'')?d:''}));live(alive);
      for(let k=i;k<Math.min(i+4,P.length);k++){
        n++;if(!got[k]){lost++;continue}
        const base='사진/'+[day(t),fileName(placeOf(c))].filter(Boolean).join(' ');let f,j=1;do f=base+' '+j+++'.jpg';while(used.has(f));
        used.add(f);files[P[k]]=f;z.add(f,dated(bytes(got[k]),t+k*1000),t+k*2000);got[k]=''
      }
      step(n,all)
    }
    const rs=R.filter(r=>r.data.to===id).sort((a,b)=>a.data.at-b.data.at),L=lines(pack(c,c.uid===uid));
    notes.push({id,by:who[c.uid],...pack(c,c.uid===uid),files,...(rs.length?{replies:rs.map(r=>({id:r.id,by:who[r.data.uid],text:r.data.text,at:+r.data.at||t}))}:{})});
    const miss=P.length-Object.keys(files).length;
    txt.push(day(t)+' · '+say(c.uid),...L,...Object.values(files).map(f=>'사진: '+f.slice(3)),...(miss?['서버에서 찾지 못한 사진 '+miss+'장']:[]),...rs.map(r=>'댓글('+say(r.data.uid)+'): '+r.data.text),'');
    htm.push('<article><h2>'+day(t).replace(/-/g,'.')+'</h2><small>'+esc(say(c.uid))+'</small>'+L.map(x=>'<p>'+esc(x).replace(/https?:\/\/[^\s&]+/g,u=>'<a href="'+u+'">'+u+'</a>')+'</p>').join('')+Object.values(files).map(f=>'<img loading="lazy" alt="" src="'+f.split('/').map(encodeURIComponent).join('/')+'">').join('')+rs.map(r=>'<p class="r"><b>'+esc(say(r.data.uid))+'</b> '+esc(r.data.text)+'</p>').join('')+'</article>')
  }
  z.add('글과 장소.txt',enc('\ufeff가보니에서 '+day(now)+'에 받은 추억이에요. 기록 '+N.length+'개, 사진 '+(all-lost)+'장.\r\n\r\n'+txt.join('\n').replace(/\r?\n/g,'\r\n')),now);
  z.add('컴퓨터에서 보기.html',enc('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>우리 추억</title><style>body{max-width:640px;margin:0 auto;padding:24px 20px;font:16px/1.6 sans-serif;color:#222;word-break:keep-all;overflow-wrap:anywhere}article{margin:0 0 48px}h2{margin:0;font-size:20px}small{color:#666}p{margin:6px 0;white-space:pre-wrap}img{display:block;width:100%;margin:8px 0;border-radius:8px}.r{color:#555}</style><h1>우리 추억</h1>'+htm.reverse().join('')+'</html>'),now);
  // 잃은 뒤에도 되살릴 수 있게, 받은 사람이 누구였는지는 알아볼 수 없는 값으로만 적는다.
  z.add('되살리기.json',enc(JSON.stringify({app:'uriteo-memories',v:1,at:now,me:who[uid],notes})),now);
  return {blob:z.done(),name:'가보니_추억_'+day(now)+'.zip',notes:N.length,pics:all-lost,lost}
}

/* 4. 파일로 되살리기: 서버에 없는 것만 채운다. 있는 기록은 바꾸지 않는다. */
async function open(file){
  const no=()=>Error('file'),view=async(a,b)=>new DataView(await file.slice(a,b).arrayBuffer());
  if(!file||file.size<22)throw no();
  const back=Math.min(file.size,65557),t=await view(file.size-back,file.size);let e=-1;for(let i=back-22;i>=0;i--)if(t.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw no();
  const size=t.getUint32(e+12,true),off=t.getUint32(e+16,true),d=await view(off,off+size),M=new Map();
  for(let p=0;p+46<=d.byteLength&&d.getUint32(p,true)===0x02014b50;){
    const nl=d.getUint16(p+28,true),nm=new TextDecoder().decode(new Uint8Array(d.buffer,p+46,nl)).normalize('NFC');
    // 풀었다가 다시 묶으면 앞에 묶음 이름이 붙는다. 뒤쪽 이름으로 찾는다.
    M.set(nm.replace(/^.*?(?=사진\/[^/]+$|[^/]+$)/,''),{how:d.getUint16(p+10,true),crc:d.getUint32(p+16,true),n:d.getUint32(p+20,true),full:d.getUint32(p+24,true),at:d.getUint32(p+42,true)});
    p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true)
  }
  const read=async(nm,max)=>{
    const x=M.get(nm);if(!x)return null;if(x.full>max)throw no();
    const h=await view(x.at,x.at+30);if(h.getUint32(0,true)!==0x04034b50)throw no();
    const s=x.at+30+h.getUint16(26,true)+h.getUint16(28,true);let b=file.slice(s,s+x.n);
    if(x.how===8)b=await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();else if(x.how)throw no();
    const u=new Uint8Array(await b.arrayBuffer());if(u.length!==x.full||crc(u)!==x.crc)throw no();return u
  };
  let j;try{j=JSON.parse(new TextDecoder().decode(await read('되살리기.json',50e6)))}catch{throw no()}
  if(j?.app!=='uriteo-memories'||j.v!==1||!Array.isArray(j.notes))throw no();
  const notes=j.notes.filter(n=>n&&ID.test(n.id||'')&&typeof n.by==='string'&&Number.isFinite(n.at)&&typeof n.item==='string');
  return {at:+j.at||0,me:String(j.me||''),notes,pics:notes.reduce((s,n)=>s+Object.keys(n.files||{}).length,0),pic:async f=>{const b=await read(String(f).normalize('NFC'),2e6);return b&&b64(undated(b))}}
}
const back=(n,uid)=>{const o=pack(n,true);for(const k of ['lk','pu'])if(o[k]!==undefined&&!web(o[k]))delete o[k];o.pics=picsOf(o);if(!o.pics.length)delete o.pics;return {...o,text:String(o.text||''),uid,ok:{}}};
async function restore(fdb,{uid,cid,step=()=>{},alive},z){
  const my=await mark(uid),known=z.notes.some(n=>n.by===my),as=known?my:z.me,own=z.notes.filter(n=>n.by===as),r={notes:0,pics:0,had:0,other:z.notes.length-own.length,lost:0};let k=0;
  for(const n of own){
    live(alive);
    const ref=fdb.doc(at(cid)+'/comments/'+n.id),s=await ref.get(SRV),F=n.files||{};
    if(s.exists&&s.data().uid!==uid){step(++k,own.length);continue}
    // 서버에 글이 남아 있으면 그 글이 지금 가리키는 사진만 채운다. 일부러 뺀 사진은 되살리지 않는다.
    const note=s.exists?s.data():back(n,uid);
    await each(picsOf(note),4,async p=>{
      const to=fdb.doc(at(cid)+'/pics/'+p);if((await to.get(SRV)).exists)return;
      const d=Object.hasOwn(F,p)?await z.pic(F[p]):null;if(!d||!JPG.test(d)||d.length>200000){r.lost++;return}
      live(alive);await to.set({uid,note:n.id,at:n.at,d});r.pics++
    });
    live(alive);
    if(s.exists)r.had++;else{await ref.set(note);await fdb.doc(at(cid)+'/gone/'+n.id).delete();r.notes++;
      for(const x of Array.isArray(n.replies)?n.replies:[])if(x?.by===as&&ID.test(x.id||'')&&typeof x.text==='string')await fdb.doc(at(cid)+'/replies/'+x.id).set({uid,to:n.id,text:x.text,at:+x.at||n.at})}
    step(++k,own.length)
  }
  return r
}

/* 5. 이 휴대전화의 사본: 앱을 여는 동안 조금씩 저절로 받아 둔다. 누를 것도, 허락받을 것도 없다. */
function copy(key){
  let P=null;const nm='uriteo-keep/'+key;
  const db=()=>P||=new Promise((go,no)=>{const q=indexedDB.open(nm,1);q.onupgradeneeded=()=>{q.result.createObjectStore('notes');q.result.createObjectStore('pics')};q.onsuccess=()=>{q.result.onversionchange=()=>{q.result.close();P=null};go(q.result)};q.onerror=q.onblocked=()=>{P=null;no(Error('device'))}});
  const run=async(s,mode,f)=>{const d=await db();return new Promise((go,no)=>{const t=d.transaction(s,mode),q=f(t.objectStore(s));t.oncomplete=()=>go(q?.result);t.onabort=t.onerror=()=>no(t.error||Error('device'))})};
  // 여럿을 쓸 때는 한 번에 묶는다. 하나씩 열고 닫으면 그때마다 화면이 멈칫한다.
  const many=(s,f)=>run(s,'readwrite',o=>{f(o)});
  // 어디까지 살펴봤는지 적어 두는 자리. 기록이 아니므로 셀 때 뺀다.
  const LOOK='.look';
  const get=(s,k)=>run(s,'readonly',o=>o.get(k)),keys=async s=>(await run(s,'readonly',o=>o.getAllKeys())).filter(k=>k!==LOOK),put=(s,k,v)=>run(s,'readwrite',o=>o.put(v,k)),del=(s,k)=>run(s,'readwrite',o=>o.delete(k));
  const pic=async p=>{const b=await get('pics',p).catch(()=>null);return b?.d instanceof Uint8Array?b64(b.d):''};
  const wipeNote=async(id,n)=>{for(const p of picsOf(n))await del('pics',p);await del('notes',id)};
  // 한 번에 max장까지만 받는다. 서버에 있는데 여기 없는 것만 받아 무료 조회 횟수를 아낀다.
  // pull: 사진 한 장만 따로 받는 길. rest: 손을 뗄 때까지 기다리는 일. 둘 다 없어도 돈다.
  async function sync(fdb,{uid,cid,members,alive,max=40,look=8,now=Date.now(),pull=async p=>(await fdb.doc(p).get(SRV)).data()?.d,rest=async()=>{}}){
    const N=new Map(rows(await fdb.collection(at(cid)+'/comments').get(SRV)).filter(x=>members.includes(x.data.uid)).map(x=>[x.id,x.data])),gone=new Set((await fdb.collection(at(cid)+'/gone').get(SRV)).docs.map(d=>d.id)),lost=[];live(alive);
    const ids=await run('notes','readonly',o=>o.getAllKeys()),vals=await run('notes','readonly',o=>o.getAll()),was=new Map(ids.map((k,i)=>[k,vals[i]])),seen=was.get(LOOK);was.delete(LOOK);
    for(const [id,old] of was){
      const now=N.get(id);live(alive);
      if(now){const keep=new Set(picsOf(now));for(const p of picsOf(old))if(!keep.has(p))await del('pics',p);continue}
      // 지웠다는 표시가 있거나 떠난 사람의 것이면 여기서도 지운다. 표시 없이 없어진 것만 "사라진 것"이다.
      if(gone.has(id)||!members.includes(old?.uid))await wipeNote(id,old);else if(old.uid===uid)lost.push(id)
    }
    // 글은 바뀐 것만 한 묶음으로 적는다.
    const fresh=[];for(const [id,c] of N){const v=JSON.parse(JSON.stringify({...pack(c,c.uid===uid),uid:c.uid}));if(JSON.stringify(was.get(id))!==JSON.stringify(v))fresh.push([id,v])}
    if(fresh.length){live(alive);await many('notes',o=>{for(const [id,v] of fresh)o.put(v,id)})}
    const have=new Set(await keys('pics'));let n=0,left=0;
    for(const [id,c] of [...N].sort((a,b)=>(+b[1].at||0)-(+a[1].at||0)))for(const p of picsOf(c)){
      if(have.has(p))continue;if(n>=max){left++;continue}n++;
      await rest();live(alive);
      const d=await pull(at(cid)+'/pics/'+p);live(alive);if(JPG.test(d||''))await put('pics',p,{d:bytes(d),at:now});else if(c.uid===uid)lost.push(id)
    }
    // 화면은 이 사본을 먼저 보이므로, 서버에서 사진만 없어지면 눈치채지 못한다. 지난번에 본 다음 것부터 몇 장씩 서버에 있는지 본다.
    const old=[];for(const [id,c] of N)if(c.uid===uid)for(const p of picsOf(c))if(have.has(p))old.push({id,p});
    old.sort((a,b)=>a.p<b.p?-1:1);const from=Math.max(0,old.findIndex(x=>x.p>(seen?.p||''))),turn=[...old.slice(from),...old.slice(0,from)].slice(0,look);
    for(const x of turn){await rest();live(alive);if(!await pull(at(cid)+'/pics/'+x.p,true))lost.push(x.id)}
    if(turn.length)await put('notes',LOOK,{p:turn.at(-1).p});
    return {got:n,left,lost:[...new Set(lost)]}
  }
  // 서버에서 사라진 내 기록과 사진을 이 휴대전화의 사본으로 다시 올린다.
  async function heal(fdb,{uid,cid,alive},ids){
    let notes=0,pics=0;
    for(const id of ids){
      const o=await get('notes',id);if(!o||o.uid!==uid)continue;
      const ref=fdb.doc(at(cid)+'/comments/'+id),s=await ref.get(SRV);
      await each(picsOf(s.exists?s.data():o),4,async p=>{const to=fdb.doc(at(cid)+'/pics/'+p);if((await to.get(SRV)).exists)return;const d=await pic(p);if(!d)return;live(alive);await to.set({uid,note:id,at:o.at,d});pics++});
      live(alive);if(!s.exists){await ref.set(back(o,uid));notes++}
    }
    return {notes,pics}
  }
  const forget=async()=>{if(P){(await P).close();P=null}await new Promise((go,no)=>{const q=indexedDB.deleteDatabase(nm);q.onsuccess=()=>go();q.onerror=q.onblocked=()=>no(Error('device'))})};
  return {sync,heal,pic,forget,del:async id=>wipeNote(id,await get('notes',id)),count:async()=>({notes:(await keys('notes')).length,pics:(await keys('pics')).length})}
}

/* 6. 연결을 끊을 때: 나 혼자 쓰는 새 공간을 만들고 내 기록을 먼저 담는다. 다 담긴 뒤에만 나가야 한다. 새 공간의 번호를 돌려준다. */
async function carryOut(fdb,{uid,name='',from,alive,carry=root.HcCarry}){
  const user=fdb.doc(mine(uid)+'/d/carryout'),old=(await user.get(SRV)).data();live(alive);
  // 도중에 끊겼다가 다시 누르면 같은 공간에 이어 담는다.
  let to=old?.from===from&&typeof old.to==='string'?old.to:'';
  if(!to){to=fdb.collection('couples').doc().id;await user.set({from,to,at:Date.now()})}
  const g=fdb.doc(at(to));if(!old||!(await g.get(SRV).catch(()=>({exists:false}))).exists)await g.set({members:[uid],names:{[uid]:name},code:'own',at:Date.now()}); // code가 비어 있으면 상대가 떠난 공간이라는 뜻이라, 처음부터 내 것인 공간은 적어 둔다.
  live(alive);await carry.one(fdb,from,to,uid,alive||(()=>true));
  // 하나라도 덜 담겼으면 나가지 않는다.
  const A=rows(await fdb.collection(at(from)+'/comments').where('uid','==',uid).get(SRV)),B=new Map(rows(await fdb.collection(at(to)+'/comments').where('uid','==',uid).get(SRV)).map(x=>[x.id,x.data])),K=new Set((await fdb.collection(at(to)+'/pics').where('uid','==',uid).get(SRV)).docs.map(d=>d.id));
  if(A.some(x=>!B.has(x.id)))throw Error('carry');
  const miss=A.flatMap(x=>picsOf(x.data)).filter(p=>!K.has(p));
  for(const p of miss)if((await fdb.doc(at(from)+'/pics/'+p).get(SRV)).exists)throw Error('carry');
  return {to,notes:A.length,lost:miss.length}
}
const API={BIN,ensure,bin,binList,unbin,drop,sweep,purge,make,open,restore,copy,carryOut,pack,mark,dated,undated};
if(typeof module==='object'&&module.exports)module.exports=API;else root.HcKeep=API;
})(typeof window==='object'?window:globalThis);
