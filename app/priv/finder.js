/* finder */
(()=>{
// ── 묶음 finder: 전국 실거래 검색 · 면적별 실거래와 목표가 · 같은 날 같은 값 거래 안내 ──
// 본문은 묶음 괄호 안이라 patch 로 내놓은 창구(X_fdEnv)를 거쳐 쓴다. 바뀌는 값(NAT, me, marks, AAP, PRO, db, cur)은 E.이름 으로 그때그때 읽는다
const E=window.X_fdEnv;if(!E){console.error('finder: 본문 연결(X_fdEnv)이 없어요');return}
const {kr,esc,store,$,ym,num0,mk,people,kmLL,nvU,toast,NATL,APT,recWhy,natMerge,natAuto,renderApt,aSheet,saveMine}=E;
const arT=v=>E.arT(v,true);
function sizeChips(id,S,u){
 if(S.length<2)return '';
 const G=window.X_sizeGroups(S.map(z=>({ar:z.ar,z,n:z.tr.length})),u.ar),open=G.find(g=>g.on&&g.L.length>1);
 const chip=(z,on,label)=>`<button class="chip sm" data-fdeal="${esc(id)}" data-fsize="${z.ar}" aria-pressed="${on}">${label}</button>`;
 return '<div class="sizeRow"><div>'+(G.length<2&&open?'':`<div class="x-fd-chips" role="group" aria-label="전용면적">${G.map(g=>chip(g.pick.z,g.on,(g.L.length>1?g.k+'㎡대':E.arT(g.pick.ar))+'('+py(g.pick.ar)+'평)')).join('')}</div>`)+
  (open?`<div class="x-fd-chips exact" role="group" aria-label="${open.k}㎡대에서 정확한 면적">${open.L.map(x=>chip(x.z,x.z===u,x.ar+'㎡')).join('')}</div>`:'')+'</div>'+(window.X_pyQ?.(u.ar)||'')+'</div>'
}
const MOLIT='https://rt.molit.go.kr/';
const DUPMSG='같은 날 여러 건 거래 · 확인 필요';
window.X_DUPMSG=DUPMSG;
const py=ar=>Math.round(ar/3.3058);
const fl=f=>f==null||f===''||f===0?'층 확인 안 됨':(f<0?'지하 '+(-f):f)+'층';
const cmp=(p,q)=>ym(p[0])-ym(q[0])||(String(p[0])<String(q[0])?-1:String(p[0])>String(q[0])?1:0);
const srt=tr=>(tr||[]).filter(t=>t&&t[2]).slice().sort(cmp);
// 줄표는 지번(37-1)에서만 남긴다.
const norm=s=>String(s||'').toLowerCase().replace(/[\s·'’()]/g,'').replace(/([^\d])-+/g,'$1').replace(/-+([^\d])/g,'$1');
// 같은 이름을 여러 꼴로 적는 단지. 첫 칸이 널리 쓰는 이름이고, 적은 말을 나머지 꼴로도 바꿔 찾는다.
const SAMENAME=[['이편한세상','e편한세상'],['에스케이뷰','sk뷰','skview'],['아이파크','ipark'],['힐스테이트','힐스테이드','hillstate'],['래미안','레미안','raemian'],['푸르지오','프루지오','푸르지요','prugio'],['더샵','더샾','thesharp'],['자이','xi'],['롯데캐슬','롯데케슬'],['에스클래스','s클래스','sclass'],['센트레빌','센트래빌'],['스위첸','스윗첸'],['휴먼시아','휴먼시야'],['위브','weve'],['엘에이치','lh'],['에스에이치','sh'],['에스케이','sk'],['지에스','gs'],['엘지','lg'],['케이씨씨','kcc']];
const roT=t=>{const c=String(t).at(-1),n=c.charCodeAt(0)-44032;return n>=0&&n<11172?(n%28===0||n%28===8?'로':'으로'):/[lmnr]/i.test(c)?'으로':'로'};
const hasName=(text,w)=>{
  if(!/^[a-z]{2,3}$/.test(w))return text.includes(w);
  for(let i=text.indexOf(w);i>=0;i=text.indexOf(w,i+1))if(!/[a-z]/.test(text[i-1]||'')&&!/[a-z]/.test(text[i+w.length]||''))return true;
  return false
};
// 널리 부르는 줄임말. 그 말만 적었을 때 원래 이름으로 찾는다.
const NICK={둔촌주공:['올림픽파크포레온'],개포주공1단지:['디에이치퍼스티어아이파크'],가락시영:['헬리오시티'],마래푸:['마포래미안푸르지오'],마프자:['마포프레스티지자이'],래대팰:['래미안대치팰리스'],아리팍:['아크로리버파크'],래퍼:['래미안퍼스티지'],래퍼티:['래미안퍼스티지'],올파포:['올림픽파크포레온'],디퍼아:['디에이치퍼스티어아이파크'],래블:['래미안블레스티지'],개자프:['개포자이프레지던스'],경자:['경희궁자이'],도렉:['도곡렉슬'],반자:['반포자이'],판푸그:['판교푸르지오그랑블'],엘리트:['잠실엘스','리센츠','트리지움'],롯캐:['롯데캐슬']};
// 이름이 똑같은 곳, 동네 이름만 앞에 붙은 곳, 그 말로 시작하는 곳, 이름에 든 곳, 주소만 맞는 곳 순서.
function nameRank(h,W){
  const names=[h.a.n,...(window.hcComplex(h.a)?.alias||[])].map(n=>norm(n).replace(/아파트$/,'')),place=String(h.a.rg||'').split(' ').map(x=>norm(x).replace(/\d*[동구시군읍면리가]$/,'')).filter(x=>x.length>1);
  let best=9;
  for(const n of names){
    const own=W.map(L=>L.find(w=>n.includes(w))).filter(Boolean),q=own.join('').replace(/아파트$/,'');if(!q)continue;
    const bare=place.reduce((t,x)=>t.startsWith(x)&&t.length>x.length?t.slice(x.length):t,n);
    const whole=x=>x===q||x.replace(/\d+(차|단지)?$/,'')===q;best=Math.min(best,whole(n)?0:whole(bare)?1:n.startsWith(q)?2:bare.startsWith(q)?3:4)
  }
  return best
}
function spellings(w){
  const nick=Object.hasOwn(NICK,norm(w))&&NICK[norm(w)];if(nick)return nick.slice();
  // "은마아파트"라고 적어도 이름이 "은마"인 단지를 찾는다.
  let L=[norm(w)];if(/^.{2,}아파트$/.test(L[0]))L.push(L[0].slice(0,-3));
  for(const G of SAMENAME){const more=[];for(const x of L){const k=G.filter(g=>hasName(x,g)).sort((a,b)=>b.length-a.length)[0];if(k)for(const g of G)if(g!==k)more.push(x.replace(k,g))}L=[...new Set([...L,...more])].slice(0,12)}
  return L.filter(Boolean)
}
// ㄹㅁㅇ처럼 첫소리만 적어도 찾는다.
const HEAD='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',heads=new Map();
const headOf=t=>{let h=heads.get(t);if(h==null){h=[...t].map(c=>{const n=c.charCodeAt(0)-44032;return n>=0&&n<11172?HEAD[Math.floor(n/588)]:c}).join('');heads.set(t,h)}return h};
const named=(text,W)=>W.every(L=>/^[ㄱ-ㅎ\d]*[ㄱ-ㅎ]{2}[ㄱ-ㅎ\d]*$/.test(L[0])?headOf(text).includes(L[0]):L.some(w=>hasName(text,w)));
// "잠실주공5단지", "해운대엘시티"처럼 동네와 이름을 붙여 적은 말. 그 집의 동네 이름과 "아파트", "단지"를 떼고 견준다.
const TOWN={광교:['수원','용인'],판교:['성남 분당구'],동탄:['화성'],위례:['송파구','성남 수정구','하남'],일산:['고양'],평촌:['안양'],산본:['군포'],송도:['인천'],청라:['인천'],영종:['인천'],검단:['인천'],다산:['남양주'],별내:['남양주'],운정:['파주'],미사:['하남'],잠실:['송파구'],마곡:['강서구'],여의도:['영등포구'],목동:['양천구'],센텀:['해운대구'],둔산:['대전 서구']};
const plainName=n=>norm(n).replace(/아파트|단지|신도시/g,'').replace(/제(?=\d)/g,''),BRANDS=SAMENAME.flat();
function looseNamed(h,Q){
  const rg=String(h.a.rg||''),place=[...new Set([h.sd,...rg.split(' ')].flatMap(x=>{const v=norm(x),b=v.replace(/\d*(특별시|광역시|[동구시군읍면리가])$/,'');return [v,b]}).concat(Object.keys(TOWN).filter(t=>TOWN[t].some(x=>rg.includes(x)))))].filter(x=>x.length>1).sort((p,q)=>q.length-p.length);
  let N=null;
  return Q.some(q=>{
    let cut=false;for(let k=0;k<4;k++){const x=place.find(x=>q.startsWith(x)&&q.length>x.length+1);if(!x)break;q=q.slice(x.length);cut=true}
    if(q.length<2)return false;
    N=N||[h.a.n,...(window.hcComplex(h.a)?.alias||[])].map(plainName);
    return N.some(n=>{
      for(let i=n.indexOf(q);i>=0;i=n.indexOf(q,i+1))if(!(/\d$/.test(q)&&/\d/.test(n[i+q.length]||''))&&!(/^\d/.test(q)&&/\d/.test(n[i-1]||'')))return true;
      return cut&&n.length>2&&q.startsWith(n)&&BRANDS.includes(q.slice(n.length))
    })
  })
}
// 한 글자쯤 틀리게 적은 이름("리센쯔")과 가장 비슷한 단지 이름을 세 개까지 찾는다.
const MID='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',jamo=t=>[...t].flatMap(c=>{const n=c.charCodeAt(0)-44032;return n>=0&&n<11172?[HEAD[Math.floor(n/588)],MID[Math.floor(n%588/28)],...(n%28?[String.fromCharCode(0x11A7+n%28)]:[])]:[c]}).join('');
function offBy(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const next=[i];let low=i;for(let j=1;j<=b.length;j++){const v=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));next.push(v);if(v<low)low=v}if(low>max)return max+1;row=next}
  return row[b.length]
}
const jamoOf=new Map();let nearName={key:'',L:[]};
function similar(H,q,ty){
  const key=[q,ty,fsd,H.length].join();if(nearName.key===key)return nearName.L;
  const out=new Map(),max=Math.max(1,Math.floor(q.length/3)),J=jamo(q);
  if(q.length>2&&/[가-힣]/.test(q))for(const h of H){
    if(h.ty!==ty||fsd&&h.sd!==fsd)continue;
    let N=jamoOf.get(h.a);if(!N){N=[h.a.n,...(window.hcComplex(h.a)?.alias||[])].map(n=>[n,jamo(plainName(n))]);jamoOf.set(h.a,N)}
    for(const [n,j] of N){const d=offBy(J,j,max);if(d>max)continue;const was=out.get(n);if(!was||d<was.d||d===was.d&&(h.a.hh||0)>was.hh)out.set(n,{n,d,hh:h.a.hh||0,rg:h.a.rg||''})}
  }
  nearName={key,L:[...out.values()].sort((p,q)=>p.d-q.d||q.hh-p.hh).slice(0,3)};return nearName.L
}
// 틀리게 적은 지역 이름("해운데", "헤운대구")과 가장 비슷한 시군구나 동을 세 개까지 찾는다.
let townRows={n:-1,L:[]};
function nearTown(H,w){
  if(!/^[가-힣]{2,}$/.test(w))return [];
  if(townRows.n!==H.length){
    const m=new Map();
    for(const h of H){const sd=h.sd,T=String(h.a.rg||'').split(' ').filter(Boolean);T.forEach((t,i)=>{if(!/[가-힣]{2}/.test(t))return;const name=[...new Set([sd,...T.slice(0,i+1)])].filter(Boolean).join(' '),v=m.get(name);if(v)v.c++;else m.set(name,{name,c:1,i,J:[...new Set([t,t.replace(/(?<=..)[동구시군읍면리]$/,''),t.replace(/\d+가?$/,'')])].map(jamo)})})}
    townRows={n:H.length,L:[...m.values()]}
  }
  const J=jamo(w),max=w.length>4?2:1;
  return townRows.L.map(t=>({...t,d:Math.min(...t.J.map(j=>offBy(J,j,max)))})).filter(t=>t.d<=max).sort((p,q)=>p.d-q.d||p.i-q.i||q.c-p.c).slice(0,3)
}
const upd=()=>E.NAT&&E.NAT.upd?E.NAT.upd+(E.NAT.archive?' · 일부 지역 기간 제한':' 기준'):'자료 확인 중';

// 가장 최근 계약일의 거래 묶음: 같은 날 값이 여러 개면 범위로
function dayRange(rows){
  const last=rows[rows.length-1];if(!last)return null;
  const same=rows.filter(t=>t[0]===last[0]),ps=same.map(t=>t[2]),low=Math.min(...ps),high=Math.max(...ps);
  return {date:last[0],same,low,high,multi:low!==high,label:low===high?kr(low):kr(low)+' ~ '+kr(high),top:same.find(t=>t[2]===high)};
}
const flList=A=>{const U=[...new Set(A.map(f=>f==null||f===0?'확인 안 됨':f<0?'지하 '+(-f):String(f)))];return U.slice(0,6).join('·')+'층'+(U.length>6?' 등':'')};
// 올해 계약은 해를 빼고 적는다. 지난해 것은 해를 남겨 오래된 값인지 알 수 있게 한다.
const dayShort=t=>t.startsWith(new Date().getFullYear()+'.')?t.slice(5).replace(/^0?(\d+)\.0?(\d+)/,'$1.$2'):t;
const dayLine=r=>r.same.length>1?`${day4(r.date)} · 같은 날 ${r.same.length}건`:`${day4(r.date)} · ${fl(r.top[1])}`;
// 단지의 면적 목록(대표 면적 + 다른 면적). 거래가 있는 면적만
function sizes(a){
  const m=a._m||a,out=[{ar:m.ar,tr:srt(m.tr)}];
  for(const z of a.sz||[])if(z[4]&&z[4].length&&z[0]!==out[0].ar)out.push({ar:z[0],tr:srt(z[4])});
  return out.filter(z=>Number.isFinite(z.ar)&&z.ar>0&&z.tr.length).sort((p,q)=>p.ar-q.ar);
}
const latestOf=S=>S.slice().sort((p,q)=>String(q.tr.at(-1)[0]).localeCompare(String(p.tr.at(-1)[0])))[0];

// ── 같은 날 같은 값 거래 ──
function dupOf(rows){
  const r=dayRange(rows);if(!r)return null;const m={};let p=0,n=0;
  for(const t of r.same)m[t[2]]=(m[t[2]]||0)+1;
  for(const k in m)if(m[k]>n){n=m[k];p=+k}
  if(r.same.length>=5&&n<r.same.length)return {n:r.same.length,p:r.high,date:r.date,floors:r.same.map(t=>t[1]),only:true,used:true,bulk:true};
  if(n<2)return null;
  // 자금 계산과 같은 기준을 쓴다. 낮은 가격만 반복되면 안내는 유지하고 추천은 막지 않는다.
  const used=m[r.high]>=2;
  if(used){p=r.high;n=m[p]}
  return {n,p,date:r.date,floors:r.same.filter(t=>t[2]===p).map(t=>t[1]),only:r.same.length===n,used};
}
// 건물 전체가 하루에 거래된 곳. 평형을 모두 합쳐 하루에 5건 이상이고 그것이 이 건물 거래의 80% 이상이면 시세로 보기 어렵다.
// 거래가 많아 일부만 담긴 평형은 1년 집계의 건수로 센다. 누가 사고팔았는지는 자료에 없고 적지도 않는다.
const WHOLE=new WeakMap();
function wholeOf(a){
  const h=BY?.get(a?.id)?.a||a?._m||a;if(!h||typeof h!=='object')return null;
  if(WHOLE.has(h))return WHOLE.get(h);
  const c=new Map();let tot=0,date='',n=0;
  for(const z of sizes(h)){tot+=Math.max(z.tr.length,window.X_yearStat?.(h,z.ar)?.n||0);for(const t of z.tr)c.set(t[0],(c.get(t[0])||0)+1)}
  for(const [d,k] of c)if(k>n||k===n&&String(d)>String(date)){n=k;date=d}
  const w=n>=5&&n>=.8*tot?{date,n,tot}:null;WHOLE.set(h,w);return w
}
const DC=new WeakMap();
window.X_dupTrade=a=>{
  const tr=a&&a.tr;if(!tr||!tr.length)return null;const c=DC.get(tr);if(c&&c.n===tr.length)return c.d;
  const S=srt(tr),w=wholeOf(a);
  // 이 평형의 가장 최근 값이 그날 거래일 때만 추천에서 뺀다. 뒤에 따로 팔린 거래가 있으면 알리기만 한다.
  const d=w?{n:w.n,p:0,date:w.date,floors:S.filter(t=>t[0]===w.date).map(t=>t[1]),only:true,used:S.at(-1)?.[0]===w.date,bulk:true,whole:true}:dupOf(S);
  DC.set(tr,{n:tr.length,d});return d
};
const dupKey=(a,d)=>d.whole?d.date+'/all':d.date+'/'+d.p+'/'+(a.ar||59);
const dupOk=(a,d)=>store.get('hc-fd-dupok',{})[a.id]===dupKey(a,d);
// 추천 제외 사유: 최근 실거래가로 쓰는 값이 같은 날 같은 값 2건 이상에서 나왔고, 직접 입력한 가격도 원문 확인 표시도 없을 때만
window.X_dupWhy=a=>{const d=X_dupTrade(a);return d&&d.used&&!window.hcManualPrice(a)&&!dupOk(a,d)?DUPMSG:''};
const exact=rows=>new Set(rows.map(t=>t.join('/'))).size<rows.length;

function dupNotice(a){
  const d=X_dupTrade(a);if(!d)return '';const ok=dupOk(a,d),ex=!!X_dupWhy(a),day=day4(d.date);
  if(ok)return `<div class="x-fd-dup ok"><span>${day} · ${d.whole?'하루에 '+d.n+'건 거래':d.bulk?'같은 날 '+d.n+'건 거래':'같은 날 같은 값 거래 '+d.n+'건'} · 원문 확인함</span><button type="button" class="link" data-fdok="${esc(a.id)}:0">확인 표시 삭제</button></div>`;
  const head=d.whole?`이 건물은 하루에 ${d.n}건이 거래됐어요`:d.bulk?`같은 날 거래가 ${d.n}건 몰려 있어요`:`같은 날 같은 값 거래가 ${d.n}건 있어 계약 수를 확정할 수 없어요`;
  const why=d.whole?'한꺼번에 사고판 거래일 수 있어 시세로 보기 어려워요':d.bulk?'한꺼번에 사들인 거래일 수 있어 보통 거래와 다를 수 있어요':'한 번에 묶어 팔았거나 지분을 나눠 판 거래일 수 있어요';
  return `<div class="x-fd-dup"><b>${head}</b>
  <span>${[day,d.whole||d.bulk?'':kr(d.p),d.whole?'':flList(d.floors),why,ex?'확인 전까지 추천에서 뺐어요':''].filter(Boolean).map(esc).join(' · ')}</span>
  <div><a href="${MOLIT}" target="_blank" rel="noopener noreferrer">국토교통부 원문 보기 ↗</a><button type="button" class="link" data-fdok="${esc(a.id)}:1">원문에서 확인했어요</button></div></div>`;
}
window.X_dupNotice=a=>{try{return dupNotice(a)}catch(e){console.error(e);return ''}};

// ── 면적별 실거래 · 출처 안내 ──
function recordNote(a,u,c){
  const r=dayRange(u.tr);if(!r)return '<p class="nt">거래 내역 확인 안 됨</p>';
  const d=dupOf(u.tr);
  return `<div class="x-fd-note"><b>전용 ${arT(u.ar)} · ${esc(String(r.date))} 계약</b><span>${r.label} · ${r.same.length}건</span>
  ${c&&r.multi?`<span>같은 날 값이 달라요 · 자금 계산은 ${kr(c.P)} 기준${window.hcManualPrice(a)?' (입력한 가격)':' · 다른 값으로 보려면 자금 탭의 살 가격에 넣으세요'}</span>`:''}
  ${!c&&d?`<span class="w">${d.bulk?`같은 날 거래가 ${d.n}건 몰려 있어요 · 보통 거래와 다를 수 있어요`:`같은 날 같은 값 거래가 ${d.n}건 있어 계약 수를 확정할 수 없어요`}</span>`:!d&&exact(u.tr)?'<span class="w">날짜·층·값이 같은 거래가 있어 계약 수를 확정할 수 없어요</span>':''}
</div>`;
}
const tgOf=(u,id)=>mk(u,'apt-'+id).tg||{};
let TGO=null;
// Keep unfinished fields only for the current detail session. No browser storage.
let priceDrafts=null;
$('sheet').addEventListener('close',()=>{if(!$('sheet').open)priceDrafts=null});
function goalSession(id){
 if(!E.me||!E.db||!window.hcOwnsDevice?.()||E.cur!=='apt:'+id){priceDrafts=null;return null}
 if(!priceDrafts||priceDrafts.id!==id||priceDrafts.me!==E.me||priceDrafts.db!==E.db)
  priceDrafts={id,me:E.me,db:E.db,values:new Map(),waiting:new Set()};
 return priceDrafts
}
function goalState(f,pending,dirty){
 const n=f.querySelector('.goalState');
 n.textContent=pending?'저장 확인 중':dirty?'저장 전':'';
 n.hidden=!n.textContent;
 f.v.readOnly=pending;
 for(const b of f.querySelectorAll('button'))b.disabled=pending
}
document.addEventListener('input',e=>{
 const f=e.target.closest('#sheet .x-fd-tgf');
 if(!f||f.v!==e.target)return;
 const session=goalSession(f.dataset.id);
 if(!session)return;
 const ar=f.dataset.ar;
 if(session.waiting.has(ar))return;
 const price=Number(f.dataset.before);
 if(f.v.value===(price>0?String(price/10000):''))session.values.delete(ar);
 else session.values.set(ar,{text:f.v.value,before:price});
 goalState(f,false,session.values.has(ar))
});
function goalRow(id,z,t){
 const s=goalSession(id),ar=String(z.ar),draft=s?.values.get(ar),busy=s?.waiting.has(ar);
 const before=draft?.before??(Number(t)||0);
 const label='전용 '+arT(ar);
 return `<form class="x-fd-tgf" data-id="${esc(id)}" data-ar="${ar}" data-before="${before}">
  <span>${label} <small class="goalState" role="status"${busy||draft?'':' hidden'}>${busy?'저장 확인 중':draft?'저장 전':''}</small></span>
  <input name="v" inputmode="decimal" placeholder="예: ${(dayRange(z.tr).low/10000).toFixed(1)}" value="${esc(draft?.text??(t>0?t/10000:''))}" aria-label="${label} 목표가 (억)"${busy?' readonly':''}>
  <span>억</span><button class="btn" aria-label="${label} 목표가 ${t>0?'수정':'저장'}"${busy?' disabled':''}>${t>0?'수정':'저장'}</button>
  ${t>0?`<button type="button" class="link" data-fdtgx="${esc(id)}:${ar}" aria-label="${label} 목표가 삭제"${busy?' disabled':''}>삭제</button>`:''}</form>`
}
async function submitGoal(f,price,button){
 const {id,ar}=f.dataset,s=goalSession(id);
 if(!s||s.waiting.has(ar)||!f.isConnected||!$('sheet').open)return;
 s.waiting.add(ar);
 goalState(f,true,s.values.has(ar));
 const ok=await saveMine('apt-'+id,{tg:{[ar]:price}},button,null,Number(f.dataset.before));
 s.waiting.delete(ar);
 if(s!==priceDrafts||!$('sheet').open||E.cur!=='apt:'+id||s!==goalSession(id))return;
 if(ok)s.values.delete(ar);
 const row=Array.from($('sh').querySelectorAll('.x-fd-tgf')).find(r=>r.dataset.ar===ar&&r.dataset.id===id);
 if(row){
  if(ok){row.dataset.before=String(price);row.v.value=price?String(price/10000):''}
  goalState(row,false,s.values.has(ar))
 }
 if(!ok)return;
 TGO=id;
 if(f.contains(document.activeElement))document.activeElement.blur();
 aSheet();
 // aSheet defers a full redraw while another field has focus.
 if(row?.isConnected){
  const a=APT.find(item=>item.id===id),box=row.closest('.x-fd-tg');
  if(a&&box){
   const tpl=document.createElement('template');
   tpl.innerHTML=sizeHTML(a,null);
   const replacement=Array.from(tpl.content.querySelectorAll('.x-fd-tgf')).find(r=>r.dataset.ar===ar);
   if(replacement){
    if(row.nextElementSibling?.matches('.markNotice'))row.nextElementSibling.remove();
    if(row.nextElementSibling?.matches('.x-fd-tgs'))row.nextElementSibling.remove();
    const caption=replacement.nextElementSibling;
    if(caption?.matches('.x-fd-tgs'))row.after(caption);
    row.replaceWith(replacement);
    box.querySelector('summary').replaceWith(tpl.content.querySelector('.x-fd-tg summary'));
    $('sh').querySelector('.x-fd-szt')?.replaceWith(tpl.content.querySelector('.x-fd-szt'))
   }
  }
 }
 toast('전용 '+ar+'㎡ 목표가를 '+(price?'저장했어요':'지웠어요'))
}

function sizeHTML(a,c){
  const S=sizes(a);if(!S.length)return '';const tg=tgOf(E.me,a.id),cu=(Number.isFinite(Number(a.ar))&&Number(a.ar)>0?S.find(z=>z.ar===Number(a.ar)):null)||S[0],on=S.filter(z=>tg[z.ar]>0).length;
  const st=(z,t)=>{const r=dayRange(z.tr);return r.low<=t?`<b class="hit">목표가 도달 · ${esc(String(r.date))} ${kr(r.low)}</b>`:`최근 ${esc(String(r.date))} ${kr(r.low)} · ${kr(t)} 이하일 때 표시`};
  return `${recordNote(a,cu,c)}
  <details class="more x-fd-tg"${TGO===a.id?' open':''} data-fdtgo="${a.id}"><summary>면적별 목표가${on?' · '+on+'개 저장':''}</summary>
  <p class="nt" style="margin:0 0 6px">최근 계약일의 최저 실거래가가 목표가 이하면 상대도 볼 수 있어요. 상세를 닫으면 저장 전 입력은 사라져요.</p>
  ${S.map(z=>{const t=tg[z.ar];return `${goalRow(a.id,z,t)}${t>0?`<p class="nt x-fd-tgs">${st(z,t)}</p>`:''}`}).join('')}</details>`;
}
// Only compare goals in the active space. A group change invalidates the old peer until reload.
function goalHits(){
 const me=E.me,who=window.hcGoalScope?.();
 if(!me||!E.db||!who||me!==who.uid||!window.hcOwnsDevice?.())return [];
 const peer=!who.changed&&window.hcGoalSource==='live'&&who.peer;
 const users=peer&&window.hcPairMember(me)&&window.hcPairMember(peer)?[me,peer]:[me];
 const hits=new Map();
 for(const u of users)for(const [key,item] of Object.entries(E.marks[u]||{})){
  if(!key.startsWith('apt-')||!item?.tg)continue;
  const a=APT.find(x=>x.id===key.slice(4));if(!a)continue;
  for(const z of sizes(a)){
   const t=item.tg[z.ar];
   if(!Number.isSafeInteger(t)||t<=0)continue;
   const r=dayRange(z.tr);
   if(!r||!Number.isSafeInteger(r.low)||r.low<=0||r.low>t)continue;
   // sizes() drops zero prices. An incomplete newer report must not revive a past hit.
   const master=a._m||a;
   const raw=master.ar===z.ar?master.tr:a.sz?.find(v=>v[0]===z.ar)?.[4];
   if(!Array.isArray(raw)||raw.some(row=>!Array.isArray(row)||!row[0]||
      (cmp(row,[r.date])>=0&&(!Number.isSafeInteger(row[2])||row[2]<=0))))continue;
   const m=/^(\d{2}|\d{4})\.(\d{2})\.(\d{2})$/.exec(String(r.date));
   if(!m)continue;
   const year=m[1].padStart(4,'20'),day=year+'-'+m[2]+'-'+m[3];
   const at=Date.parse(day+'T00:00:00Z');
   if(!Number.isFinite(at)||new Date(at).toISOString().slice(0,10)!==day||at>Date.now()+9*3600000)continue;
   const id=key+'/'+z.ar;
   if(!hits.has(id))hits.set(id,{a,ar:z.ar,day,low:r.low,prices:[]});
   hits.get(id).prices.push({mine:u===me,t});
  }
 }
 return [...hits.values()]
}
function goalAlertHTML(){
 const hits=goalHits();
 if(!hits.length)return '';
 const who=window.hcGoalScope(),source=window.hcGoalSource;
 const note=who.changed?'연결이 달라져 내 목표만 표시해요. 새로고침해 주세요.':
  source==='cached'?'서버 확인 전이라 이 기기의 내 목표만 표시해요.':
  source==='failed'?'연결 오류로 마지막에 확인한 내 목표만 표시해요.':'';
 return `<section class="x-fd-al" aria-label="목표가 이하 거래">
  <div class="goalTop">목표가 이하 거래</div>
  ${note?`<p role="status">${note}</p>`:''}
  ${hits.slice(0,5).map(x=>`<button type="button" data-apt="${esc(x.a.id)}" data-exact-ar="${x.ar}">
    <b>${esc(x.a.n)} · 전용 ${arT(x.ar)}</b>
    <small>${x.day.replaceAll('-','.')} 계약 · 최저 ${kr(x.low)}</small>
    <span class="goalValues">${x.prices.map(p=>`<span class="${p.mine?'myGoal':'peerGoal'}">${p.mine?'내':'상대'} 목표 ${kr(p.t)}</span>`).join('')}</span>
  </button>`).join('')}
  <p>국토교통부 실거래 · 수집일 확인 안 됨<br>최근 거래가 빠졌을 수 있어요.</p>
 </section>`
}
// A search or budget input may defer the normal full-page render.
addEventListener('hc-goals-update',()=>{
 const host=$('p-apt')?.querySelector('[data-goal-alerts]');
 if(!host)return;
 try{host.innerHTML=goalAlertHTML()}catch{host.replaceChildren()}
});
function midHTML(L){
  let h='';
  try{h=`<div data-goal-alerts>${goalAlertHTML()}</div>`}catch(e){console.error(e)}
  if(E.PRO){const X=L.filter(({a,c})=>!c.bad.length&&recWhy(a)===DUPMSG);
    if(X.length)h+=`<details class="x-fd-dx"><summary><span><b>${DUPMSG} ${X.length}곳</b><small>추천에서 잠시 뺐어요</small></span></summary>${X.slice(0,20).map(({a})=>{const d=X_dupTrade(a);return `<button data-apt="${a.id}"><b>${esc(a.n)}</b><small>${day4(d.date)}${d.whole||d.bulk?'':' · '+kr(d.p)} · ${d.n}건</small></button>`}).join('')}<p class="nt">최근 실거래가가 같은 날 여러 건 함께 신고된 거래예요. 단지를 열어 국토교통부 원문을 확인했다고 표시하거나, 살 가격을 직접 입력하면 다시 추천에 들어와요.</p></details>`}
  return h;
}

// ── 전국 실거래 검색 ──
const FKIND=['아파트','빌라','오피스텔'],isKindWord=w=>FKIND.includes(w),kindKey=t=>({빌라:'villa',오피스텔:'offi'}[t]||'apt');
// 빌라와 오피스텔 자료는 고른 때만 받는다.
const needKind=()=>{if(ftype==='빌라'&&!E.villaOn()||ftype==='오피스텔'&&!E.offiOn()){(ftype==='빌라'?E.needVilla:E.needOffi)();setTimeout(loadAll,0)}};
let term='',limit=6,ftype='아파트',fsd='',RSO=false,BUSY=false,ftPicked=false;
// 전세나 월세 목록에서 고른 집 종류. 매매를 볼 때는 빈 값이다.
const rentFt=()=>(window.X_homeKind?.()||'buy')==='buy'?'':window.X_rentType?.()||'';
// 검색은 고른 집 종류로 열고, 적은 말에 종류가 있으면 그쪽을 따른다.
function searchWords(){
  ask=askOf(term);
  const all=ask.rest.split(/\s+/).filter(Boolean),said=all.filter(isKindWord).at(-1);
  const want=said||(ftPicked?ftype:rentFt()||{villa:'빌라',offi:'오피스텔'}[store.get('hc-af',{})?.kind]||'아파트');
  if(want!==ftype){ftype=want;limit=6}
  needKind();
  document.querySelectorAll('.x-fd-knd [data-fdty]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.fdty===ftype));
  return stnWords(all.filter(w=>!isKindWord(w)))
}
// 검색 칸에 적은 말에서 값, 평형, 연차, 세대수를 읽는다. 기준은 단추에 함께 적고, 단추를 누르면 그 말만 지운다.
let ask={L:[],rest:''},askMemo=null;
const EOK='(\\d+(?:\\.\\d+)?)\\s*억(?:\\s*(\\d[\\d,]*(?:\\.\\d+)?)\\s*(천만|천|만)?)?원?|(\\d[\\d,]*)\\s*(천만|만)\\s*원?',UPTO='이하|미만|이내|까지|아래|밑|안쪽|안',FROM='이상|초과|부터|넘는|넘게';
const eokOf=(a,b,c,d,e)=>{const n=x=>Number(String(x).replace(/,/g,''));if(a!=null)return Math.round(n(a)*10000)+(b==null?0:c==='천'||c==='천만'?n(b)*1000:n(b)<10&&!c?n(b)*1000:n(b));return e==='천만'?n(d)*1000:n(d)};
// 흔히 말하는 평은 분양 면적이다. 전용은 그 75%로 어림한다.
const pyM=p=>p*3.3058*.75;
function askOf(text){
  if(askMemo?.text===text)return askMemo;
  const L=[];let rest=' '+text.trim().toLowerCase()+' ';
  const take=(re,make)=>{rest=rest.replace(new RegExp('(?<=\\s)(?:'+re+')(?=\\s)'),(...m)=>{const x=make(m);if(!x)return m[0];L.push({...x,src:m[0].trim()});return ' '})};
  const won=v=>kr(v),m2=v=>Math.round(v);
  // 신고 자료에 없어 거를 수 없는 말. 빼고 찾되 뺐다고 알린다.
  const none=[];rest=rest.replace(/(?<=\s)(방\s*\d\s*개|방\s*\d|화장실\s*\d\s*개|욕실\s*\d\s*개|원룸|투룸|쓰리룸|남향|동향|서향|북향|남동향|남서향|주차|학군|초품아|재건축|재개발|리모델링|올수리|급매|로얄층|고층|저층|한강뷰|오션뷰|뷰|복층|테라스|신혼|신혼집|신혼부부)(?=\s)/g,m=>{none.push(m);return ' '});
  let rent='',mon=0;
  take('(\\d[\\d,]*)\\s*\\/\\s*(\\d{1,4})',m=>{rent='wol';mon=+m[2];const v=+m[1].replace(/,/g,'');return v>0&&{k:'price',hi:v<100?v*100:v,t:'보증금 '+won(v<100?v*100:v)+' · 월세 '+mon+'만'}});
  take('월세\\s*(\\d{2,4})\\s*만?\\s*원?\\s*(?:'+UPTO+')?',m=>{rent='wol';mon=+m[1];return {k:'rent',t:'월세 '+mon+'만 이하'}});
  take('전세|월세|반전세|전월세',m=>{const had=rent;rent=rent||(m[0]==='월세'||m[0]==='반전세'?'wol':'jeon');return {k:'rent',t:had?'':rent==='wol'?'월세':'전세'}});
  take('(\\d+(?:\\.\\d+)?)\\s*억?\\s*(?:~|-|에서)\\s*(\\d+(?:\\.\\d+)?)\\s*억(?:\\s*(?:사이|까지))?',m=>{const a=m[1]*10000,b=m[2]*10000;return a<=b&&{k:'price',lo:a,hi:b,t:won(a)+' ~ '+won(b)}});
  take('(\\d+)\\s*억\\s*대',m=>({k:'price',lo:m[1]*10000,hi:m[1]*10000+9999,t:m[1]+'억대'}));
  if(!L.some(c=>c.k==='price'))take('(?:'+EOK+')\\s*('+UPTO+'|'+FROM+')?',m=>{const v=eokOf(...m.slice(1,6)),w=m[6]||'';if(!(v>=1000))return null;return new RegExp('^('+FROM+')$').test(w)?{k:'price',lo:w==='초과'?v+1:v,t:won(v)+(w==='초과'?' 초과':' 이상')}:{k:'price',hi:w==='미만'?v-1:v,t:won(v)+(w==='미만'?' 미만':' 이하')}});
  take('(\\d)0\\s*평\\s*(?:대|형)?(?!\\s*(?:'+UPTO+'|'+FROM+'))',m=>{const p=+m[1]*10;return {k:'ar',lo:pyM(p),hi:pyM(p+10)-.01,t:p+'평대',how:'전용 '+m2(pyM(p))+'~'+m2(pyM(p+10))+'㎡'}});
  take('(\\d{2,3})\\s*평\\s*('+UPTO+'|'+FROM+')?',m=>{const v=pyM(+m[1]),w=m[2]||'';return !w?{k:'ar',lo:pyM(+m[1]-1.5),hi:pyM(+m[1]+1.5),t:m[1]+'평',how:'전용 '+m2(pyM(+m[1]-1.5))+'~'+m2(pyM(+m[1]+1.5))+'㎡'}:new RegExp('^('+FROM+')$').test(w)?{k:'ar',lo:v,t:m[1]+'평 이상',how:'전용 '+m2(v)+'㎡부터'}:{k:'ar',hi:v,t:m[1]+'평 이하',how:'전용 '+m2(v)+'㎡까지'}});
  take('국평|국민평형',()=>({k:'ar',lo:84,hi:85,t:'국민평형',how:'전용 84㎡'}));
  // "송도 84", "엘스 59"처럼 이름 뒤에 숫자만 적으면 흔한 전용면적으로 읽는다.
  take('(?<=\\s\\S{2,}\\s)(39|49|51|59|74|84|101|114|135)',m=>({k:'ar',lo:+m[1],hi:+m[1]+.9999,t:'전용 '+m[1]+'㎡'}));
  const M2='(?:㎡|m2|m²|제곱미터|제곱|타입)',top=v=>v%5?v+.9999:v; // 59㎡ 이하에는 59.96㎡가 들고, 85㎡ 이하는 85㎡까지다.
  take('(?:전용\\s*)?(\\d{2,3})\\s*'+M2+'?\\s*(?:~|-|에서)\\s*(\\d{2,3})\\s*'+M2+'(?:\\s*(?:사이|까지))?',m=>+m[1]<=+m[2]&&{k:'ar',lo:+m[1],hi:top(+m[2]),t:'전용 '+m[1]+'~'+m[2]+'㎡'});
  take('(?:전용\\s*(\\d{2,3})\\s*'+M2+'?|(\\d{2,3})\\s*'+M2+')\\s*('+UPTO+'|'+FROM+')?',m=>{const v=+(m[1]||m[2]),w=m[3]||'';return !w?{k:'ar',lo:v%5?v:v-1,hi:v+.9999,t:'전용 '+v+'㎡'}:new RegExp('^('+FROM+')$').test(w)?{k:'ar',lo:w==='초과'?v+.0001:v,t:'전용 '+v+'㎡ '+(w==='초과'?'초과':'이상')}:{k:'ar',hi:w==='미만'?v-.0001:top(v),t:'전용 '+v+'㎡ '+(w==='미만'?'미만':'이하')}});
  take('준신축',()=>({k:'yr',yr:10,t:'준신축',how:'지은 지 10년 안'}));
  take('신축',()=>({k:'yr',yr:5,t:'신축',how:'지은 지 5년 안'}));
  take('구축',()=>({k:'yr',old:20,t:'구축',how:'지은 지 20년 넘음'}));
  take('(\\d{1,2})\\s*년\\s*(?:이내|이하|미만|안)(?:에)?(?:\\s*지은)?',m=>({k:'yr',yr:+m[1],t:'지은 지 '+m[1]+'년 안'}));
  take('대단지',()=>({k:'hh',hh:1000,t:'대단지',how:'1,000세대 이상'}));
  take('(\\d[\\d,]{1,5})\\s*세대(?:\\s*(?:이상|넘는|부터))?',m=>{const v=+m[1].replace(/,/g,'');return {k:'hh',hh:v,t:v.toLocaleString()+'세대 이상'}});
  if(!/\S역\s/.test(rest))take('역세권',()=>({k:'stn',m:10,t:'역세권',how:'역까지 걸어서 10분 안'}));
  if(L.length)rest=rest.replace(/\s(집|매물|추천|추천해줘|찾아줘|찾기|보여줘|있는|짜리|에서|에|정도)(?=\s)/g,' ');
  return askMemo={text,L,rest:rest.trim(),none,rent,mon}
}
const sizesSeen=new WeakMap(),sizesOf=a=>{let S=sizesSeen.get(a);if(!S){S=sizes(a);sizesSeen.set(a,S)}return S};
// 조건에 맞는 면적을 고른다. 값은 화면에 적는 가장 최근 계약일의 값으로 가른다. 지은 해나 세대수를 모르면 빼지 않고 뒤로 보내며 알린다.
function askHome(h,conds=ask.L){
  const a=h.a,unk=[],year=new Date(Date.now()+32400000).getUTCFullYear();
  for(const c of conds){
    if(c.k==='yr'){if(!(a.yr>1900))unk.push('지은 해');else if(c.yr!=null?year-a.yr>c.yr:year-a.yr<=c.old)return null}
    if(c.k==='hh'){if(!(a.hh>0))unk.push('세대수');else if(a.hh<c.hh)return null}
    if(c.k==='stn'){const v=E.stnFit(a,c.m);if(v===false)return null;if(v==null)unk.push('역까지 시간')}
  }
  const P=conds.filter(c=>c.k==='price'),R=conds.filter(c=>c.k==='ar');let u=h.u;
  if(P.length||R.length){
    const ok=z=>R.every(c=>(c.lo==null||z.ar>=c.lo)&&(c.hi==null||z.ar<=c.hi))&&P.every(c=>{const r=dayRange(z.tr);return r&&(c.lo==null||r.low>=c.lo)&&(c.hi==null||r.high<=c.hi)});
    if(!ok(u)){const S=sizesOf(a).filter(ok);if(!S.length)return null;u=latestOf(S)}
  }
  return u===h.u&&!unk.length?h:{...h,u,unk:unk.join(', ')}
}
const askChips=()=>ask.L.length?'<div class="chips fdBar" role="group" aria-label="알아들은 조건">'+ask.L.filter(c=>c.t).map(c=>'<button type="button" class="chip sm" aria-pressed="true" data-fddrop="'+esc(c.src)+'" aria-label="'+esc(c.t)+' 제외">'+esc(c.t)+(c.how?' · '+esc(c.how):'')+' ✕</button>').join('')+'</div>'+(ask.L.some(c=>/평/.test(c.t)&&c.how&&c.k==='ar'&&c.t!=='국민평형')?'<p class="nt">평은 흔히 말하는 분양 평수예요. 전용은 그 75%로 추정했어요.</p>':''):'';
// "사당 역", "판교역 근처", "강남역 500m"처럼 적어도 역으로 알아듣는다. 걷는 시간은 5, 10, 15, 20분 가운데 가까운 칸으로 맞춘다.
const NEARW=/^(역세권|근처|주변|부근|인근|앞|가까운|이내|안|도보|집)$/,FARW=/^(?:도보)?(\d+(?:\.\d+)?)(km|m|킬로|키로|미터|분)(?:이내|안|거리)?$/;
let stnR=15,stnFar=false;
function stnWords(all){
  stnR=15;stnFar=false;
  const L=[];
  for(const w of all.map(w=>w.replace(/^(.+역)(근처|주변|부근|인근|앞)$/,'$1'))){if(w==='역'&&L.length&&window.X_stnAt(L.at(-1)+'역').length)L[L.length-1]+='역';else L.push(w)}
  if(!L.some(w=>window.X_stnAt(w).length))return L;
  if(L.includes('역세권'))stnR=10;
  return L.filter(w=>{const d=w.match(FARW);if(d){const m=d[2]==='분'?+d[1]:+d[1]*(/^(km|킬로|키로)$/.test(d[2])?1000:1)/50;stnR=m<=5?5:m<=10?10:m<=15?15:20;stnFar=m>20;return false}return !NEARW.test(w)})
}
const stnNear=(p,q)=>Math.abs(p[2]-q[2])<=.3&&Math.abs(p[3]-q[3])<=.3;
// 역 자료에 없는 노선(서해선, 김포골드라인, 신림선, 대경선, 광역급행철도)이 함께 서는 역은 노선을 빠뜨릴 수 있어 적지 않는다.
const LINEGAP=/^(샛강|대방|보라매|신림|소사|초지|부천종합운동장|김포공항|대곡|능곡|곡산|백마|풍산|일산|수서|구성|성남|연신내|서울|서울역|삼성|동탄|동대구|대구|대구역|서대구)$/;
const stnLines=S=>S.length===1&&S[0][1].length&&!LINEGAP.test(S[0][0])?S[0][1].map(x=>x.replace('수도권 ','')).join(', '):'';
// 같은 이름의 역이 여러 도시에 있으면 함께 적은 지역의 역을 고른다.
function pickStops(all,stop,words){
  const L=all.filter(x=>{const sd=norm(sdOfLL([x[2],x[3]]));return fsd?sd===norm(fsd):words.some(w=>w!==stop&&norm(w).length>1&&(sd.startsWith(norm(w))||norm(w).startsWith(sd)))});
  return L.length?L:all
}
// 검색 결과 위의 한 줄: 역 거리, 예산, 지도.
let fitOnly=store.get('hc-fd-fit',false)===true;
function finderBar(words,stop,stops){
  const chip=(k,v,t,on)=>'<button type="button" class="chip sm" '+k+'="'+esc(v)+'" aria-pressed="'+on+'">'+esc(t)+'</button>';
  const split=stops.some(x=>!stnNear(x,stops[0])),line=stop&&!split?stnLines(stops):'';
  const far=stop&&!split?[5,10,15,20].map(m=>chip('data-fdr',m,'걸어서 '+m+'분',stnR===m)).join(''):'';
  const city=split?[...new Map(stops.map(x=>[sdOfLL([x[2],x[3]]),x])).keys()].map(sd=>chip('data-fdterm',sd+' '+term.trim(),sd+' '+stop,false)).join(''):'';
  const fit=(words.length||ask.L.length)&&ftype!=='오피스텔'&&E.budOn()?chip('data-fdfit','1',(fitOnly?'✓ ':'')+'예산 내',fitOnly):'';
  return (split?'<p class="nt">'+esc(stop)+'이 여러 도시에 있어요. 어디를 볼까요?</p>':line?'<p class="nt">'+esc(stop)+' · '+esc(line)+'</p>':'')+(stop&&stnFar?'<p class="nt">걸어서 20분까지 볼 수 있어요.</p>':'')+(far||city||fit?'<div class="chips fdBar">'+city+far+fit+'</div>':'')+
    (stop&&!split?'<button type="button" class="link" data-fdmap="'+esc(stop)+'">'+esc(stop)+' 주변을 지도에서 보기</button>':'')
}
// 예산에 드는 면적이 하나라도 있으면 그 면적을 보인다. 한 번 셈한 답은 예산이 바뀔 때까지 다시 쓴다.
let fitSeen=new WeakMap(),fitKey='';
window.X_fitSize=(a,ar)=>{
  const k=E.fitKey();if(k!==fitKey){fitKey=k;fitSeen=new WeakMap()}
  let L=fitSeen.get(a);if(!L){L=sizes(a).filter(z=>E.fits({...a,ar:z.ar,tr:z.tr}));fitSeen.set(a,L)}
  return L.find(z=>z.ar===ar)||(L.length?latestOf(L):null)
};
window.X_fitOnly=v=>{fitOnly=v;store.set('hc-fd-fit',v)};
function fitHome(h){
  let v=window.X_fitSize(h.a,h.u.ar);
  return v&&(v.ar===h.u.ar?h:{...h,u:v})
}
const FAIL=E.natFailures,IDX=new Map();let OWNK='',OWN=[],BY=null,ordered=null,priorNat=null,priorFiles=[];
const files=()=>E.NAT?Object.entries(E.NAT.d).map(([sd,v])=>({sd,f:v.f,n:v.n})):[];

const sdOfLL=ll=>{let b='',bd=1e9;for(const[sd,v]of Object.entries(E.NAT?.d||{}))for(const g of Object.values(v.sg)){const d=Math.hypot((g[2]-ll[0])*111,(g[3]-ll[1])*88);if(d<bd){bd=d;b=sd}}return b};
const officialDistrict={"50130":"제주특별자치도 서귀포시","50110":"제주특별자치도 제주시","48890":"경상남도 합천군","48880":"경상남도 거창군","48870":"경상남도 함양군","48860":"경상남도 산청군","48850":"경상남도 하동군","48840":"경상남도 남해군","48820":"경상남도 고성군","48740":"경상남도 창녕군","48730":"경상남도 함안군","48720":"경상남도 의령군","48129":"경상남도 창원시 진해구","48127":"경상남도 창원시 마산회원구","48125":"경상남도 창원시 마산합포구","48123":"경상남도 창원시 성산구","48121":"경상남도 창원시 의창구","48330":"경상남도 양산시","48310":"경상남도 거제시","48270":"경상남도 밀양시","48250":"경상남도 김해시","48240":"경상남도 사천시","48220":"경상남도 통영시","48170":"경상남도 진주시","47940":"경상북도 울릉군","47930":"경상북도 울진군","47920":"경상북도 봉화군","47900":"경상북도 예천군","47850":"경상북도 칠곡군","47840":"경상북도 성주군","47830":"경상북도 고령군","47820":"경상북도 청도군","47770":"경상북도 영덕군","47760":"경상북도 영양군","47750":"경상북도 청송군","47730":"경상북도 의성군","27720":"대구광역시 군위군","47290":"경상북도 경산시","47280":"경상북도 문경시","47250":"경상북도 상주시","47230":"경상북도 영천시","47210":"경상북도 영주시","47190":"경상북도 구미시","47170":"경상북도 안동시","47150":"경상북도 김천시","47130":"경상북도 경주시","47113":"경상북도 포항시 북구","47111":"경상북도 포항시 남구","12870":"전남광주통합특별시 신안군","12860":"전남광주통합특별시 진도군","12850":"전남광주통합특별시 완도군","12840":"전남광주통합특별시 장성군","12830":"전남광주통합특별시 영광군","12820":"전남광주통합특별시 함평군","12810":"전남광주통합특별시 무안군","12800":"전남광주통합특별시 영암군","12790":"전남광주통합특별시 해남군","12780":"전남광주통합특별시 강진군","12770":"전남광주통합특별시 장흥군","12760":"전남광주통합특별시 화순군","12750":"전남광주통합특별시 보성군","12740":"전남광주통합특별시 고흥군","12730":"전남광주통합특별시 구례군","12720":"전남광주통합특별시 곡성군","12710":"전남광주통합특별시 담양군","12190":"전남광주통합특별시 광양시","12170":"전남광주통합특별시 나주시","12150":"전남광주통합특별시 순천시","12130":"전남광주통합특별시 여수시","12110":"전남광주통합특별시 목포시","52800":"전북특별자치도 부안군","52790":"전북특별자치도 고창군","52770":"전북특별자치도 순창군","52750":"전북특별자치도 임실군","52740":"전북특별자치도 장수군","52730":"전북특별자치도 무주군","52720":"전북특별자치도 진안군","52710":"전북특별자치도 완주군","52210":"전북특별자치도 김제시","52190":"전북특별자치도 남원시","52180":"전북특별자치도 정읍시","52140":"전북특별자치도 익산시","52130":"전북특별자치도 군산시","52113":"전북특별자치도 전주시 덕진구","52111":"전북특별자치도 전주시 완산구","44825":"충청남도 태안군","44810":"충청남도 예산군","44800":"충청남도 홍성군","44790":"충청남도 청양군","44770":"충청남도 서천군","44760":"충청남도 부여군","44710":"충청남도 금산군","44270":"충청남도 당진시","44250":"충청남도 계룡시","44230":"충청남도 논산시","44210":"충청남도 서산시","44200":"충청남도 아산시","44180":"충청남도 보령시","44150":"충청남도 공주시","44133":"충청남도 천안시 서북구","44131":"충청남도 천안시 동남구","43745":"충청북도 증평군","43800":"충청북도 단양군","43770":"충청북도 음성군","43760":"충청북도 괴산군","43750":"충청북도 진천군","43740":"충청북도 영동군","43730":"충청북도 옥천군","43720":"충청북도 보은군","43112":"충청북도 청주시 서원구","43150":"충청북도 제천시","43130":"충청북도 충주시","43113":"충청북도 청주시 흥덕구","43114":"충청북도 청주시 청원구","51830":"강원특별자치도 양양군","51820":"강원특별자치도 고성군","51810":"강원특별자치도 인제군","51800":"강원특별자치도 양구군","51790":"강원특별자치도 화천군","51780":"강원특별자치도 철원군","51770":"강원특별자치도 정선군","51760":"강원특별자치도 평창군","51750":"강원특별자치도 영월군","51730":"강원특별자치도 횡성군","51720":"강원특별자치도 홍천군","51230":"강원특별자치도 삼척시","51210":"강원특별자치도 속초시","51190":"강원특별자치도 태백시","51170":"강원특별자치도 동해시","51150":"강원특별자치도 강릉시","51130":"강원특별자치도 원주시","51110":"강원특별자치도 춘천시","41830":"경기도 양평군","41820":"경기도 가평군","41800":"경기도 연천군","41670":"경기도 여주시","41650":"경기도 포천시","41630":"경기도 양주시","41610":"경기도 광주시","41591":"경기도 화성시 만세구","41570":"경기도 김포시","41550":"경기도 안성시","41500":"경기도 이천시","41480":"경기도 파주시","41465":"경기도 용인시 수지구","41463":"경기도 용인시 기흥구","41461":"경기도 용인시 처인구","41450":"경기도 하남시","41430":"경기도 의왕시","41410":"경기도 군포시","41390":"경기도 시흥시","41370":"경기도 오산시","41360":"경기도 남양주시","41310":"경기도 구리시","41290":"경기도 과천시","41287":"경기도 고양시 일산서구","41285":"경기도 고양시 일산동구","41281":"경기도 고양시 덕양구","41271":"경기도 안산시 상록구","41250":"경기도 동두천시","41220":"경기도 평택시","41210":"경기도 광명시","41196":"경기도 부천시 오정구","41194":"경기도 부천시 소사구","41192":"경기도 부천시 원미구","41173":"경기도 안양시 동안구","41171":"경기도 안양시 만안구","41150":"경기도 의정부시","41135":"경기도 성남시 분당구","41133":"경기도 성남시 중원구","41131":"경기도 성남시 수정구","41117":"경기도 수원시 영통구","41115":"경기도 수원시 팔달구","41113":"경기도 수원시 권선구","41111":"경기도 수원시 장안구","36110":"세종특별자치시 ","31710":"울산광역시 울주군","31200":"울산광역시 북구","31170":"울산광역시 동구","31140":"울산광역시 남구","31110":"울산광역시 중구","30230":"대전광역시 대덕구","30200":"대전광역시 유성구","30170":"대전광역시 서구","30140":"대전광역시 중구","30110":"대전광역시 동구","12330":"전남광주통합특별시 광산구","12300":"전남광주통합특별시 북구","12270":"전남광주통합특별시 남구","12240":"전남광주통합특별시 서구","12210":"전남광주통합특별시 동구","28720":"인천광역시 옹진군","28710":"인천광역시 강화군","28275":"인천광역시 서해구","28245":"인천광역시 계양구","28237":"인천광역시 부평구","28200":"인천광역시 남동구","28185":"인천광역시 연수구","28177":"인천광역시 미추홀구","28125":"인천광역시 제물포구","28155":"인천광역시 영종구","27710":"대구광역시 달성군","27290":"대구광역시 달서구","27260":"대구광역시 수성구","27230":"대구광역시 북구","27200":"대구광역시 남구","27170":"대구광역시 서구","27140":"대구광역시 동구","27110":"대구광역시 중구","26710":"부산광역시 기장군","26530":"부산광역시 사상구","26500":"부산광역시 수영구","26470":"부산광역시 연제구","26440":"부산광역시 강서구","26410":"부산광역시 금정구","26380":"부산광역시 사하구","26350":"부산광역시 해운대구","26320":"부산광역시 북구","26290":"부산광역시 남구","26260":"부산광역시 동래구","26230":"부산광역시 부산진구","26200":"부산광역시 영도구","26170":"부산광역시 동구","26140":"부산광역시 서구","26110":"부산광역시 중구","11740":"서울특별시 강동구","11710":"서울특별시 송파구","11680":"서울특별시 강남구","11650":"서울특별시 서초구","11620":"서울특별시 관악구","11590":"서울특별시 동작구","11560":"서울특별시 영등포구","11545":"서울특별시 금천구","11530":"서울특별시 구로구","11500":"서울특별시 강서구","11440":"서울특별시 마포구","11410":"서울특별시 서대문구","11380":"서울특별시 은평구","11350":"서울특별시 노원구","11320":"서울특별시 도봉구","11305":"서울특별시 강북구","11290":"서울특별시 성북구","11260":"서울특별시 중랑구","11230":"서울특별시 동대문구","11215":"서울특별시 광진구","11200":"서울특별시 성동구","11170":"서울특별시 용산구","11140":"서울특별시 중구"};
const fullLot=a=>officialDistrict[a.sg]&&a.rg&&a.jb?officialDistrict[a.sg]+' '+a.rg.trim().split(' ').pop()+' '+a.jb:'';
const item=(a,f,sd)=>{const S=sizes(a);if(!S.length)return null;const u=latestOf(S);return {a,f,sd,ty:a.ty||'아파트',s:norm(sd+(a.rg||'')+a.n+(a.jb||'')+(window.hcComplex(a)?.alias||[]).join('|')+(window.hcComplex(a)?.group||'')+'|'+fullLot(a)),u,ld:u.tr[u.tr.length-1][0]}};
// 본문에 이미 있는 단지(직접 고른 곳)와 이름·위치가 같은 전국 자료는 한 번만 보여 준다
const sameAs=(own,e)=>own.some(a=>a.identity&&a.identity===e.identity);
function homes(){
  // 지역 파일은 로딩 완료 때 교체된다. 검색어가 바뀔 때마다 전국 자료를 다시 정렬하지 않는다.
  const own=APT.filter(a=>!a.nat),ok=JSON.stringify(own),sources=files();
  const same=ok===OWNK&&priorNat===E.NAT;
  if(ordered&&same&&sources.length===priorFiles.length&&sources.every(({f,sd},i)=>{
    const old=priorFiles[i];return old.f===f&&old.sd===sd&&old.rows===NATL[f]&&old.size===NATL[f]?.length
  }))return ordered;
  if(!same){OWNK=ok;IDX.clear()}
  priorNat=E.NAT;priorFiles=sources.map(({f,sd})=>({f,sd,rows:NATL[f],size:NATL[f]?.length}));
  OWN=own.map(a=>item(a,null,sources.find(r=>E.NAT.d[r.sd].sg[a.sg])?.sd||(a.ll&&E.NAT?sdOfLL(a.ll):''))).filter(Boolean);
  const out=OWN.slice();
  for(const x of sources){const L=NATL[x.f];if(!Array.isArray(L))continue;
    let I=IDX.get(x.f);if(!I||I.L!==L||I.size!==L.length||I.sd!==x.sd){I={L,size:L.length,sd:x.sd,v:L.filter(e=>!sameAs(own,e)).map(e=>item(e,x.f,x.sd)).filter(Boolean)};IDX.set(x.f,I)}
    for(const h of I.v)out.push(h)}
  BY=new Map(out.map(h=>[h.a.id,h]));
  for(const h of out)if(h.month===undefined){h.month=ym(h.ld);h.dateText=String(h.ld)}
  ordered=out.sort((p,q)=>q.month-p.month||(q.dateText<p.dateText?-1:q.dateText>p.dateText?1:0));
  return ordered;
}
// 이미 정리해 둔 것이 있는지. 없으면 찾기 화면을 먼저 보이고 목록은 바로 뒤에 채운다.
const homesReady=()=>{const L=files();return !!ordered&&priorNat===E.NAT&&JSON.stringify(APT.filter(a=>!a.nat))===OWNK&&L.length===priorFiles.length&&L.every(({f,sd},i)=>{const o=priorFiles[i];return o.f===f&&o.sd===sd&&o.rows===NATL[f]&&o.size===NATL[f]?.length})};
const byId=id=>{if(!BY||!BY.has(id))homes();return BY.get(id)||null};
// 받은 단지 자료를 쉬는 틈에 조금씩 미리 정리한다. 집을 눌렀을 때 몇천 곳을 한꺼번에 정리하느라 멈추지 않게 한다.
let warmT=0,warmJob=null;
const rest=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:2500}):setTimeout(()=>f({timeRemaining:()=>6,didTimeout:false}),90);
function warm(){
 warmT=0;if(document.hidden||window.hcMoving?.()){warmSoon();return}
 rest(d=>{
  const own=APT.filter(a=>!a.nat),end=performance.now()+Math.max(4,Math.min(12,d.timeRemaining()));
  if(!warmJob||NATL[warmJob.f]!==warmJob.L||warmJob.n!==warmJob.L.length){
   const x=files().find(x=>Array.isArray(NATL[x.f])&&(I=>!I||I.L!==NATL[x.f]||I.size!==NATL[x.f].length||I.sd!==x.sd)(IDX.get(x.f)));
   if(!x){if(!ordered||priorFiles.some(o=>o.rows!==NATL[o.f]||o.size!==NATL[o.f]?.length))homes();return}
   const ok=JSON.stringify(own);if(ok!==OWNK||priorNat!==E.NAT){OWNK=ok;priorNat=E.NAT;IDX.clear()}
   warmJob={f:x.f,sd:x.sd,L:NATL[x.f],n:NATL[x.f].length,i:0,v:[]}
  }
  const J=warmJob;while(J.i<J.n&&performance.now()<end){const e=J.L[J.i++];if(!sameAs(own,e)){const h=item(e,J.f,J.sd);if(h){h.month=ym(h.ld);h.dateText=String(h.ld);J.v.push(h)}}}
  if(J.i>=J.n){IDX.set(J.f,{L:J.L,size:J.n,sd:J.sd,v:J.v});warmJob=null}
  warmSoon(0)
 })
}
const warmSoon=(ms=900)=>{if(!warmT)warmT=setTimeout(warm,ms)};
XAFTER.push(t=>{if(t==='apt'&&!document.body.classList.contains('rhTalk'))warmSoon()});
async function fillList(){
 for(const {f} of files()){const L=NATL[f],I=IDX.get(f);if(Array.isArray(L)&&!(I&&I.L===L&&I.size===L.length))await prep(f,inFinder);if(!inFinder())return}
 repaint()
}
const inFinder=()=>!!document.querySelector('#p-apt:not([hidden]) #x-fd-stock');
const selectedFiles=()=>files().filter(r=>!fsd||fsd===r.sd);
function finderState(){
 const scope=selectedFiles(),done=scope.filter(r=>E.natHas(r.f)).length;
 const missed=scope.filter(r=>FAIL.has(r.f)).length;
 const error=E.NAT?missed||!scope.length:E.indexFailed;
 return {total:scope.length,done,error,loading:!E.NAT?!error:done+missed<scope.length}
}
let finderSeq=0;
// 새로 받은 지역 자료를 조금씩 나눠 정리해 둔다. 다 되어 있으면 homes()가 그대로 쓴다.
async function prep(f,active){
 const x=files().find(x=>x.f===f),L=NATL[f];if(!x||!Array.isArray(L))return;
 const own=APT.filter(a=>!a.nat),ok=JSON.stringify(own),n=L.length,v=[];if(ok!==OWNK||priorNat!==E.NAT){OWNK=ok;priorNat=E.NAT;IDX.clear()}
 let end=performance.now()+9;
 for(let i=0;i<n;i++){
  if(performance.now()>end){await new Promise(z=>setTimeout(z,0));if(!active()||NATL[f]!==L||L.length!==n)return;end=performance.now()+9}
  if(!sameAs(own,L[i])){const h=item(L[i],f,x.sd);if(h){h.month=ym(h.ld);h.dateText=String(h.ld);v.push(h)}}
 }
 if(OWNK===ok&&priorNat===E.NAT)IDX.set(f,{L,size:n,sd:x.sd,v})
}
async function getFile(f){
 const ok=await E.readRegion(f);
 if(ok)natMerge();
 return ok
}
async function loadAll(){
 if(BUSY||!inFinder())return;
 const seq=++finderSeq;
 const active=()=>seq===finderSeq&&inFinder();
 BUSY=true;
 try{
  if(!E.NAT)await E.natInit();
  if(!active()||!E.NAT)return;
  const queue=selectedFiles().filter(r=>!E.natHas(r.f)&&!FAIL.has(r.f));
  async function worker(){
   while(active()&&queue.length){
    const {f}=queue.shift();
    if(await E.readRegion(f)&&active())await prep(f,active);
    // 찾는 말이 없으면 보기만 보여 주는 때라 받는 동안 목록을 자꾸 다시 그리지 않는다.
    if(active()&&(fsd||term.trim()&&(!queue.length||queue.length%4===0)))repaint();else if(active()){const g=$('x-fd-prog');if(g)g.innerHTML=progHTML()}
   }
  }
  await Promise.all([worker(),worker()])
 }finally{if(seq===finderSeq){BUSY=false;if(inFinder()){repaint();
  // 받는 동안 집 종류가 빌라로 바뀌면 처음 목록에 없던 자료가 남는다. 남은 것을 이어 받는다.
  if(E.NAT&&finderState().loading)setTimeout(loadAll,0)}}}
}
function selectScope(){
 ++finderSeq;BUSY=false;repaint();loadAll()
}
function stockText(){
 if(!E.NAT)return E.indexFailed?'전국 목록을 받지 못했어요':'전국 자료를 불러오는 중이에요';
 return `${E.NAT.archive?'수집일 확인 안 됨 · ':''}최근 신고가 빠질 수 있어요.`
}
function progHTML(){
 const state=finderState();
 if(state.loading)return `<div class="x-fd-bar" role="progressbar" aria-label="자료 받는 중" aria-valuenow="${state.done}" aria-valuemax="${state.total||1}"><i style="width:${Math.max(6,Math.round(state.done/(state.total||1)*100))}%"></i></div>`;
 if(state.error)return '<p class="nt">일부 자료를 받지 못해 전체 결과를 확정할 수 없어요.</p><button class="amore" id="x-fd-retry">다시 받기</button>';
 return ''
}

window.X_fdFile=getFile;
const recentKey='hc-recent-areas';
let recentSnapshot;
function resumeHTML(){
  const {entries,raw,damaged}=store.recent();
  recentSnapshot=raw;
  if(!entries.length&&!damaged)return '';
  const rows=entries.slice(0,5).map(x=>{
    const title=x.n||byId(x.id)?.a.n||'이름 확인 안 됨';
    return `<button data-recent data-fdeal="${esc(x.id)}" data-fsize="${x.ar}"${x.f!=null?' data-ff="'+x.f+'"':''}>${esc(title)} · <span>${arT(x.ar)}</span></button>`
  }).join('');
  return `<section class="recentWrap"><div><b>최근 본 단지</b><button id="x-fd-clr" aria-label="이 기기의 최근 본 단지 전체 삭제">전체 삭제</button></div>
    <p class="recentInfo" role="status">${damaged?'읽을 수 없는 기록이 있어요. 원본을 보존하려고 최근 본 목록을 자동으로 갱신하지 않아요.':''}</p>${rows}</section>`
}
function clearRecent(b){
 const panel=$('x-fd-resume');if(!panel?.contains(b))return;
 const warn=message=>{
   const label=panel.querySelector('.recentInfo');if(label)label.textContent=message
 };
 const before=store.recent();
 if(before.raw===undefined||window.hcOwnsDevice&&!window.hcOwnsDevice()){
   warn('기기 저장 상태를 확인하지 못했어요. 다시 열어 주세요.');return
 }
 if(before.raw!==recentSnapshot){
   panel.innerHTML=resumeHTML();
   const msg='목록이 바뀌어 삭제하지 않았어요. 새 목록을 확인해 주세요.';
   if($('x-fd-clr')){warn(msg);$('x-fd-clr').focus()}else toast(msg);
   return
 }
 store.set(recentKey,[]);
 if(store.recent().raw!=='[]'){
   warn('삭제를 확인하지 못했어요. 기기 저장 설정을 확인한 뒤 다시 시도해 주세요.');
   b.textContent='삭제 재시도';b.setAttribute('aria-label','최근 본 단지 전체 삭제 재시도');return
 }
 panel.replaceChildren();panel.closest('.x-fd')?.querySelector('[data-fdty][aria-pressed=true]')?.focus({preventScroll:true});toast('이 기기에서 최근 본 단지를 지웠어요')
}
function recentIssue(b,msg,choices=[]){
 const host=b.closest('#firstHome,#x-fd-resume');if(!host)return;
 host.querySelector('.recentIssue')?.remove();
 const note=document.createElement('div');note.className='recentIssue';note.tabIndex=-1;
 const text=document.createElement('p');text.textContent=msg;note.append(text);
 for(const area of choices){
   const btn=document.createElement('button');btn.type='button';
   btn.dataset.fdeal=b.dataset.fdeal;btn.dataset.fsize=String(area.ar);btn.dataset.recent='';
   btn.textContent=area.ar+'㎡ 보기';note.append(btn)
 }
 b.after(note);note.focus({preventScroll:true});note.scrollIntoView({block:'nearest'})
}
function listHTML(H){
  const words=searchWords();
  const filesPresent=files().length,known=new Set(files().filter(f=>E.natHas(f.f)).map(f=>f.sd));
  const W=words.map(spellings),joined=words.length?spellings(words.join('')).map(plainName):[],hit=ty=>{const L=strict(ty);return L.length||!joined.some(q=>q.length>1)?L:H.filter(h=>(!filesPresent||known.has(h.sd))&&h.ty===ty&&(!fsd||h.sd===fsd)&&looseNamed(h,joined))},strict=ty=>H.filter(h=>(!filesPresent||known.has(h.sd))&&h.ty===ty&&(!fsd||h.sd===fsd)&&(areaOf.size?words.every((w,i)=>areaOf.get(w)?.some(g=>g.sgs.includes(h.a.sg))||!ask.L.length&&named(h.s,[W[i]])||!areaOf.has(w)&&named(h.s,[W[i]])):named(h.s,W)));
  // 역 이름을 적으면 그 역까지 고른 시간(처음에는 걸어서 15분) 안의 단지를 가까운 순으로 보인다. 이름에 그 역이 든 단지는 그 뒤에 둔다.
  const stop=words.find(w=>window.X_stnAt(w).length),stops=stop?pickStops(window.X_stnAt(stop),stop,words):[],away=new Map();
  const rest=stop?words.filter(w=>w!==stop).map(spellings):[];
  const reach=ty=>!stop?hit(ty):[...H.filter(h=>{
    if(filesPresent&&!known.has(h.sd)||h.ty!==ty||fsd&&h.sd!==fsd||!named(h.s,rest))return false;
    const m=window.X_stnFrom(h.a,stops);if(m>stnR)return false;away.set(h,m);return true
  }),...hit(ty).filter(h=>!away.has(h))];
  const fit=fitOnly&&ftype!=='오피스텔'&&(words.length||ask.L.length)&&E.budOn();
  // 조건과 함께 적은 "강남", "노원"은 이름에 그 말이 든 아파트가 아니라 그 구, 시, 군으로 읽는다.
  const areaOf=new Map();if(!stop)for(const w of words){const G=E.areaCodes(w).filter(g=>!fsd||g.n.startsWith(fsd));if(G.length)areaOf.set(w,G)}
  // 함께 적은 지역과 겹치는 뜻만 남긴다. "부산 중구"의 중구는 부산뿐이다.
  const inAll=sg=>[...areaOf.values()].every(G=>G.some(g=>g.sgs.includes(sg)));
  for(const [w,G] of areaOf){const L=G.filter(g=>g.sgs.some(inAll));if(L.length)areaOf.set(w,L)}
  const inArea=h=>inAll(h.a.sg),narrow=[...areaOf.values()].sort((p,q)=>Math.min(...p.map(g=>g.sgs.length))-Math.min(...q.map(g=>g.sgs.length)))[0]||[];
  const areaName=narrow.length?narrow.slice(0,2).map(g=>g.n).join(', ')+(narrow.length>2?' 외 '+(narrow.length-2)+'곳':''):'';
  const twin=[...areaOf].find(([,G])=>G.length>1),where=twin?'<div class="chips fdBar" role="group" aria-label="'+esc(twin[0])+' 선택">'+twin[1].slice(0,8).map(g=>'<button type="button" class="chip sm" data-fdterm="'+esc(term.trim().split(/\s+/).map(w=>w.toLowerCase()===twin[0]?g.to:w).join(' '))+'">'+esc(g.to)+'</button>').join('')+'</div>':'';
  const asked=(L,conds=ask.L)=>{if(!conds.length)return L;if(areaOf.size)L=L.filter(inArea);const out=[];for(const h of L){const v=askHome(h,conds);if(!v)continue;if(v!==h&&away.has(h))away.set(v,away.get(h));out.push(v)}return out.some(h=>h.unk)?[...out.filter(h=>!h.unk),...out.filter(h=>h.unk)]:out};
  let M=asked(reach(ftype));const every=M.length;if(fit)M=M.map(h=>{const v=fitHome(h);if(v&&v!==h&&away.has(h))away.set(v,away.get(h));return v}).filter(Boolean);
  const rest3=FKIND.filter(t=>t!==ftype).map(t=>[t,words.length?asked(reach(t)).length:0]),[other,more]=rest3.find(x=>x[1])||rest3[0];
  // 첫소리로 찾을 때는 이름이 그 소리로 시작하는 단지를 먼저 보인다.
  const head=W.find(L=>/[ㄱ-ㅎ]{2}/.test(L[0]))?.[0];if(head){const at=h=>{const i=headOf(norm(h.a.n)).indexOf(head);return i<0?99:i};M=M.map((h,i)=>[at(h),i,h]).sort((p,q)=>p[0]-q[0]||p[1]-q[1]).map(x=>x[2])}
  // 검색어도 지역도 없을 때는 시도를 번갈아 보여 한 지역이 앞을 차지하지 않게 한다.
  const spread=!words.length&&!fsd;
  if(spread){const turn=new Map();M=M.map((h,i)=>{const k=turn.get(h.sd)||0;turn.set(h.sd,k+1);return [k,i,h]}).sort((p,q)=>p[0]-q[0]||p[1]-q[1]).map(x=>x[2])}
  // 전국에서 찾되 고른 지역의 단지를 먼저 보인다.
  const near=fsd||stop?[]:E.pickedSds(),first=near.length&&M.some(h=>near.includes(h.sd));
  if(first)M=[...M.filter(h=>near.includes(h.sd)),...M.filter(h=>!near.includes(h.sd))];
  const byName=words.length&&!head&&!stop&&!(ask.L.length&&areaOf.size===words.length);
  if(stop)M=M.map((h,i)=>[away.get(h)??1/0,i,h]).sort((p,q)=>p[0]-q[0]||p[1]-q[1]||0).map(x=>x[2]);
  // 구, 시, 군 이름이면 그 지역의 단지를 먼저 보인다.
  const inFirst=byName&&!ask.L.length&&areaName&&M.some(inArea);
  // 이름이 똑같은 곳이 여럿이면 큰 단지부터 보인다.
  if(byName)M=M.map((h,i)=>{const k=inFirst&&inArea(h)?-1:nameRank(h,W);return [k,k===0||k===1?-(h.a.hh||0):0,i,h]}).sort((p,q)=>p[0]-q[0]||p[1]-q[1]||p[2]-q[2]).map(x=>x[3]);
  if(ask.L.length)M=[...M.filter(h=>!h.unk),...M.filter(h=>h.unk)];
  if(ask.rent&&window.openRent){
    const k=ask.rent==='wol'?'월세':'전세',P=ask.L.find(c=>c.k==='price'),sgs=[...new Set(areaOf.size?narrow.flatMap(g=>g.sgs).filter(inAll):M.map(h=>h.a.sg))].slice(0,3),to=areaOf.size&&narrow.length===1&&narrow[0].sgs.length<=3?narrow[0].n+' ':words.length?words.join(' ')+' ':'';
    return {num:{},cnt:k+'는 따로 모아 보여 드려요',html:askChips()+where+'<button type="button" class="btn rentAsk" data-rent-area="'+esc(sgs.join())+'" data-rent-kind="'+ask.rent+'"'+(P?.hi?' data-rent-own="'+P.hi+'"':'')+(ask.mon?' data-rent-mon="'+ask.mon+'"':'')+'>'+esc(to)+k+(k==='월세'?(P?.hi?' 보증금 '+kr(P.hi):'')+(ask.mon?(P?.hi?', 월 ':' ')+ask.mon+'만':'')+(P?.hi||ask.mon?' 이하':''):P?.hi?' '+kr(P.hi)+' 이하':'')+' 보기</button><button type="button" class="amore" data-fdterm="'+esc([ask.rest,...ask.L.filter(c=>c.k!=='rent'&&c.k!=='price').map(c=>c.src)].join(' ').trim())+'">매매 실거래 보기</button>'}
  }
  if(ftype==='오피스텔'&&E.NAT&&!E.NAT.offi?.at)return {num:Object.fromEntries(rest3),cnt:E.offiNone(),html:more?'<button class="amore" data-fdty="'+other+'">'+other+' '+more.toLocaleString()+'곳 보기</button>':''};
  const status=finderState(),n=M.length.toLocaleString();
  const cnt=(status.loading?'검색 중':status.error?(status.done?'일부 결과 '+n+'곳':'결과 확인 보류'):M.length?(stop?stop+'까지 걸어서 '+stnR+'분 안 '+M.filter(h=>away.has(h)).length.toLocaleString():(fit&&every>M.length?'예산 내 ':'매매 실거래 ')+n)+(stop?'곳 · 가까운 순'+(M.some(h=>!away.has(h))?' · 이름에 역이 든 곳 '+M.filter(h=>!away.has(h)).length+'곳':''):inFirst?'곳 · '+areaName+' 먼저':byName?'곳':first?'곳 · 고른 지역 먼저':'곳'):fit&&every?'예산 내 집이 없어요 · 검색 결과 '+every.toLocaleString()+'곳':'검색 결과 0곳 · 조건에 맞는 단지가 없어요');
  // 번지는 같은 동에 이름이 같은 곳이 있을 때만 적는다.
  // 화면에 나올 몇 곳과 같은 동만 견준다. 수천 곳의 이름을 모두 다듬지 않는다.
  const sameOf=h=>h.a.rg+'|'+norm(h.a.n),sames=new Map(),seen=new Set(M.slice(0,limit).map(h=>h.a.rg));for(const h of M)if(seen.has(h.a.rg))sames.set(sameOf(h),(sames.get(sameOf(h))||0)+1);
  // 이름이 똑같은 곳이 있으면 그 뒤에 이어지는 곳이 같은 단지로 읽히지 않게 나눈다.
  const cut=byName&&!inFirst&&words.length===1&&M.length&&!nameRank(M[0],W)?M.findIndex(h=>nameRank(h,W)>1):-1;
  const rows=M.slice(0,limit).map((h,i)=>{const r=dayRange(h.u.tr);return `${i===cut?'<h3 class="alikeHead">이름이 비슷한 단지</h3>':''}<button class="x-fd-it" data-fdeal="${esc(h.a.id)}" data-fsize="${h.u.ar}"><b>${esc(window.hcComplex(h.a)?.alias[0]||h.a.n)}</b><strong>${r.label}</strong><small>${esc(h.a.rg||'')}${sames.get(sameOf(h))>1?' '+esc(h.a.jb||''):''}${window.hcComplex(h.a)?.alias.length?' · '+esc(h.a.n):''}${window.X_mixTag(h.a)} · <span class="nb">전용 ${arT(h.u.ar)}</span></small><small class="fdDay">${dayShort(dayLine(r)).replace(' ·',' 계약 ·')}</small>${window.X_pairOf(h.a,h.u.ar)}${(t=>t?'<small>'+t+'</small>':'')(window.X_lackRow(h.a,h.u))}${away.has(h)?'<small>'+esc(stop)+' '+window.X_stnSay(away.get(h),h.a.spot===2)+'</small>':''}${ask.L.some(c=>c.k==='yr'||c.k==='hh')?'<small>'+[h.a.yr>1900?h.a.yr+'년 준공':'',h.a.hh>0?h.a.hh.toLocaleString()+'세대':'',h.unk?h.unk+' 확인 안 됨':''].filter(Boolean).join(' · ')+'</small>':h.unk?'<small>'+h.unk+' 확인 안 됨</small>':''}</button>`}).join('');
  // 어디에도 없는 말이 섞였으면 그 말을 짚고, 빼고 찾는 단추를 둔다.
  const odd=!M.length&&!status.loading&&(words.length>1||ask.L.length)?words.filter((w,i)=>w!==stop&&!H.some(h=>named(h.s,[W[i]]))):[];
  const miss=odd.length?'<p class="nt">'+esc(odd.map(w=>'"'+w+'"').join(', '))+' 말은 알아듣지 못했어요.</p>'+(odd.length<words.length||ask.L.length?'<button type="button" class="amore" data-fdterm="'+esc(term.trim().split(/\s+/).filter(w=>!odd.includes(w.toLowerCase())).join(' '))+'">그 말을 빼고 찾기</button>':''):'';
  const gone=ask.none.length?'<p class="nt">'+esc(ask.none.map(w=>'"'+w+'"').join(', '))+' 조건은 신고 자료에 없어 빼고 찾았어요.</p>':'';
  const lone=!M.length&&!status.loading&&!fit&&!stop&&words.length;
  // 못 알아들은 말이 지역 이름과 비슷하면 그 지역을, 여러 단지가 쓰는 이름과 비슷하면 그 이름을 먼저 권한다.
  const off=lone?words.filter((w,i)=>!areaOf.has(w)&&!H.some(h=>named(h.s,[W[i]]))):[],swap=(w,to)=>esc(term.trim().split(/\s+/).map(x=>x.toLowerCase()===w?to:x).join(' '));
  const town=off.flatMap(w=>nearTown(H,w).map(t=>[w,t])).slice(0,3),towns=town.length?'<p class="nt">이 지역을 찾으세요?</p>'+town.map(([w,t])=>'<button type="button" class="amore" data-fdterm="'+swap(w,t.name)+'">'+esc(t.name)+'</button>').join(''):'';
  const brand=off.map(w=>{const J=jamo(norm(w)),G=norm(w).length>2&&SAMENAME.find(G=>/[가-힣]{3}/.test(G[0])&&offBy(J,jamo(G[0]),1)<2);return G&&[w,G[0],H.filter(h=>h.ty===ftype&&(!fsd||h.sd===fsd)&&hasName(h.s,G[0])).length]}).find(x=>x&&x[2]>1);
  const alike=lone&&!brand&&joined[0]?similar(H,joined[0],ftype):[],guess=brand?'<button type="button" class="amore" data-fdterm="'+swap(brand[0],brand[1])+'">'+esc(brand[1])+'로 찾기</button>':towns?towns:alike.length?'<p class="nt">이 단지를 찾으세요?</p>'+alike.map(x=>'<button type="button" class="amore" data-fdterm="'+esc(x.n)+'">'+esc(x.n)+' · '+esc(x.rg)+'</button>').join(''):'';
  // 맞는 곳이 없으면 무엇 하나를 빼면 몇 곳이 되는지 보인다.
  const less=!M.length&&!status.loading&&!odd.length&&!fit&&ask.L.length+words.length>1?[
   ...ask.L.map(c=>[c.t,asked(reach(ftype),ask.L.filter(x=>x!==c)).length,' data-fddrop="'+esc(c.src)+'"']),
   ...(areaOf.size?[]:words.filter(w=>w!==stop).map(w=>{const V=words.filter(x=>x!==w).map(spellings);return [w,asked(H.filter(h=>(!filesPresent||known.has(h.sd))&&h.ty===ftype&&(!fsd||h.sd===fsd)&&named(h.s,V))).length,' data-fdterm="'+esc(term.trim().split(/\s+/).filter(x=>x.toLowerCase()!==w).join(' '))+'"']}))
  ].filter(x=>x[1]).sort((p,q)=>p[1]-q[1]).slice(0,3).map(([t,n,d])=>'<button type="button" class="amore"'+d+'>'+esc(t)+' 빼면 '+n.toLocaleString()+'곳</button>').join(''):'';
  // 역처럼 적었는데 자료에 없으면 까닭을 알린다.
  const lost=!M.length&&!status.loading&&window.X_stnReady()&&words.find(w=>/.역$/.test(w)&&!window.X_stnAt(w).length),noStop=lost?'<p class="nt">'+esc(lost)+'은 역 자료에 없어요. 아직 없는 역이면 동 이름으로 찾아보세요.</p>':'';
  const num={...Object.fromEntries(rest3),[ftype]:words.length&&!status.loading?M.length:0},also=words.map((w,i)=>[w,SAMENAME.find(G=>W[i].length>1&&G.some(g=>hasName(W[i][0],g)))]).filter(x=>x[1]).map(([w,G])=>G.filter(g=>!hasName(norm(w),g)&&M.some(h=>hasName(h.s,g))&&/[가-힣]|^[a-z]{2}$/.test(g)).slice(0,2).map(g=>g.replace(/[a-z]{2}/,x=>x==='xi'?'Xi':x.toUpperCase())).join(', ')).filter(Boolean);
  const bare=!stop&&words.find(w=>w.length>1&&!areaOf.get(w)?.some(g=>!g.n.includes(' '))&&window.X_stnAt(w+'역').length),near2=bare?'<button type="button" class="amore" data-fdterm="'+esc(term.trim().split(/\s+/).map(w=>w.toLowerCase()===bare?w+'역':w).join(' '))+'">'+esc(bare)+'역 가까운 집 보기</button>':'';
  // 보던 결과가 놓인 시군구를 많은 순으로 세 곳까지 넘긴다.
  const turn=(()=>{const m=new Map();for(const h of M)if(h.a.sg)m.set(h.a.sg,(m.get(h.a.sg)||0)+1);return window.X_rentTurn(words.length&&(stop?!stops.some(x=>!stnNear(x,stops[0])):m.size<=3)?[...m].sort((p,q)=>q[1]-p[1]).map(x=>x[0]):[])})();
  return {num,cnt,html:turn+askChips()+gone+where+guess+miss+less+(less?'':near2)+finderBar(words,stop,stops)+noStop+(also.length&&M.length?'<p class="nt">'+esc(also.join(', '))+roT(also.join(', '))+' 적힌 단지도 함께 찾았어요.</p>':'')+rows+(fit&&every>M.length&&!status.loading?'<button type="button" class="amore" data-fdfit="1">예산 상관없이 '+every.toLocaleString()+'곳 모두 보기</button>':'')+(M.length>limit?`<button class="amore" id="x-fd-more">거래 더 보기 · ${(M.length-limit).toLocaleString()}곳</button>`:'')+(words.length&&(more||M.length<limit)?`<button class="amore" data-fdty="${other}">${more?other+' '+more.toLocaleString()+'곳 보기':other+'에서 찾기'}</button>`:'')};
}
// 신고된 거래가 없는 단지도 이름과 주소로 찾는다. 정부 단지 목록을 고른 지역만 받아 와 거래 자료에 있는 단지를 뺀다.
let quiet={key:'',st:'',rows:[],max:10};
const quietKey=()=>fsd+'|'+ftype+'|'+searchWords().join(' ');
function quietAreas(){
  const all=Object.entries(E.NAT?.d||{}).flatMap(([sd,v])=>Object.entries(v.sg).map(([code,g])=>({code,sd,name:g[0]})));
  if(fsd)return all.filter(x=>x.sd===fsd);
  const words=searchWords().filter(w=>w.length>1),L=all.filter(x=>words.some(w=>norm(x.sd+x.name).includes(norm(w))));if(L.length)return L;
  // 지역을 적지 않았으면 이미 찾은 단지가 있는 시도에서 찾는다.
  const W=searchWords().map(spellings),sds=new Set(homes().filter(h=>h.ty===ftype&&named(h.s,W)).map(h=>h.sd));
  return all.filter(x=>sds.has(x.sd))
}
function quietHTML(){
  if(!searchWords().length||ask.L.length||finderState().loading)return '';
  if(ftype==='오피스텔')return '';
  const q=quiet.key===quietKey()?quiet:{st:''};
  if(q.st==='busy')return '<p class="nt" role="status">단지 목록에서 찾고 있어요.</p>';
  const start=t=>(t?'<p class="nt" role="status">'+t+'</p>':'')+'<button type="button" class="amore" data-quiet="find">'+(t?'다시 찾기':'거래가 없는 단지도 찾기')+'</button>';
  if(!q.st)return start('');
  if(q.st==='error')return start('단지 목록을 받지 못했어요. 연결을 확인해 주세요.');
  if(q.st==='area')return '<p class="nt" role="status">단지가 30만 곳이 넘어 지역이 필요해요. 위에서 시도를 고르거나 이름 앞에 구나 시를 입력해 주세요.</p>';
  const day=quiet.src?esc(quiet.src.source)+' '+esc(String(quiet.src.asOf).replace(/^(\d{4})(\d\d)(\d\d)$/,'$1.$2.$3'))+' 기준':'';
  if(!q.rows.length)return '<p class="nt" role="status">'+(q.had?'위에 나온 단지 말고 거래가 없는 곳은 더 없어요. ':'단지 목록에도 맞는 곳이 없어요. 이름을 줄이거나 동 이름으로 찾아보세요. ')+day+'</p>';
  return '<h4 class="quietT">거래 자료에 없는 단지 '+q.rows.length.toLocaleString()+'곳</h4>'+q.rows.slice(0,q.max).map(x=>'<details class="quietHome" data-quiet-id="'+esc(x.id)+'" data-quiet-sg="'+x.sg+'"><summary><b>'+esc(x.n)+'</b><small>'+esc(x.at)+'</small><small>'+[ftype==='빌라'?'연립·다세대':'아파트',x.y?x.y.slice(0,4)+'년 준공':'준공 연도 확인 안 됨',x.hh?x.hh.toLocaleString()+'세대':'세대수 확인 안 됨'].join(' · ')+'</small><em>최근 신고 거래 없음</em></summary><div class="quietB"></div></details>').join('')+
  (q.rows.length>q.max?'<button type="button" class="amore" data-quiet="more">단지 더 보기 · '+(q.rows.length-q.max).toLocaleString()+'곳</button>':'')+'<p class="nt">임대로만 쓰는 단지는 사고판 기록이 없을 수 있어요. '+day+'</p>'
}
function paintQuiet(){
  const box=$('x-fd-quiet');if(!box)return;
  const html=quietHTML();if(box._html!==html){box._html=html;box.innerHTML=html}
}
const quietLot=(sg,dong,jb)=>sg+'/'+String(dong).split(' ').at(-1)+'/'+jb,quietBare=t=>'='+String(t||'').replace(/[\s()\[\]·,.\-]|아파트|단지/g,'').toLowerCase();
// 거래가 없던 단지를 이 기기에서 지켜보다가 첫 거래가 신고되면 홈에서 알린다.
const watched=()=>{const L=store.get('hc-quiet',[]);return Array.isArray(L)?L.filter(x=>x&&x.id&&x.sg&&x.sd):[]};
let watchAsked=false;
window.X_quietNews=()=>{
  const L=watched();if(!L.length||!E.NAT)return [];
  const out=[];
  for(const x of L){
    const f=E.NAT.d[x.sd]?.f;if(f==null)continue;
    if(!E.natHas(f)){if(!watchAsked){watchAsked=true;Promise.all([...new Set(L.map(y=>E.NAT.d[y.sd]?.f).filter(v=>v!=null))].map(v=>E.readRegion(v))).then(()=>{if(E.tab==='apt')renderApt()}).catch(()=>{})}continue}
    const at=[quietLot(x.sg,x.d,x.jb),...(x.raw?[quietLot(x.sg,x.d,quietBare(x.raw))]:[])],hit=(NATL[f]||[]).find(a=>a.sg===x.sg&&(a.ty==='빌라')===!!x.v&&a.tr?.length&&[a.jb,quietBare(a.n)].some(k=>at.includes(quietLot(a.sg,a.rg||'',k))));
    if(hit)out.push({x,a:hit,f})
  }
  return out
};
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-watch],[data-watch-open]');if(!b)return;
  const L=watched(),id=b.dataset.watch||b.dataset.watchOpen,on=L.some(x=>x.id===id);
  if(b.dataset.watchOpen){store.set('hc-quiet',L.filter(x=>x.id!==id));return}
  if(!on&&L.length>=30){toast('지켜보는 단지는 30곳까지예요.');return}
  const x=quiet.rows.find(r=>r.id===id);if(!on&&!x)return;
  store.set('hc-quiet',on?L.filter(y=>y.id!==id):[...L,{id,sg:x.sg,sd:x.sd,d:x.d,jb:x.jb,raw:x.raw,n:x.n,v:ftype==='빌라'?1:0}]);
  b.setAttribute('aria-pressed',String(!on));b.textContent=on?'첫 거래가 나오면 알려 주기':'지켜보는 중 · 그만 보기';
  toast(on?'그만 지켜볼게요.':'첫 거래가 신고되면 홈에서 알려 드려요.')
});
async function findQuiet(){
  const key=quietKey(),W=searchWords().map(spellings),areas=quietAreas(),villa=ftype==='빌라';
  quiet={key,st:!areas.length||areas.length>70?'area':'busy',rows:[],max:10};paintQuiet();
  if(quiet.st==='area')return;
  const lot=quietLot,bare=quietBare,seen=new Set(homes().filter(h=>h.ty===ftype).flatMap(h=>[h.a.jb,bare(h.a.n)].map(k=>lot(h.a.sg,h.a.rg||'',k))));
  const rows=[],queue=areas.slice();
  try{
    const src=(await window.X_factJSON('index'))?.homes;
    await Promise.all(Array.from({length:4},async()=>{
      while(queue.length&&quiet.key===key){
        const a=queue.shift();
        for(const [dong,L] of Object.values(await window.X_factJSON('homes/'+a.code)||{}))for(const x of L){
          if((x[2]!==1)!==villa||seen.has(lot(a.code,dong,x[0]))||x[1]&&seen.has(lot(a.code,dong,bare(x[1]))))continue;
          const titled=x[1]&&!/^\(?[\d-]+\)?$/.test(x[1]),at=[a.sd,a.name,dong,x[0]].filter(Boolean).join(' ');
          if(named(norm(at+x[1]+(x[6]||'')),W))rows.push({id:String(x[7]),sg:a.code,sd:a.sd,n:titled?x[1]:dong.split(' ').at(-1)+' '+x[0],at,y:String(x[5]||''),hh:x[4],q:W.some(L=>L.some(w=>hasName(norm(x[1]),w))),d:dong,jb:x[0],raw:x[1]||''})
        }
      }
    }));
    if(quiet.key!==key)return;
    quiet={key,st:'ok',max:10,src,had:homes().some(h=>h.ty===ftype&&named(h.s,W)),rows:rows.sort((p,q)=>q.q-p.q||(q.hh||0)-(p.hh||0))}
  }catch(e){if(quiet.key!==key)return;quiet={key,st:'error',rows:[],max:10}}
  paintQuiet()
}
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-quiet]');if(!b)return;
  if(b.dataset.quiet==='find')findQuiet();else{quiet.max+=20;const n=quiet.max-20;paintQuiet();document.querySelectorAll('.quietHome summary')[n]?.focus({preventScroll:true})}
});
document.addEventListener('toggle',async e=>{
  const d=e.target;if(!d.open||!d.classList?.contains('quietHome')||d.dataset.ready)return;
  d.dataset.ready='1';const x=quiet.rows.find(r=>r.id===d.dataset.quietId),box=d.querySelector('.quietB');if(!x)return;
  const links='<div class="x-lk"><a href="https://map.kakao.com/link/search/'+encodeURIComponent(x.at)+'" target="_blank" rel="noopener">카카오맵에서 보기</a><a href="https://map.naver.com/p/search/'+encodeURIComponent(x.at+' '+x.n)+'" target="_blank" rel="noopener">네이버 지도</a></div>';
  const on=watched().some(y=>y.id===x.id),watch='<button type="button" class="quietWatch" data-watch="'+esc(x.id)+'" aria-pressed="'+on+'">'+(on?'지켜보는 중 · 그만 보기':'첫 거래가 나오면 알려 주기')+'</button>';
  box.innerHTML='<p class="nt" role="status">공시가격을 찾고 있어요.</p>'+watch+links;
  let text;
  try{
    const [P,I]=await Promise.all([window.X_factJSON('prices/'+x.sg),window.X_factJSON('index')]),L=P?.[x.id]||[];
    text=L.length?'<table><caption>공시가격 (세금에 쓰는 값, 시세 아님)</caption>'+L.slice(0,8).map(([ar,n,lo,hi])=>'<tr><th scope="row">전용 '+ar+'㎡</th><td>'+kr(lo)+(hi>lo?' ~ '+kr(hi):'')+'</td></tr>').join('')+'</table>'+(L.length>8?'<p class="nt">면적 '+L.length+'가지 중 8가지예요.</p>':'')+'<p class="nt">'+esc(I.prices.source)+' · '+esc(String(I.prices.asOf).replace(/-/g,'.'))+' 기준</p>':'<p class="nt">공시가격 확인 안 됨</p>'
  }catch(e){d.dataset.ready='';text='<p class="nt">공시가격을 받지 못했어요. 접었다가 다시 펴 주세요.</p>'}
  box.querySelector('p').outerHTML=text
},true);
// 전세나 월세를 보다가 검색을 열면 적기 전까지는 매매 목록 대신 그 계약을 보인다. 자료가 없으면 전처럼 매매를 보인다.
const rentIdle=()=>{const k=term.trim()||window.X_picking?.()?'buy':window.X_homeKind?.()||'buy';return k==='buy'?'':window.X_rentFind?.(k,fsd||window.X_estArea?.()||'',{빌라:'villa',오피스텔:'office'}[ftype]||'apt')||''};
const hotHTML=()=>term.trim()?'':rentIdle()||(ftype==='오피스텔'?'':window.X_hotHTML?.(fsd,ftype==='빌라')||'');
window.X_finderHot=()=>{const e=$('x-fd-hot');if(!e)return;const h=hotHTML();e.hidden=!!term.trim();if(e.dataset.k!==h){e.dataset.k=h;e.innerHTML=h}e.closest('.x-fd')?.classList.toggle('rentIdle',h.includes('rentFindHot'))};
// 홈에서 검색을 새로 열면 지난 검색어를 비운다. 단지에서 뒤로 올 때는 이 길을 지나지 않아 그대로 남는다.
window.X_finderFresh=()=>{term='';limit=6;if(rentFt())ftPicked=false;window.X_pickDone?.()};
// 링크로 온 지역은 지역 목록을 받은 뒤 한 번만 검색어로 옮긴다. 그사이 직접 적었으면 그 말을 따른다.
function takeArea(){
  const at=window.X_findArea?.(),code=at?.slice(0,5);if(!code||!E.NAT)return;
  window.X_findAreaDone();if(term.trim()||fsd)return;
  const hit=Object.entries(E.NAT.d).find(([,v])=>v.sg?.[code]);if(!hit)return;
  fsd=hit[0];term=hit[1].sg[code][0]+({v:' 빌라',o:' 오피스텔'}[at[5]]||'');limit=6;
  const q=$('x-fd-q'),sd=$('x-fd-sd');if(q)q.value=term;if(sd)sd.value=fsd
}
function findHTML(){
  takeArea();
  searchWords();const later=E.NAT&&!homesReady(),H=later?[]:homes(),l=later?{num:{},cnt:'검색 중',html:''}:listHTML(H);
  if(later)setTimeout(fillList,30);
  if(!BUSY&&finderState().loading)setTimeout(loadAll,later?60:0);
  return `<button class="cleanBack" data-avw="list">‹　뒤로</button>
  <div class="x-fd${rentIdle()?' rentIdle':''}"><h3>실거래 검색</h3>${window.X_picking?.()?'<p class="pickSay">보낼 집을 골라 주세요</p>':''}
  <div class="x-fd-q"><select id="x-fd-sd" aria-label="시도"><option value="">전국</option>${files().map(x=>`<option value="${esc(x.sd)}"${x.sd===fsd?' selected':''}>${esc(x.sd)}</option>`).join('')}</select><input type="search" id="x-fd-q" placeholder="예) 마포 신축" aria-label="지역, 역 또는 단지명" value="${esc(term)}" autocomplete="off"></div>
  <div class="x-fd-knd" role="group" aria-label="집 종류">${FKIND.map(k=>`<button data-fdty="${k}" aria-pressed="${ftype===k}">${k}<i>${l.num[k]?' '+l.num[k].toLocaleString():''}</i></button>`).join('')}</div>
  <div id="x-fd-prog">${progHTML()}</div>
  <div id="x-fd-resume"${term.trim()||fsd||ftype!=='아파트'?' hidden':''}>${resumeHTML()}</div>
  <div id="x-fd-hot"${term.trim()?' hidden':''}>${hotHTML()}</div>
  <p class="x-fd-cnt" id="x-fd-count" role="status">${l.cnt}</p><div id="x-fd-list">${l.html}</div><div id="x-fd-quiet">${quietHTML()}</div>
  <p class="nt">국토교통부 실거래 신고 · 계약 전에 원문을 확인하세요</p>${E.natLive()}<p class="nt" id="x-fd-stock">${stockText(H)}</p>${E.NAT?.archive?'<details><summary>첨부 실거래 자료 범위</summary><p class="nt">2026년 첨부본 · 아파트 3~12월, 남양주·노원구·기흥구 등 일부는 9~12월, 빌라는 10~12월이에요. 그 밖의 거래는 나오지 않아요.</p></details>':''}</div>`;
}
// 검색 화면이 떠 있을 때 필요한 부분만 다시 그린다(입력 칸은 건드리지 않음)
function repaint(all){
  const st=$('x-fd-stock');if(!st)return;
  const recent=$('x-fd-resume');if(recent)recent.hidden=!!(term.trim()||fsd||ftype!=='아파트');
  window.X_finderHot();
  if(all&&document.activeElement?.id!=='x-fd-q'){try{renderApt()}catch(e){}return}
  const sd=$('x-fd-sd');
  if(sd&&sd.options.length<2&&E.NAT)for(const x of files())sd.add(new Option(x.sd,x.sd,false,x.sd===fsd));
  takeArea();
  const H=homes(),l=listHTML(H);st.innerHTML=stockText(H);$('x-fd-prog').innerHTML=progHTML();$('x-fd-count').textContent=l.cnt;document.querySelectorAll('.x-fd-knd [data-fdty]').forEach(b=>{const n=l.num[b.dataset.fdty];b.lastElementChild.textContent=n?' '+n.toLocaleString():''});updateSearchRows($('x-fd-list'),l.html);paintQuiet();
}
// A region can finish loading between touchstart and click. Keep unchanged buttons attached.
function updateSearchRows(list,html){
  const template=document.createElement('template');template.innerHTML=html;
  const key=b=>JSON.stringify([b.dataset.fdeal,b.dataset.fsize,b.id]);
  const existing=new Map(Array.from(list.children,b=>[key(b),b]));
  let next=list.firstElementChild;
  for(const fresh of Array.from(template.content.children)){
    const old=existing.get(key(fresh));
    const row=old&&old.isEqualNode(fresh)?old:fresh;
    if(row!==next)list.insertBefore(row,next);
    next=row.nextElementSibling;
  }
  while(next){const rest=next.nextElementSibling;next.remove();next=rest}
}
// 최근 본 곳에 남기는 집 종류. 홈의 최근 본 단지가 오피스텔과 빌라를 아파트로 적지 않게 한다.
const kindName=a=>({villa:'빌라',offi:'오피스텔'})[window.X_kindOf?.(a)]||'아파트';
function remember(x){
  if(!Number.isFinite(x.ar)||x.ar<=0||!x.id)return;
  window.X_useSeen?.(APT.find(a=>a.id===x.id)||x);
  const {entries:R,damaged}=store.recent();
  if(damaged||R[0]?.id===x.id&&R[0].ar===x.ar&&(R[0].ty||!x.ty))return;
  const next=[x,...R.filter(y=>y.id!==x.id||y.ar!==x.ar)].slice(0,12);
  store.set(recentKey,next);
  const el=$('x-fd-resume');if(el)el.innerHTML=resumeHTML();
  if(store.recent().raw!==JSON.stringify(next))toast('최근 본 목록에 남기지 못했어요. 기기 저장 설정을 확인해 주세요.')
}
const fileOf=a=>{if(!a.nat||!E.NAT)return null;for(const v of Object.values(E.NAT.d))if(v.sg[a.sg])return v.f;return null};

// ── 거래 내역 창 ──
// 단지 창을 내리면 이름이 머리줄 뒤로 들어간다. 그때부터 머리줄에 이름을 보인다.
document.addEventListener('scroll',e=>{const s=e.target;if(!s.matches?.('#sh,#x-fd-dlg .sh'))return;const b=s.querySelector(':scope>.shSide>.shh'),h=b?.parentNode.querySelector(':scope>h2');if(h)b.classList.toggle('stuck',h.getBoundingClientRect().bottom<b.getBoundingClientRect().bottom)},{capture:true,passive:true});
const dlg=document.createElement('dialog');dlg.id='x-fd-dlg';dlg.setAttribute('aria-labelledby','x-fd-t');document.body.appendChild(dlg);
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
let DCUR=null;
E.syncDealSize=id=>{
  if(!dlg.open||DCUR?.id!==id||E.cur!=='apt:'+id)return;
  const a=APT.find(x=>x.id===id);
  if(a&&DCUR.ar!==a.ar&&!openDeal(id,a.ar))dlg.close()
};
const saved=id=>!!E.me&&mk(E.me,'apt-'+id).i==='yes';
// 열린 실거래 창에서 선택한 평형, 스크롤과 포커스는 그대로 둔다.
const dealPress=new WeakMap();
function rememberDealPress(e){
  const b=e.target.closest?.('[data-fdsave]');
  if(b&&!b.disabled)dealPress.set(b,b.getAttribute('aria-pressed')==='true')
}
dlg.addEventListener('pointerdown',rememberDealPress,true);
dlg.addEventListener('keydown',e=>{
  if(!e.repeat&&(e.key==='Enter'||e.key===' '))rememberDealPress(e)
},true);
const dealHeartLabel=on=>on?'♥ 내 찜에 저장됨':'♡ 내 찜에 추가';
function syncDealHeart(interrupted=false){
  if(!DCUR||!dlg.open)return;
  const b=dlg.querySelector('[data-fdsave]');
  if(!b||b.dataset.fdsave!==DCUR.id||b.disabled)return;
  const on=saved(DCUR.id);
  if(!interrupted&&b.getAttribute('aria-pressed')===String(on))return;
  b.setAttribute('aria-pressed',String(on));
  b.textContent=dealHeartLabel(on);
  if(b.nextElementSibling?.matches('.markNotice'))b.nextElementSibling.remove();
  const note=dlg.querySelector('.fd-heart-note');
  if(note)note.textContent=interrupted?'찜 상태가 바뀌었어요. 확인 후 다시 눌러 주세요.':''
}
XAFTER.push(()=>syncDealHeart());
// ── 여러 해 실거래: 시군구와 해마다 한 파일. 열두 달이 모두 모인 해만 올라오고, 올해부터 끊기지 않고 이어진 해까지만 보여 준다. ──
const histFiles=new Map();
const histJSON=path=>{
 if(!histFiles.has(path))histFiles.set(path,fetch('hist/'+path+'.json',{cache:'no-cache'}).then(r=>{if(!r.ok||r.redirected)throw Error('hist');return r.json()}).catch(e=>{histFiles.delete(path);throw e}));
 return histFiles.get(path)
};
// 새해 첫 며칠은 올해 파일이 아직 없다. 그때는 지난해부터 잇는다. 올해 거래는 매시간 받는 최근 거래가 채운다.
const histYears=(index,sg)=>{const L=[],now=new Date(Date.now()+32400000).getUTCFullYear();for(let y=index?.years?.[now]?.includes(sg)?now:now-1;index?.years?.[y]?.includes(sg);y--)L.push(y);return L};
// 같은 동과 지번의 신고만 잇는다. 그 지번에 이름이 여럿이면 이름까지 같은 것만 쓰고, 뺀 것이 있으면 알린다.
function histDeals(files,a,u){
 const name=window.X_factName,dong=String(a.rg||'').split(' ').at(-1),mine=name(a.n0||a.n),lot=[],size=+Number(u.ar).toPrecision(6); // 해 파일의 면적은 여섯 자리까지 적힌다. 84.97과 84.98은 다른 평형이다.
 for(const [year,homes] of files)for(const [key,areas] of Object.entries(homes)){
  const [d,jb,n]=key.split('|');
  if(jb===a.jb&&d.split(' ').at(-1)===dong)lot.push({d,n:name(n),year,areas})
 }
 const other=new Set(lot.map(x=>x.d+'|'+x.n)).size>1,use=other?lot.filter(x=>x.n===mine):lot,seen=new Map(),out=[];
 const put=t=>{const k=t.slice(0,3).join('|');seen.set(k,(seen.get(k)||0)+1);out.push(t)};
 for(const x of use)for(const [ar,rows] of Object.entries(x.areas))if(+ar===size)
  for(const [md,f,p,direct] of rows)put([String(x.year).slice(2)+'.'+String(Math.floor(md/100)).padStart(2,'0')+'.'+String(md%100).padStart(2,'0'),f,p,direct]);
 // 매시간 받는 최근 거래 가운데 아직 해 파일에 없는 것만 더한다.
 const count=new Map();
 for(const t of u.tr){const k=[t[0],Number(t[1]),t[2]].join('|'),n=(count.get(k)||0)+1;count.set(k,n);if(n>(seen.get(k)||0))out.push(t)}
 return {rows:out.sort((x,y)=>String(x[0]).localeCompare(String(y[0]))),other:other&&use.length<lot.length}
}
const histDay=d=>{const [y,m,x]=String(d).split('.').map(Number);return Date.UTC(2000+y,m-1,x)};
const histFloor=f=>f==null||f===''?'층 확인 안 됨':(Number(f)<0?'지하 '+-f:f)+'층';
const histSay=t=>`<b>${kr(t[2])}원</b> ${day4(t[0])} · ${histFloor(t[1])}`;
// 계약하고 30일 안에 신고하면 되므로 가장 최근 달의 거래는 늘어나거나 취소될 수 있다.
// 시세 그래프 틀은 하나다. 거래가 두 건 이상이면 신고된 거래를 날짜순으로 이은 선과 점, 한 건이면 같은 틀에 그 거래, 없으면 같은 틀에 한 줄.
// 선은 신고된 거래 점을 잇기만 한다. 평균선은 만들지 않는다.
function seriesPlot(L,start,end,label){
 const W=320,B=112,tk=[];for(let y=new Date(start).getUTCFullYear();y<=new Date(end).getUTCFullYear();y++){const x=8+304*(Date.UTC(y,0,1)-start)/(end-start||1);if(x>=8&&x<=296)tk.push(`<path d="M${x.toFixed(1)} 8V${B}" stroke="#EFEBE8"/><text x="${x.toFixed(1)}" y="126">${y}</text>`)}
 const base=`<path d="M8 ${B}H312" stroke="#ddd3cc"/>`;
 if(!L.length)return `<svg viewBox="0 0 ${W} 132" role="img" aria-label="최근 거래 없음">${tk.join('')}${base}<text class="none" x="160" y="64" text-anchor="middle">최근 거래 없음</text></svg>`;
 const lo=Math.min(...L.map(t=>t[2])),hi=Math.max(...L.map(t=>t[2])),X=t=>8+304*(histDay(t[0])-start)/(end-start||1),Y=t=>hi===lo?62:16+92*(hi-t[2])/(hi-lo);
 const S=L.slice().sort((a,b)=>histDay(a[0])-histDay(b[0])||a[2]-b[2]),top=L.reduce((m,t)=>t[2]>=m[2]?t:m),day=S.at(-1)[0],last=L.filter(t=>t[0]===day).reduce((m,t)=>t[2]>m[2]?t:m);
 const ring=t=>`<circle class="on" cx="${X(t).toFixed(1)}" cy="${Y(t).toFixed(1)}" r="5"/>`;
 const one=L.length===1?`<text class="none" x="160" y="30" text-anchor="middle">거래 1건 · ${day4(L[0][0])} · ${kr(L[0][2])}원</text>`:'';
 return `<svg viewBox="0 0 ${W} 132" role="img" aria-label="${esc(label)} 실거래 ${L.length}건, ${kr(lo)}원에서 ${kr(hi)}원">${tk.join('')}${base}${S.length>1?`<polyline class="line" points="${S.map(t=>X(t).toFixed(1)+','+Y(t).toFixed(1)).join(' ')}"/>`:''}<g class="dots">${L.map((t,i)=>`<circle data-i="${i}" data-say="${esc(histSay(t))}" cx="${X(t).toFixed(1)}" cy="${Y(t).toFixed(1)}" r="${L.length>150?2:2.8}"/>`).join('')}</g>${top!==last&&top[2]>last[2]?ring(top):''}${ring(last)}${one}<circle class="pick" r="6" hidden/></svg>`
}
const noneQ=()=>window.X_more?.('최근 거래가 없어요','이 기간에 신고된 거래가 없어요.',['<b>왜 없나요</b><br>거래가 드문 집이거나, 계약한 지 30일이 안 돼 아직 신고되지 않았을 수 있어요.','<b>확인하기</b><br>국토교통부 실거래가 공개시스템에서 원문을 볼 수 있어요.'],'국토교통부 실거래가 공개시스템')||'';
function longSeries(u,a,all,from,pick){
 const today=new Date(Date.now()+32400000),end=Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()),back=n=>Date.UTC(today.getUTCFullYear()-n,today.getUTCMonth(),today.getUTCDate());
 const P=[['1','1년'],...(from<today.getUTCFullYear()-3?[['3','3년']]:[]),['all',from+'년부터']];if(!P.some(([k])=>k===pick))pick='all';
 const start=pick==='all'?Date.UTC(from,0,1):back(+pick),F=window.X_floorPick(a);
 const L=all.rows.filter(t=>t[2]>0&&histDay(t[0])>=start&&!t[3]&&(!F.min||Number(t[1])>F.min)&&(!F.cut||Number(t[1])<F.cut));
 const tabs=`<div class="longPick" role="group" aria-label="기간">${P.map(([k,t])=>`<button type="button" data-long-pick="${k}" aria-pressed="${k===pick}">${t}</button>`).join('')}</div>`;
 const since=pick==='all'?from+'년 이후':'최근 '+pick+'년';
 const head=`<figcaption><span class="srOnly">실거래 흐름</span><small>${L.length.toLocaleString()}건 · 전용 ${E.arT(u.ar)}</small>${window.X_more?.('실거래 흐름 보는 법','국토교통부에 신고된 거래예요.',[(F.min||F.cut?F.name+'만 넣고 ':'')+'직거래와 취소된 거래는 뺐어요.',window.X_late30,all.other?'같은 지번에 이름이 다른 신고가 있어 그 거래는 넣지 않았어요.':''],'국토교통부 실거래 신고 자료')||''}</figcaption>${tabs}`;
 if(!L.length)return `<figure class="dealSeries long">${head}${seriesPlot([],start,end,'')}<p class="longTap">이 기간에 ${F.name} 거래가 없어요${noneQ()}</p></figure>`;
 const top=L.reduce((m,t)=>t[2]>=m[2]?t:m),day=L.at(-1)[0],last=L.filter(t=>t[0]===day).reduce((m,t)=>t[2]>m[2]?t:m),lo=Math.min(...L.map(t=>t[2])),hi=top[2],gap=hi-last[2];
 const X=t=>8+304*(histDay(t[0])-start)/(end-start||1),Y=t=>hi===lo?62:16+92*(hi-t[2])/(hi-lo);
 const years=[];for(let y=new Date(start).getUTCFullYear()+(pick==='all'?0:1);y<=today.getUTCFullYear();y++)years.push(y);
 const ticks=years.map(y=>{const x=8+304*(Date.UTC(y,0,1)-start)/(end-start);return x>296?'':`<path d="M${x.toFixed(1)} 8V112" stroke="#EFEBE8"/><text x="${x.toFixed(1)}" y="126">${y}</text>`}).join('');
 const ring=t=>`<circle class="on" cx="${X(t).toFixed(1)}" cy="${Y(t).toFixed(1)}" r="5"/>`;
 const by=new Map();for(const t of L){const y='20'+t[0].slice(0,2),b=by.get(y)||[0,Infinity,0];by.set(y,[b[0]+1,Math.min(b[1],t[2]),Math.max(b[2],t[2])])}
 return `<figure class="dealSeries long">${head}
 <p class="longSay">${gap?`최근 거래는 ${since} 최고가보다 <b class="nb">${kr(gap)}원</b> 낮아요 <span class="nb">(${(gap/hi*100).toFixed(1)}%)</span>`:L.length>1?'최근 거래가 '+since+' 최고가예요':'이 기간에 거래가 한 건이에요'}</p>
 ${seriesPlot(L,start,end,P.find(([k])=>k===pick)[1])}
 <p class="longTap" role="status" data-hint></p>
 <dl class="longEnds"><div><dt>${since} 최고가</dt><dd>${histSay(top)}</dd></div>${gap?`<div><dt>최근 거래</dt><dd>${histSay(last)}</dd></div>`:''}</dl>
 ${by.size>1?`<details><summary>해마다 보기</summary><table><tbody>${[...by].reverse().map(([y,b])=>`<tr><th scope="row">${y}</th><td>${b[0].toLocaleString()}건</td><td><span class="nb">${kr(b[1])}</span>${b[2]>b[1]?' ~ <span class="nb">'+kr(b[2])+'</span>':''}</td></tr>`).join('')}</tbody></table></details>`:''}</figure>`
}
// 실거래 창과 단지 창이 같은 그래프를 쓴다. 한 번 이은 집은 다시 그릴 때 바로 보인다.
const LONG=new Map(),longKey=(id,ar)=>id+'|'+ar;
// 층별 거래는 한 해치만 모인 지역에서도 이 자료로 채운다. 그래프는 두 해가 모인 때만 바꾼다.
const FLOORS=new Map();
window.X_longRows=(id,ar)=>LONG.get(longKey(id,ar))?.all.rows;
window.X_floorsOf=(id,ar)=>{const h=FLOORS.get(longKey(id,ar));return h?window.X_floorList(h.a,ar,h.all.rows,h.from):''};
async function fillLong(id,ar){
 const h=byId(id),a=h?.a,u=a&&sizes(a).find(z=>z.ar===ar),key=longKey(id,ar),slot=()=>[...document.querySelectorAll('dialog[open] [data-long]')].filter(e=>e.dataset.long===key).at(-1);
 if(!u||h.ty!=='아파트'||!a.jb||!slot())return;
 try{
  const years=histYears(await histJSON('index'),a.sg);if(!years.length)return;
  const files=await Promise.all(years.map(async y=>[y,await histJSON(y+'/'+a.sg)])),box=slot();if(!box)return;
  const got={u,a,all:histDeals(files,a,u),from:years.at(-1)};FLOORS.set(key,got);
  if(years.length>1){LONG.set(key,got);drawLong(box);document.querySelectorAll('[data-vol]').forEach(e=>{if(e.dataset.vol===key)e.innerHTML=window.X_vol({...a,ar,tr:u.tr},got.all.rows)})}
  document.querySelectorAll('[data-floors]').forEach(e=>{if(e.dataset.floors===key&&!e.querySelector('details[open]')){const all=e.classList.contains('all');e.innerHTML=window.X_floorsOf(id,ar);if(all)e.querySelector('[data-flall]')?.remove()}})
 }catch{}
}
const longPick=()=>{try{return localStorage.getItem('hc-long')||'all'}catch{return 'all'}};
const longHTML=({u,a,all,from})=>longSeries(u,a,all,from,longPick());
const drawLong=box=>{box.innerHTML=longHTML(LONG.get(box.dataset.long))};
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-long-pick]'),box=e.target.closest?.('[data-long]');if(!box)return;
 if(b){if(!LONG.has(box.dataset.long))return;try{localStorage.setItem('hc-long',b.dataset.longPick)}catch{}drawLong(box);box.querySelector(`[data-long-pick="${b.dataset.longPick}"]`)?.focus({preventScroll:true});return}
 const svg=e.target.closest('svg');if(!svg)return;
 let best=null,near=28;
 for(const c of svg.querySelectorAll('[data-i]')){const q=c.getBoundingClientRect(),d=Math.hypot(q.x+q.width/2-e.clientX,q.y+q.height/2-e.clientY);if(d<near){near=d;best=c}}
 if(!best)return;
 const mark=svg.querySelector('.pick'),say=box.querySelector('.longTap');if(!mark||!say)return;
 mark.setAttribute('cx',best.getAttribute('cx'));mark.setAttribute('cy',best.getAttribute('cy'));mark.removeAttribute('hidden');
 say.innerHTML=best.dataset.say||'';
});
function dealSeries(u,a,plain=yearSeries(u,a)){
 const key=longKey(a.id,u.ar),had=LONG.get(key);
 if(!had)setTimeout(()=>fillLong(a.id,u.ar),0);
 return '<div data-long="'+esc(key)+'">'+(had?longHTML(had):plain+(u.tr.length?'<p class="nt late">'+window.X_late30+'</p>':''))+'</div>'
}
// 비교하는 집들의 신고 거래를 한 그림에 점으로만 놓는다. 선이나 평균은 그리지 않는다. 모든 집의 자료가 있는 기간만 보인다.
const overMark=(k,x,y,s=3)=>k===0?`<circle cx="${x}" cy="${y}" r="${s}"/>`:k===1?`<rect x="${(x-s*.88).toFixed(1)}" y="${(y-s*.88).toFixed(1)}" width="${(s*1.76).toFixed(1)}" height="${(s*1.76).toFixed(1)}"/>`:`<path d="M${x} ${(y-s*1.2).toFixed(1)}l${(s*1.15).toFixed(1)} ${(s*2).toFixed(1)}h${(-s*2.3).toFixed(1)}z"/>`;
const OVER=new Map();
function overHTML(O){
 const today=new Date(Date.now()+32400000),end=Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()),long=O.all.every(Boolean),from=long?Math.max(...O.all.map(x=>x.from)):0;
 const P=long?[['1','1년'],...(from<today.getUTCFullYear()-3?[['3','3년']]:[]),['all',from+'년부터']]:[['1','1년']];let pick=longPick();if(!P.some(([k])=>k===pick))pick=long?'all':'1';
 const start=pick==='all'?Date.UTC(from,0,1):Date.UTC(today.getUTCFullYear()-(+pick),today.getUTCMonth(),today.getUTCDate());
 const Q=O.A.map((a,k)=>{const F=window.X_floorPick(a);return (long?O.all[k].all.rows:a.tr||[]).filter(t=>t[2]>0&&histDay(t[0])>=start&&!t[3]&&(!F.min||Number(t[1])>F.min)&&(!F.cut||Number(t[1])<F.cut))}),L=Q.flat(),F=window.X_floorPick(O.A[0]);
 const tabs=P.length>1?`<div class="longPick" role="group" aria-label="기간">${P.map(([k,t])=>`<button type="button" data-over-pick="${k}" aria-pressed="${k===pick}">${t}</button>`).join('')}</div>`:'';
 const key=`<ul class="overKey">${O.A.map((a,k)=>`<li><svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" fill="${O.C[k]}">${overMark(k,7,7,4.6)}</svg><span><b>${esc(a.n)}</b><small>전용 ${E.arT(a.ar)} · ${Q[k].length?'거래 '+Q[k].length.toLocaleString()+'건':'이 기간 거래 없음'}</small></span></li>`).join('')}</ul>`;
 if(!L.length)return tabs+key;
 const V=L.map(t=>t[2]),hi0=Math.max(...V),lo0=Math.min(...V),step=[2500,5000,10000,20000,50000,100000,200000].find(x=>(hi0-lo0)/x<=4)||500000,lo=Math.floor(lo0/step)*step,hi=Math.max(lo+step,Math.ceil(hi0/step)*step);
 const X=t=>+(56+256*(histDay(t[0])-start)/(end-start||1)).toFixed(1),Y=v=>+(10+140*(hi-v)/(hi-lo)).toFixed(1),grid=[];
 for(let v=lo;v<=hi;v+=step)grid.push(`<path d="M52 ${Y(v)}H316" stroke="#EFEBE8"/><text x="46" y="${Y(v)+4}" text-anchor="end">${v>=10000?+(v/10000).toFixed(2)+'억':v?v.toLocaleString()+'만':0}</text>`);
 const years=[];for(let y=new Date(start).getUTCFullYear()+(pick==='all'?0:1);y<=today.getUTCFullYear();y++)years.push(y);
 const ticks=years.map(y=>{const x=56+256*(Date.UTC(y,0,1)-start)/(end-start);return x>296?'':`<text x="${x.toFixed(1)}" y="168">${y}</text>`}).join('');
 const r=L.length>150?2.2:3,by=new Map();Q.forEach((T,k)=>{for(const t of T){const y='20'+t[0].slice(0,2),b=by.get(y)||O.A.map(()=>null),c=b[k];b[k]=c?[Math.min(c[0],t[2]),Math.max(c[1],t[2]),c[2]+1]:[t[2],t[2],1];by.set(y,b)}});
 return `${tabs}${key}<svg class="overPlot" viewBox="0 0 320 174" role="img" aria-label="${esc(O.A.map((a,k)=>a.n+' 거래 '+Q[k].length+'건').join(', '))}">${grid.join('')}${ticks}${Q.map((T,k)=>`<g fill="${O.C[k]}" stroke="#fff" stroke-width=".6">${T.map(t=>`<g data-i data-x="${X(t)}" data-y="${Y(t[2])}" data-say="${esc('<b>'+esc(O.A[k].n)+'</b> '+histSay(t))}">${overMark(k,X(t),Y(t[2]),r)}</g>`).join('')}</g>`).join('')}<circle class="pick" r="6.5" hidden/></svg>
 <p class="longTap" role="status"></p>
 <details class="overTable"><summary>해마다 보기</summary><div class="vsScroll" tabindex="0" role="region" aria-label="해마다 거래 가격"><table class="vst"><thead><tr><th></th>${O.A.map(a=>`<th>${esc(a.n)}</th>`).join('')}</tr></thead><tbody>${[...by].sort((p,q)=>q[0]-p[0]).map(([y,b])=>`<tr><th>${y}${pick!=='all'&&+y===new Date(start).getUTCFullYear()?'<small>'+(new Date(start).getUTCMonth()+1)+'월 '+new Date(start).getUTCDate()+'일부터</small>':''}</th>${b.map(c=>`<td>${c?'<span class="nb">'+kr(c[0])+'</span>'+(c[1]>c[0]?' ~ <span class="nb">'+kr(c[1])+'</span>':'')+'<small>'+c[2].toLocaleString()+'건</small>':'-'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>
 <p class="nt">점 하나가 신고된 거래 한 건이에요. ${F.min||F.cut?F.name+'만 넣고 ':''}직거래와 취소된 거래는 뺐어요.${O.done&&!long?' 여러 해 자료가 모두 모이지 않은 집이 있어 최근 1년만 보여요.':''}${!long&&O.A.some(a=>window.X_saleCut(a,a.ar,a.tr||[]))?' 거래가 많은 집은 최근 거래만 담겨 있어요.':''} ${window.X_late30} 출처: 국토교통부 실거래가</p>`
}
async function fillOver(key){
 const O=OVER.get(key);if(!O||O.busy||O.done)return;O.busy=true;
 O.all=await Promise.all(O.A.map(async a=>{
  try{
   const k=longKey(a.id,a.ar);if(LONG.has(k))return LONG.get(k);
   const h=byId(a.id),o=h?.a||a,u=sizes(o).find(z=>z.ar===a.ar);if(!u||!o.jb||(h&&h.ty!=='아파트')||a.kind==='villa')return null;
   const years=histYears(await histJSON('index'),o.sg);if(years.length<2)return null;
   const files=await Promise.all(years.map(async y=>[y,await histJSON(y+'/'+o.sg)]));
   const v={u,a:o,all:histDeals(files,o,u),from:years.at(-1)};LONG.set(k,v);return v
  }catch{return null}
 }));O.busy=false;O.done=true;
 for(const box of document.querySelectorAll('[data-over]'))if(box.dataset.over===key)box.innerHTML=overHTML(O)
}
window.X_overlay=(A,C)=>{
 if(A.length<2||!A.some(a=>a.tr?.length))return '';
 const key=A.map(a=>longKey(a.id,a.ar)).join(';')+JSON.stringify(window.X_floorPick(A[0]));
 if(!OVER.has(key))OVER.set(key,{A,C,all:A.map(()=>null)});
 const O=OVER.get(key);if(!O.done)setTimeout(()=>fillOver(key),0);
 return '<h3 class="h3b">실거래 흐름 겹쳐 보기</h3><div class="overBox" data-over="'+esc(key)+'">'+overHTML(O)+'</div>'
};
document.addEventListener('click',e=>{
 const box=e.target.closest?.('[data-over]');if(!box)return;const O=OVER.get(box.dataset.over),b=e.target.closest('[data-over-pick]');
 if(b&&O){try{localStorage.setItem('hc-long',b.dataset.overPick)}catch{}const v=b.dataset.overPick;box.innerHTML=overHTML(O);box.querySelector(`[data-over-pick="${v}"]`)?.focus({preventScroll:true});return}
 const svg=e.target.closest('.overPlot');if(!svg)return;
 let best=null,near=28;for(const c of svg.querySelectorAll('[data-i]')){const q=c.getBoundingClientRect(),d=Math.hypot(q.x+q.width/2-e.clientX,q.y+q.height/2-e.clientY);if(d<near){near=d;best=c}}
 if(!best)return;const m=svg.querySelector('.pick');m.setAttribute('cx',best.dataset.x);m.setAttribute('cy',best.dataset.y);m.removeAttribute('hidden');box.querySelector('.longTap').innerHTML=best.dataset.say
});
// 값 바로 아래의 작은 그림. 흐름 창과 같은 거래만 쓰고, 점은 신고된 한 건이다. 여섯 건보다 적으면 그림 없이 건수와 값의 폭만 적는다(거래는 아래 표에 다 있다). 두 건보다 적으면 그리지 않는다. 누르면 흐름 창을 편다.
window.X_mini=(a,ar)=>{
 const F=window.X_floorPick(a),t0=new Date(Date.now()+32400000),end=Date.UTC(t0.getUTCFullYear(),t0.getUTCMonth(),t0.getUTCDate()),start=Date.UTC(t0.getUTCFullYear()-1,t0.getUTCMonth(),t0.getUTCDate());
 const L=(a.tr||[]).filter(t=>/^\d\d\.\d\d\.\d\d$/.test(String(t[0]))&&+t[2]>0&&!t[3]&&histDay(t[0])>=start&&histDay(t[0])<=end&&(!F.min||Number(t[1])>F.min)&&(!F.cut||Number(t[1])<F.cut)).sort((x,y)=>histDay(x[0])-histDay(y[0])||x[2]-y[2]);
 if(L.length<2)return '';
 const V=L.map(t=>+t[2]),lo=Math.min(...V),hi=Math.max(...V),at=histDay(L[0][0]),X=t=>(6+308*(histDay(t[0])-at)/(end-at||1)).toFixed(1),Y=t=>(hi===lo?26:8+36*(hi-t[2])/(hi-lo)).toFixed(1),z=L.at(-1),d0=String(L[0][0]),day=(+d0.slice(0,2)===t0.getUTCFullYear()%100?'':'20'+d0.slice(0,2)+'년 ')+ +d0.slice(3,5)+'월';
 return `<button type="button" class="miniPlot" data-mini aria-label="실거래 흐름 보기"><span><b class="nb">${day}부터 ${L.length.toLocaleString()}건</b><i>${hi===lo?kr(lo):kr(lo)+' ~ '+kr(hi)}</i><u>흐름</u></span>${L.length<6?'':`<svg viewBox="0 0 320 52" aria-hidden="true"><path d="M6 50H314" class="ax"/><polyline points="${L.map(t=>X(t)+','+Y(t)).join(' ')}"/>${L.length>60?'':L.map(t=>`<circle cx="${X(t)}" cy="${Y(t)}" r="2.6"/>`).join('')}<circle class="on" cx="${X(z)}" cy="${Y(z)}" r="5"/></svg><span class="when"><i>${day}</i><i>오늘</i></span>`}</button>`
};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-mini]'),d=b?.closest('dialog');if(!d)return;const go=()=>{const f=d.querySelector('details[data-k="sf-series"]');if(!f)return false;window.X_unfold(f.firstElementChild);f.scrollIntoView({block:'start'});f.querySelector('summary')?.focus({preventScroll:true});return true};if(!go()){d.querySelector('[data-sht=price]')?.click();go()}});
window.X_series=(a,plain)=>dealSeries({ar:a.ar,tr:a.tr||[]},a,plain);
function yearSeries(u,a){
 const cut=window.X_saleCut(a,u.ar,u.tr),st=window.X_yearStat(a,u.ar),F=window.X_floorPick(a);
 const today=new Date(Date.now()+32400000),end=Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate());
 const all=(u.tr||[]).filter(t=>/^\d{2}\.\d{1,2}\.\d{1,2}$/.test(String(t[0]))&&+t[2]>0&&Number.isFinite(+t[2])&&histDay(t[0])<=end);
 const L=all.filter(t=>!t[3]&&(!F.min||Number(t[1])>F.min)&&(!F.cut||Number(t[1])<F.cut));
 const first=L.length?Math.min(...L.map(t=>histDay(t[0]))):end,start=Math.min(first,Date.UTC(today.getUTCFullYear()-1,today.getUTCMonth(),today.getUTCDate()));
 const head=`<figcaption><span class="srOnly">실거래 흐름</span><small>${L.length.toLocaleString()}건 · 전용 ${E.arT(u.ar)}</small></figcaption>`;
 if(!L.length)return `<figure class="dealSeries long">${head}${seriesPlot([],start,end,'')}<p class="longTap">거래가 없는 까닭${noneQ()}</p></figure>`;
 const top=L.reduce((m,t)=>t[2]>=m[2]?t:m),S=L.slice().sort((x,y)=>histDay(x[0])-histDay(y[0])),day=S.at(-1)[0],last=L.filter(t=>t[0]===day).reduce((m,t)=>t[2]>m[2]?t:m),gap=top[2]-last[2];
 return `<figure class="dealSeries long">${head}
 <p class="longSay">${L.length===1?'':gap?`최근 거래는 이 기간 최고가보다 <b class="nb">${kr(gap)}원</b> 낮아요 <span class="nb">(${(gap/top[2]*100).toFixed(1)}%)</span>`:'최근 거래가 이 기간 최고가예요'}</p>
 ${seriesPlot(L,start,end,cut?'최근':'담긴 기간')}
 <p class="longTap" role="status" data-hint></p>
 <dl class="longEnds">${L.length>1?`<div><dt>이 기간 최고가</dt><dd>${histSay(top)}</dd></div>`:''}${gap||L.length===1?`<div><dt>최근 거래</dt><dd>${histSay(last)}</dd></div>`:''}</dl>
 ${st?`<p class="nt">1년 동안 ${st.n.toLocaleString()}건 · ${kr(st.lo)} ~ ${kr(st.hi)}</p>`:''}
 <p class="nt">국토교통부 신고 자료예요. ${F.min||F.cut?F.name+'만 넣고 ':''}직거래는 뺐어요.${cut?' 거래가 많은 집은 최근 거래만 담겨 있어요.':''}</p></figure>`
}
async function drawDealLocation(id,ar){
 const a=byId(id)?.a,box=dlg.querySelector('.dealMap');
 if(!box||!a||!E.mapPoint(a.ll)||!a.exact||!window.kakao?.maps?.Map&&!window.KAKAO_JS_KEY)return;
 const point=[...a.ll];
 try{
  if(!window.kakao?.maps?.Map)await E.loadMap();
  if(!box.isConnected||!dlg.open||DCUR?.id!==id||Number(DCUR.ar)!==Number(ar)||String(a.ll)!==String(point))return;
  const k=window.kakao.maps,canvas=document.createElement('div'),center=new k.LatLng(...point);
  canvas.className='dealThumb';canvas.setAttribute('aria-hidden','true');box.prepend(canvas);
  const map=new k.Map(canvas,{center,level:4,draggable:PINCH(),scrollwheel:PINCH(),disableDoubleClickZoom:true});window.X_dblMap?.(map,canvas);map.addControl(new k.ZoomControl(),k.ControlPosition.RIGHT);
  const dot=document.createElement('i');dot.className='dealDot';
  new k.CustomOverlay({map,position:center,content:dot,xAnchor:.5,yAnchor:.5});
  box.querySelector('span').textContent='카카오맵 ↗'
 }catch{box.querySelector('.dealThumb')?.remove()}
}

// 단지에서 가까운 순서로 중개사무소를 보여 준다. 카카오 장소 자료를 그때그때 읽고 저장하지 않는다.
async function drawBrokers(id){
 const a=byId(id)?.a,box=dlg.querySelector('.nearBrokers');
 if(!box||!a||!E.mapPoint(a.ll))return;
 const body=box.querySelector('div'),live=()=>box.isConnected&&dlg.open&&DCUR?.id===id;
 const fail=text=>{if(!live())return;body.innerHTML='<p class="nt" role="status">'+text+'</p><button type="button" class="goRide">다시 찾기</button>';body.querySelector('button').onclick=()=>{body.innerHTML='<p class="nt" role="status">가까운 부동산을 찾고 있어요.</p>';drawBrokers(id)}};
 try{
  await Promise.race([E.loadMap(),new Promise((_,no)=>setTimeout(no,8000))]);
  if(!live())return;
  const k=window.kakao.maps,places=new k.services.Places(),center=new k.LatLng(...a.ll),S=k.services.Status;
  const page=(radius,n)=>new Promise((ok,no)=>places.categorySearch('AG2',(d,s)=>s===S.OK?ok(d):s===S.ZERO_RESULT?ok([]):no(Error('search')),{location:center,radius,sort:k.services.SortBy.DISTANCE,page:n}));
  let radius=1000,rows=await page(radius,1);
  if(!rows.length){radius=3000;rows=await page(radius,1)}
  if(!live())return;
  rows=rows.filter(x=>/중개/.test(x.category_name||'')).sort((x,y)=>x.distance-y.distance);
  if(!rows.length){body.innerHTML='<p class="nt" role="status">반경 3km 안에 등록된 부동산을 찾지 못했어요.</p>';return}
  let count=5;
  const draw=()=>{
   body.innerHTML=rows.slice(0,count).map(x=>{
    const tel=/^[0-9-]{8,14}$/.test(x.phone||'')?x.phone:'',url=/^https?:\/\/place\.map\.kakao\.com\/\d+$/.test(x.place_url||'')?x.place_url.replace('http:','https:'):'';
    return '<article><b>'+esc(x.place_name)+'</b><small>'+(Number(x.distance)>=0?window.X_road.crow(0,0,Number(x.distance)/1000)+' · ':'')+esc(x.road_address_name||x.address_name||'주소 확인 안 됨')+'</small><p>'+(tel?'<a class="call" href="tel:'+tel.replace(/-/g,'')+'">'+esc(tel)+'</a>':'<span>공개된 전화번호 없음</span>')+(url?'<a href="'+url+'" target="_blank" rel="noopener noreferrer">카카오맵 ↗</a>':'')+(+x.y&&+x.x?window.X_road.link(a.n,a.ll,x.place_name,[+x.y,+x.x],'walk','길찾기'):'')+'</p></article>'
   }).join('')+(rows.length>count?'<button type="button" class="goRide">더 보기 · '+(rows.length-count)+'곳</button>':'')+
   '<p class="nt">'+(a.spot===2?'단지의 대략 위치에서':'단지에서')+' 직선거리로 가까운 곳부터예요. 실제 걷는 길은 더 길 수 있으니 길찾기로 확인하세요. 광고 순서가 아니에요. 카카오맵에 공개된 사무소 번호예요.</p>';
   const more=body.querySelector('button');if(more)more.onclick=()=>{count=rows.length;draw()}
  };
  draw()
 }catch{fail('가까운 부동산을 불러오지 못했어요.')}
}

// 고른 집 둘레의 역, 상권, 장보기, 학교, 공원을 실제 위치로 찾아 걷는 순서를 만든다.
// 분위기나 평판은 지어내지 않고 가서 확인할 질문으로 둔다.
const COURSE={
 station:['역',['단지까지 언덕이나 계단이 있나요?','밤에도 길이 밝은가요?']],
 bus:['버스정류장',['타려는 버스가 자주 오나요?','밤에도 길이 밝은가요?']],
 shops:['상권',['밤늦게 시끄럽지 않나요?','빈 가게가 많지 않나요?']],
 market:['장보기',['짐을 들고 걸을 만한가요?']],
 school:['학교',['아이 혼자 건널 만한 길인가요?']],
 park:['공원',['저녁에 산책하기 편한가요?']],
 home:['단지',['주차 자리가 남아 있나요?','차 소리나 냄새가 나나요?','낮에 햇빛이 드나요?','복도와 분리수거장이 깨끗한가요?']]
};
const flatM=(p,q)=>{const k=Math.PI/180,x=(q[1]-p[1])*k*Math.cos((p[0]+q[0])/2*k),y=(q[0]-p[0])*k;return Math.round(Math.hypot(x,y)*6371000)};
function courseOrder(spots,home){
 const rest=spots.slice(),first=(i=>i>=0?i:rest.findIndex(s=>s.kind==='bus'))(rest.findIndex(s=>s.kind==='station')),out=[];
 // 역이 없으면 가까운 버스정류장에서, 그것도 없으면 단지에서 가장 먼 곳부터 돌아 단지에서 끝낸다.
 let at=first>=0?first:rest.reduce((m,s,i)=>flatM(s.ll,home.ll)>flatM(rest[m].ll,home.ll)?i:m,0);
 while(rest.length){const [now]=rest.splice(at,1);out.push(now);at=rest.reduce((m,s,i)=>flatM(now.ll,s.ll)<flatM(now.ll,rest[m].ll)?i:m,0)}
 return [...out,home]
}
function densest(list){
 const at=list.map(x=>[+x.y,+x.x]),n=at.map(p=>at.filter(q=>flatM(p,q)<=120).length),i=n.indexOf(Math.max(...n));
 return i<0?null:{...list[i],near:n[i]}
}
async function drawCourse(id){
 const a=byId(id)?.a,box=dlg.querySelector('.homeCourse');
 if(!box||!a||!E.mapPoint(a.ll))return;
 const body=box.querySelector('div'),live=()=>box.isConnected&&dlg.open&&DCUR?.id===id;
 body.innerHTML='<p class="nt" role="status">집 주변을 찾아 순서를 짜고 있어요.</p>';
 try{
  await Promise.race([E.loadMap(),new Promise((_,no)=>setTimeout(no,8000))]);
  const k=window.kakao.maps,places=new k.services.Places(),S=k.services.Status,center=new k.LatLng(...a.ll);
  const ask=(how,what,radius)=>new Promise((ok,no)=>places[how](what,(d,s)=>s===S.OK?ok(d):s===S.ZERO_RESULT?ok([]):no(Error('search')),{location:center,radius,sort:k.services.SortBy.DISTANCE}));
  const got=await Promise.allSettled([ask('categorySearch','SW8',1500),ask('categorySearch','FD6',700),ask('categorySearch','CE7',700),ask('categorySearch','MT1',1000),ask('categorySearch','SC4',1000),ask('keywordSearch','공원',1000)]);
  if(!live())return;
  if(got.every(g=>g.status==='rejected'))throw Error('search');
  const missed=got.some(g=>g.status==='rejected'),[sub,eat,cafe,mart,school,green]=got.map(g=>g.value||[]);
  const food=[...eat,...cafe],busy=food.length>=3?densest(food):null,kid=school.find(x=>/초등학교/.test(x.category_name)),park=green.find(x=>/^여행 > 공원/.test(x.category_name));
  // 역이 없는 집은 가장 가까운 버스정류장(공공 자료, 500m 안)에서 출발한다. 2초 안에 자료가 오지 않으면 전처럼 가장 먼 곳부터 돈다.
  const stop=sub[0]||!window.X_busNear?null:await Promise.race([window.X_busNear(a),new Promise(z=>setTimeout(()=>z(null),2000))]).catch(()=>null);
  if(!live())return;
  // 상권은 가게 한 곳이 아니라 가게가 모인 자리다. 이름은 자리의 뜻으로 적고, 어느 가게 근처인지는 아래 줄에 둔다.
  const spots=[['station',sub[0]],['bus',stop&&{y:stop.ll[0],x:stop.ll[1],place_name:stop.name}],['shops',busy],['market',mart[0]],['school',kid],['park',park]].filter(x=>x[1]).map(([kind,x])=>({kind,ll:[+x.y,+x.x],
   name:kind==='shops'?'음식점·카페가 모인 곳':x.place_name,at:kind==='shops'?x.place_name+' 근처':'',
   noteH:kind==='shops'?'<span class="nb">'+esc(x.place_name)+' 근처,</span> <span class="nb">가까운 '+food.length+'곳 중</span> <span class="nb">가장 모인 자리</span>':'',
   note:kind==='shops'?'':kind==='bus'?'집에서 '+window.X_road.crow(a.ll,[+x.y,+x.x]):x.category_name.split(' > ').at(-1)}));
  const home={kind:'home',ll:a.ll,name:a.n,note:a.yr?String(a.yr).replace(/년\s*$/,'')+'년 준공':''};
  if(!spots.length){body.innerHTML='<p class="nt" role="status">'+(missed?'주변 정보를 다 불러오지 못했어요.':'걸어갈 거리에서 역, 상권, 마트, 초등학교, 공원을 찾지 못했어요.')+'</p>';return}
  const stops=courseOrder(spots,home),safe=n=>encodeURIComponent(n.replace(/[,/]/g,' ')),done=E.store.get('hc-course',{})[id]||{};
  const walk='https://map.kakao.com/link/by/walk/'+stops.map(s=>safe(s.at||s.name)+','+s.ll.join(',')).join('/');
  const lost=['station','shops','market','school','park'].filter(x=>!spots.some(s=>s.kind===x)).map(x=>COURSE[x][0]);
  body.innerHTML='<ol>'+stops.map((s,i)=>'<li data-kind="'+s.kind+'"><i aria-hidden="true">'+(i+1)+'</i><div><small>'+COURSE[s.kind][0]+(i?' · 앞 장소에서 '+window.X_road.crow(stops[i-1].ll,s.ll):' · 출발')+'</small><b>'+esc(s.name)+'</b>'+(s.noteH?'<span>'+s.noteH+'</span>':s.note?'<span>'+esc(s.note)+'</span>':'')+
   COURSE[s.kind][1].map((q,j)=>'<label><input type="checkbox" data-walk="'+s.kind+j+'"'+(done[s.kind+j]?' checked':'')+'>'+q+'</label>').join('')+'</div></li>').join('')+'</ol>'+
   '<a class="walk" href="'+esc(walk)+'" target="_blank" rel="noopener noreferrer">카카오맵 길찾기로 걷는 시간 확인 ↗</a>'+
   '<p class="nt">'+(missed?'일부 장소는 불러오지 못했어요. ':'')+(lost.length&&!missed?'가까이에서 못 찾은 것: '+lost.join('·')+'. ':'')+'장소 사이는 직선거리이고 실제 걷는 길은 더 길 수 있어요. 장소는 카카오맵 검색 기준이고, 학교는 배정 학교가 아닐 수 있어요. 체크는 이 휴대폰에만 남아요.</p>'+
   '<a class="bus" href="https://map.kakao.com/link/map/'+safe(a.n)+','+a.ll.join(',')+'" target="_blank" rel="noopener noreferrer">버스 정류장은 지도에서 확인 ↗</a>';
  body.onchange=e=>{const key=e.target.dataset?.walk;if(!key)return;const all=E.store.get('hc-course',{}),mine={...all[id]};if(e.target.checked)mine[key]=1;else delete mine[key];E.store.set('hc-course',{...all,[id]:mine})}
 }catch{
  if(!live())return;
  body.innerHTML='<p class="nt" role="status">집 주변을 불러오지 못했어요.</p><button type="button" class="goRide" data-course="'+esc(id)+'">다시 짜기</button>'
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-course],[data-walkto]');if(!b)return;
 if(b.dataset.course)return void drawCourse(b.dataset.course);
 const id=b.dataset.fdeal;let left=30;
 const wait=setInterval(()=>{
  const box=dlg.open&&DCUR?.id===id?dlg.querySelector('.homeCourse'):null;
  if(box||!--left)clearInterval(wait);
  if(box){window.X_unfold?.(box);box.scrollIntoView();drawCourse(id)}
 },100)
});

// 같은 종류, 비슷한 면적의 가까운 단지를 거리순으로 나란히 둔다. 평균을 내지 않고 단지마다 최근 거래 한 건을 그대로 보인다.
let NBACK=null;
const NEARM=1000,NEARAR=5;
function nearSales(a,ar){
  if(!E.mapPoint(a.ll)||!(ar>0))return [];
  const now=new Date(Date.now()+32400000),from=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-6,now.getUTCDate())).toISOString().slice(2,10).replace(/-/g,'.'),me=byId(a.id),ty=me?.ty||a.ty||'아파트',out=[];
  for(const h of homes()){
    const b=h.a;if(b.id===a.id||h.ty!==ty||!Array.isArray(b.ll)||Math.abs(b.ll[0]-a.ll[0])>.012||Math.abs(b.ll[1]-a.ll[1])>.015||a.identity&&a.identity===b.identity)continue;
    const m=flatM(a.ll,b.ll);if(m>NEARM)continue;
    let best=null;
    for(const z of sizes(b)){const g=Math.abs(z.ar-ar);if(g>NEARAR)continue;const s=z.tr.filter(x=>!x[3]&&Number(x[1])>2&&/^\d\d\.\d\d\.\d\d$/.test(x[0])&&x[0]>=from).at(-1);if(s&&(!best||g<best.g))best={g,ar:z.ar,s}}
    if(best)out.push({id:b.id,n:window.hcComplex(b)?.alias[0]||b.n,yr:b.yr,m,ll:b.ll,ar:best.ar,s:best.s})
  }
  const far=x=>a.yr&&x.yr&&Math.abs(x.yr-a.yr)<=10?0:1;
  return out.sort((p,q)=>far(p)-far(q)||p.m-q.m||p.id.localeCompare(q.id))
}
// 위치를 모르면 거리를 잴 수 없으니 같은 동에서 팔린 비슷한 면적을 최근 계약일 순으로 보인다.
function dongSales(a,ar){
  if(E.mapPoint(a.ll)||!(ar>0)||!a.sg)return [];
  const now=new Date(Date.now()+32400000),from=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-6,now.getUTCDate())).toISOString().slice(2,10).replace(/-/g,'.'),ty=byId(a.id)?.ty||a.ty||'아파트',out=[];
  for(const h of homes()){
    const b=h.a;if(b.id===a.id||h.ty!==ty||b.sg!==a.sg||b.rg!==a.rg||a.identity&&a.identity===b.identity)continue;
    let best=null;
    for(const z of sizes(b)){const g=Math.abs(z.ar-ar);if(g>NEARAR)continue;const s=z.tr.filter(x=>!x[3]&&Number(x[1])>2&&/^\d\d\.\d\d\.\d\d$/.test(x[0])&&x[0]>=from).at(-1);if(s&&(!best||g<best.g))best={g,ar:z.ar,s}}
    if(best)out.push({id:b.id,n:window.hcComplex(b)?.alias[0]||b.n,yr:b.yr,m:null,ar:best.ar,s:best.s})
  }
  return out.sort((p,q)=>p.s[0]<q.s[0]?1:p.s[0]>q.s[0]?-1:p.id.localeCompare(q.id))
}
// 가까이에 비교할 집이 없으면 같은 시군구에서 지은 해가 비슷한 집을 최근 계약일 순으로 보인다.
function wideSales(a,ar){
  const sg=a.sg||byId(a.id)?.a.sg;if(!sg||!(ar>0))return [];
  const now=new Date(Date.now()+32400000),from=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-6,now.getUTCDate())).toISOString().slice(2,10).replace(/-/g,'.'),ty=byId(a.id)?.ty||a.ty||'아파트',out=[];
  for(const h of homes()){
    const b=h.a;if(b.id===a.id||h.ty!==ty||b.sg!==sg||a.identity&&a.identity===b.identity)continue;
    let best=null;
    for(const z of sizes(b)){const g=Math.abs(z.ar-ar);if(g>NEARAR)continue;const s=z.tr.filter(x=>!x[3]&&Number(x[1])>2&&/^\d\d\.\d\d\.\d\d$/.test(x[0])&&x[0]>=from).at(-1);if(s&&(!best||g<best.g))best={g,ar:z.ar,s}}
    if(best)out.push({id:b.id,n:window.hcComplex(b)?.alias[0]||b.n,yr:b.yr,m:null,rg:String(b.rg||'').split(' ').at(-1),ar:best.ar,s:best.s})
  }
  const far=x=>a.yr&&x.yr&&Math.abs(parseInt(x.yr)-parseInt(a.yr))<=10?0:1;
  return out.sort((p,q)=>far(p)-far(q)||(p.s[0]<q.s[0]?1:p.s[0]>q.s[0]?-1:p.id.localeCompare(q.id))).slice(0,8)
}
// 예산을 넘는 집 아래에 예산 안에서 가장 가까운 집을 잇는다. 둘레 지역 자료가 다 와 있을 때만 "가까운 순"이라고 말한다.
const FITKM=40,FITAR=25;let nearFit={key:'',L:[]};
function fitNear(a){
  const cap=E.cap(),ar=+(a.ar||0);if(!cap||!ar||!E.mapPoint(a.ll)||!E.NAT)return [];
  const key=JSON.stringify([a.id,ar,E.fitKey(),files().filter(x=>E.natHas(x.f)).length]);if(nearFit.key===key)return nearFit.L;
  const far=files().filter(({sd})=>Object.values(E.NAT.d[sd].sg).some(g=>flatM(a.ll,[g[2],g[3]])<=FITKM*1000));
  const out=[];
  if(far.every(x=>E.natHas(x.f))){
    const now=new Date(Date.now()+32400000),from=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-6,now.getUTCDate())).toISOString().slice(2,10).replace(/-/g,'.'),ty=byId(a.id)?.ty||a.ty||'아파트';
    const L=homes().filter(h=>h.a.id!==a.id&&h.ty===ty&&(ty!=='아파트'||h.a.hh>100)&&Array.isArray(h.a.ll)).map(h=>[flatM(a.ll,h.a.ll),h]).filter(x=>x[0]<=FITKM*1000).sort((p,q)=>p[0]-q[0]);
    for(const [m,{a:b}] of L){
      const Z=sizes(b).filter(z=>Math.abs(z.ar-ar)<=FITAR).sort((p,q)=>Math.abs(p.ar-ar)-Math.abs(q.ar-ar));
      for(const z of Z){
        const s=z.tr.filter(x=>!x[3]&&Number(x[1])>2&&/^\d\d\.\d\d\.\d\d$/.test(x[0])&&x[0]>=from).at(-1);
        if(!s||s[2]>cap*1.1||!E.fits({...b,ar:z.ar,tr:z.tr}))continue;
        out.push({id:b.id,n:window.hcComplex(b)?.alias[0]||b.n,rg:b.rg,yr:b.yr,hh:b.hh,ll:b.ll,ar:z.ar,s});break
      }
      if(out.length===3)break
    }
  }
  nearFit={key,L:out};return out
}
window.X_fitNear=a=>{
  const L=fitNear(a);if(!L.length)return '';
  return `<section class="nearSales fitNear"><h3>예산 내에서 가까운 집</h3>${L.map(x=>`<button type="button" data-near="${esc(x.id)}" data-near-ar="${x.ar}"><span><b>${esc(x.n)}</b><small>${esc(x.rg||'')}</small><small>${window.X_road.tag(a.n,a.ll,x.n,x.ll,false)}</small><small><i>전용 ${E.arT(x.ar)}</i>${x.yr?' · <i>'+esc(String(x.yr).replace(/년\s*$/,''))+'년</i>':''}</small></span><span><strong>${kr(x.s[2])}</strong><small>${day4(x.s[0])} · ${fl(x.s[1])}</small></span></button>${window.X_road.link(a.n,a.ll,x.n,x.ll)}`).join('')}<p class="nt">${byId(a.id)?.ty==='빌라'||a.ty==='빌라'?'':'100세대가 넘는 단지 가운데 '}<i>전용면적 ${FITAR}㎡</i> 차이까지, 최근 6개월 안에 팔린 값이에요. <i>국토교통부 · ${esc(E.NAT?.upd||'기준일 확인 안 됨')}</i></p></section>`
};
const nearPick=tr=>tr.filter(x=>!x[3]&&Number(x[1])>2).at(-1)||tr.at(-1);
// 같은 단지에서 전용면적이 거의 같은 다른 크기. 층이 낮은 거래뿐이면 그 거래를 층과 함께 그대로 보인다.
const sameHome=(a,ar)=>sizes(a).filter(z=>z.ar!==ar&&Math.abs(z.ar-ar)<=NEARAR).map(z=>({id:a.id,ar:z.ar,s:nearPick(z.tr)})).filter(x=>x.s).sort((p,q)=>Math.abs(p.ar-ar)-Math.abs(q.ar-ar)||p.ar-q.ar).slice(0,3);
window.X_near=(a,ar,tr)=>{
  const placed=E.mapPoint(a.ll),L=placed?nearSales(a,+ar):dongSales(a,+ar),S=sameHome(byId(a.id)?.a||a,+ar),dong=String(a.rg||'').split(' ').at(-1),W=L.length?[]:wideSales(a,+ar),gu=String(a.rg||'').split(' ').slice(1,-1).join(' ')||'같은 시군구';if(!(+ar>0))return '';
  const row=x=>`<button type="button" data-near="${esc(x.id)}" data-near-ar="${x.ar}"><span>${x.n?`<b>${esc(x.n)}</b><small>${x.rg?esc(x.rg)+' · ':''}${x.m!=null?window.X_road.crow(0,0,x.m/1000)+' · ':''}${x.yr?''+esc(String(x.yr).replace(/년\s*$/,''))+'년 · ':''}<i>전용 ${E.arT(x.ar)}</i></small>`:`<b>전용 ${E.arT(x.ar)}</b><small>같은 단지</small>`}</span><span><strong>${kr(x.s[2])}</strong><small>${day4(x.s[0])} · ${fl(x.s[1])}</small></span></button>${x.ll?window.X_road.link(a.n,a.ll,x.n,x.ll,'walk','길찾기'):''}`;
  const own=nearPick(tr||[]),top=L.length===4?4:3,walk=[...L,...W].some(x=>x.ll)?'<p class="nt">걷는 거리는 길찾기에서 확인해 주세요.</p>':'';
  return `<section class="nearSales"><h3>비슷한 집 실거래가</h3>
   ${own?`<p class="nearOwn"><span><b>이 집</b><small>${a.yr?esc(String(a.yr).replace(/년\s*$/,''))+'년 · ':''}전용 ${E.arT(+ar)}</small></span><span><strong>${kr(own[2])}</strong><small>${day4(own[0])} · ${fl(own[1])}</small></span></p>`:''}
   ${S.map(row).join('')}${L.length?'<h4>'+(placed?'가까운 단지':'같은 '+esc(dong)+'에서 팔린 집')+'</h4>':'<p class="nt">'+(placed?'반경 1km 안에':'같은 '+esc(dong)+'에서')+' 최근 6개월에 팔린 비슷한 면적이 없어요.</p>'+(W.length?'<details class="nearWide"><summary>'+esc(gu)+'로 넓혀 보기</summary>'+W.map(row).join('')+'<p class="nt">지은 해가 10년 안으로 비슷한 집이 먼저, 그 안에서 최근 계약 순이에요. 동네가 달라 값 차이가 클 수 있어요.</p></details>':'')}${L.slice(0,top).map(row).join('')}${L.length>top?`<details class="shut"><summary>${Math.min(L.length,10)-top}곳 더 보기</summary>${L.slice(top,10).map(row).join('')}</details>`:''}
   ${walk}<p class="nt srcLine">국토교통부 · ${day4(E.NAT?.upd||'기준일 확인 안 됨')} · ${window.X_cut1(`전용면적 ${NEARAR}㎡ 차이까지, 마지막 신고 거래 한 건씩이에요. 1·2층과 직거래는 다른 거래가 없을 때만 보여요.${!L.length?'':placed?' 가까운 단지는 직선거리 1km 안에서 골랐고, 실제 걷는 길은 더 길 수 있어요. 최근 6개월 거래이고 지은 해가 10년 안으로 비슷한 곳이 먼저예요.':' 이 집의 정확한 위치를 몰라 거리 대신 같은 동의 최근 6개월 거래를 보여요.'}`,'비슷한 집을 고른 기준','국토교통부 실거래 신고 자료')}</p></section>`
};
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-near]');
  if(b){
    const id=b.dataset.near,ar=+b.dataset.nearAr,show=()=>window.X_dealShow(id,ar,true);
    if(!dlg.open){NBACK={sheet:true,n:document.querySelector('#sheet[open] #s-title')?.textContent||''};if(!NBACK.n||!show())NBACK=null;return}
    if(id===DCUR?.id){show();return}
    const from={...DCUR,n:dlg.querySelector('#x-fd-t')?.textContent||'',up:NBACK,top:dlg.firstElementChild?.scrollTop||0};
    const go=()=>{NBACK=from;if(show())return true;NBACK=from.up;return false};
    from.back=()=>{NBACK=from.up;if(window.X_dealShow(from.id,from.ar)&&dlg.firstElementChild)dlg.firstElementChild.scrollTop=from.top};
    if(go())E.browseTrail.step(dlg,from.back,go);
    return
  }
  if(e.target.closest?.('[data-near-back]')&&NBACK){if(NBACK.sheet)dlg.close();else if(!E.browseTrail.backStep())NBACK.back()}
});
dlg.addEventListener('close',()=>{NBACK=null});
window.X_dealHome=id=>{const a=DCUR?.id===id&&byId(id)?.a,u=a&&sizes(a).find(z=>z.ar===DCUR.ar);return u?{...a,ar:u.ar,tr:u.tr}:null};
const SF=(k,t,h)=>h&&String(h).trim()?'<details class="shFold" data-k="sf-'+k+'"'+(window.X_OPEN?.has('sf-'+k)?' open':'')+'><summary>'+t+'</summary>'+h+'</details>':'';
// 접힌 줄이 여럿이면 한 줄로 묶는다. 묶음을 펼치면 그 안의 줄이 하나씩 보인다.
const SM=(k,t,h)=>h.trim()?SF(k,t,h).replace('class="shFold"','class="shMore"'):'';
function dealHTML(id,ar){
  const h=byId(id);if(!h)return '';const a=h.a,S=sizes(a),u=S.find(z=>z.ar===+ar);
  if(!u)return '';
  if(h.f!=null)E.focusCatalog(a);
  const rows=u.tr.slice().reverse(),on=saved(id),inApt=APT.some(x=>x.id===id),office=h.ty==='오피스텔';
  const ends=window.X_edges(a,u.ar,u.tr),edge=window.X_yearStat(a,u.ar)?'1년 ':'';
  DCUR={id,ar:u.ar};remember({id,ar:u.ar,f:h.f,n:window.hcComplex(a)?.alias[0]||a.n,rg:a.rg,ty:kindName(a)});
  // 보낼 집을 고르러 온 사람은 "이걸 보낼까"만 정한다. 값, 불리한 사실, 면적만 남기고 나머지는 한 줄로 접는다. 지우는 것은 없다.
  const pick=!!window.X_picking?.(),money=inApt?'<div class="moneyBox">'+window.X_moneyLine({...a,ar:u.ar,tr:u.tr})+window.X_putPrice({...a,ar:u.ar,tr:u.tr})+'</div>':'';
  const nav=`${inApt?`<div class="dealNav" role="group" aria-label="이 평형 상세">
   ${[['price','실거래'],['loan',window.hcMyM()+''],['info','단지'],['area','방문 체크']].map(([k,label])=>`<button type="button" data-fdopen="${esc(id)}" data-section="${k}">${label}</button>`).join('')}
  </div>`:'<p class="nt">찜하면 월 상환액과 출근길도 볼 수 있어요.</p>'}`,chips=sizeChips(id,S,u),cold=window.X_cold({...a,ar:u.ar,tr:u.tr});
  const rest=`  ${office?'<p class="nt">'+window.X_ofNote+'</p>':''}
  ${pick?'':cold}
  <table class="trt"><thead><tr><th>계약일</th><th>층</th><th>실거래가</th></tr></thead><tbody>${rows.map((t,i)=>`<tr${i>=3&&rows.length>3?' class="trx"':''}><td>${day4(t[0])}${window.X_regTag(t)}</td><td>${fl(t[1])}${window.X_directTag(t)}</td><td>${t[2]===ends[0]?'<i class="mx">'+edge+'최고</i>':t[2]===ends[1]?'<i class="mn">'+edge+'최저</i>':''}<span class="nb">${kr(t[2])}원</span></td></tr>`).join('')}</tbody></table>${rows.length>3?`<button type="button" class="amore" data-trall>${window.X_moreSay(a,u.ar,rows.length)}</button>`:''}${SM('dealmore','실거래 더 보기',`${SF('recwhy','추천한 까닭',window.X_recWhy({...a,ar:u.ar,tr:u.tr}))}${SF('floor','층별 실거래와 월별 거래 건수',`<section class="floorList" data-floors="${esc(id+'|'+u.ar)}">${window.X_floorsOf(id,u.ar)||window.X_floorList(a,u.ar,u.tr)}</section>
  ${(v=>v?'<section class="volIn"><h3 class="h3b">월별 거래 건수</h3>'+v+'</section>':'')(window.X_volBox({...a,ar:u.ar,tr:u.tr}))}
`)}
  ${SF('series','실거래 흐름',dealSeries(u,a))}
  ${SF('kb','KB시세와 호가',window.X_fairFold({...a,ar:u.ar,tr:u.tr}))+SF('near','비슷한 집 실거래가',window.X_near(a,u.ar,u.tr))+SF('rent','전세 실거래가',window.X_rent({...a,ar:u.ar,tr:u.tr}))}`)}
  ${inApt?`<div class="dealPay"><button type="button" class="btn" data-direct-loan data-fdopen="${esc(id)}">이 넓이로 대출 계산하기</button></div>`:''}
  ${!inApt&&document.documentElement.dataset.design==='7'&&!E.PRO?'<button type="button" class="budgetInside" data-start-home>내 조건 입력하기</button>':''}
  <h3 class="shPart">위치와 단지</h3>
  <div class="mapRow"><a class="dealMap" href="https://map.kakao.com/link/search/${encodeURIComponent([a.rg,a.jb,a.n].filter(Boolean).join(' '))}" target="_blank" rel="noopener"><span>카카오맵 ↗</span></a>
  <div class="listLinks">${nvU(a)?window.hcNaver(a):`<a href="https://map.naver.com/p/search/${encodeURIComponent([a.rg,a.n].filter(Boolean).join(' '))}" target="_blank" rel="noopener noreferrer">네이버 지도 ↗</a>`}${E.mapPoint(a.ll)?`<a href="https://kbland.kr/map?xy=${a.ll[0]},${a.ll[1]},17" target="_blank" rel="noopener noreferrer">KB부동산 ↗</a>`:''}</div></div>${a.spot===2?'<p class="nt spotFrom"><b>대략 위치예요.</b> 이웃 건물 번호로 추정했어요.</p>':''}
  ${window.commuteButton(a)}
  ${/* 위의 "단지"를 누르면 같은 내용이 나오는 집은 여기서 되풀이하지 않는다. */inApt&&!pick?'':SF('fact','건물과 주변 시설',window.X_houseBox({...a,ar:u.ar}))}${window.X_prefCheck?.(a)||''}
  ${SM('placemore','단지와 동네 더 보기',`${SF('story',window.X_storyName(a),window.X_story({...a,ar:u.ar}))}
  ${window.X_area(a)}
  ${E.mapPoint(a.ll)?SF('course','이 집 방문 코스','<section class="homeCourse"><h3 class="h3b">이 집 방문 코스</h3><div><p class="nt">가까운 역, 상권, 마트, 초등학교, 공원을 돌아 집까지 걷는 순서를 짜 드려요.</p><button type="button" class="goRide" data-course="'+esc(id)+'">추천 코스 만들기</button></div></section>'):''}
  ${E.mapPoint(a.ll)?SF('broker','인근 부동산','<section class="nearBrokers"><h3 class="h3b">인근 부동산</h3><div><p class="nt" role="status">가까운 부동산을 찾고 있어요.</p></div></section>'):''}`)}
  ${document.documentElement.dataset.design==='7'?'':recordNote(a,u,null)}
  ${SF('src','자료 안내',window.X_regNote(rows)+(a.spot?'<p class="nt">위치 자료 · 소상공인시장진흥공단 상가(상권)정보, 2026년 9월</p>':'')+`<p class="nt">국토교통부 신고 거래 · 계약 전 <a href="https://rt.molit.go.kr/" target="_blank" rel="noopener noreferrer">원문과 해제 여부 확인 ↗</a></p><p class="nt">자료 기준 · ${day4((office?E.NAT?.offi?.at.slice(0,8):E.NAT?.upd)||'기준일 확인 안 됨')} ${esc(a.period||'')} · 매물은 공인중개사에게 문의하세요.</p><div class="x-fd-lk"><a href="${MOLIT}" target="_blank" rel="noopener">국토교통부 실거래가 확인 ↗</a></div>`)}
  ${window.hcPlacement('deal')}`;
  return `<div class="sh"><div class="grab"></div>
  <div class="shSide"><div class="shh">${NBACK?`<button type="button" class="matchBack" data-near-back>‹ ${esc(NBACK.n)}</button>`:`<span class="ss" style="margin:0">${esc(rgT(a))} ${esc(a.jb||'')}</span>`}<b class="shhName" aria-hidden="true">${esc(window.hcComplex(a)?.alias[0]||a.n)}</b><span style="display:flex">${window.X_sendBtn(id)}<button class="x" id="x-fd-x" aria-label="닫기">×</button></span></div>
  <h2 id="x-fd-t" style="margin:0">${esc(window.hcComplex(a)?.alias[0]||a.n)}</h2>
  ${window.hcComplex(a)?.alias.length?`<p class="nt">신고 명칭 · ${esc(a.n)}　지번 · ${esc(a.jb)}</p>`:''}
  <p class="akv dots"><span><b>${esc(window.X_kindName(a).replace(/^소형 아파트/,'아파트'))}</b></span>${a.yr?'<span>'+(new Date().getFullYear()>a.yr?'지은 지 '+(new Date().getFullYear()-a.yr)+'년':esc(String(a.yr).replace(/년\s*$/,''))+'년')+'</span>':''}<span data-hh="${esc(window.X_factKey(a))}">${window.X_hhText(a).replace(/^ · /,'')}</span>${(t=>t?'<span>'+esc(t)+'</span>':'')(window.X_stnText(a))}</p>
  ${window.X_verdict?.(a)?'':`<button class="chip x-fd-sv" aria-live="polite" data-fdsave="${esc(id)}" aria-pressed="${on}">${dealHeartLabel(on)}</button>`}
  <p class="fd-heart-note" role="status"></p>
  ${chips}
  ${window.X_priceHead({...a,ar:u.ar,tr:u.tr},u.ar,u.tr.filter(t=>t[0]===u.tr.at(-1)[0]),window.X_lowNote(u.tr,window.X_floorPick(a).cut),!!chips)}
  ${pick?'':money}
  ${window.X_liveRule(a)}
  ${window.X_vsNotice({...a,ar:u.ar,tr:u.tr})}
  ${pick?'':window.X_eatNear({...a,ar:u.ar})}
  </div>${pick?'':window.X_live?.({...a,ar:u.ar})||''}<div class="shMain">${pick?'':nav}
${pick?cold+SM('pickmore','단지 정보 더 보기',money+nav+rest):rest}</div>${window.X_verdict(a)}</div>`;
}
window.X_dealAt=()=>dlg.open?DCUR:null;
// 단지 창의 긴 구역은 제목 한 줄로 접어 둔다. 안의 것을 바로 보여야 할 때는 X_unfold로 바깥부터 펼친다.
window.X_unfold=el=>{for(let x=el?.closest?.('details:is(.shFold,.shMore)');x;x=x.parentElement?.closest('details:is(.shFold,.shMore)')){x.open=true;window.X_OPEN?.add(x.dataset.k)}};
window.X_dealShow=(id,ar,top)=>{const ok=openDeal(id,ar);if(ok&&top&&dlg.firstElementChild)dlg.firstElementChild.scrollTop=0;return ok};
window.X_dealShut=()=>{if(dlg.open)dlg.close()};
// 단지 창을 잠시 내려 두고, 되돌리는 함수를 준다. 이동 기록의 칸은 그대로 둔다.
window.X_dealPark=()=>{
  if(!dlg.open||!DCUR)return null;
  const {id,ar}=DCUR,from=NBACK,top=dlg.firstElementChild?.scrollTop||0;dlg.close();
  return ()=>{if(dlg.open)return;NBACK=from;dlg.showModal();E.browseTrail.watch(dlg);openDeal(id,ar);if(dlg.firstElementChild)dlg.firstElementChild.scrollTop=top}
};
function openDeal(id,ar,source){
  const row=source?.closest('#x-fd-list .x-fd-it,.locRow [data-fdeal]');
  const top=row?.getBoundingClientRect().top;
  const align=()=>{
    if(!row?.isConnected||!row.getClientRects().length||top<0||top>innerHeight)return;
    const dy=row.getBoundingClientRect().top-top;
    if(Math.abs(dy)>1)scrollBy(0,dy)
  };
  const html=dealHTML(id,ar);if(!html)return false;const sc=dlg.open?dlg.firstElementChild?.scrollTop:0;
  dlg.innerHTML=html;window.X_favSaw?.(id);
  if(!dlg.open){
    align();dlg.showModal();
    const viewer=E.me,stage=document.querySelector('#p-apt .mapResults,#firstHome,#x-fd-list');let size=DCUR.ar,used=false;const use=e=>{if(e.type!=='click'||e.target.closest?.('button:not([data-x]):not([aria-label="닫기"]),summary,a'))used=true};for(const n of ['click','input','change'])dlg.addEventListener(n,use,true);
    E.browseTrail.modal(dlg,()=>{
      if(document.querySelector('dialog[open]')||E.me!==viewer)return;
      const origin=source?.isConnected?source:[...document.querySelectorAll('#p-apt [data-fdeal]')].find(el=>el.dataset.fdeal===id&&el.getClientRects().length);
      if(origin?.getClientRects().length&&origin.dataset.fdeal===id)openDeal(id,size,origin)
    },()=>{
      size=DCUR.ar;for(const n of ['click','input','change'])dlg.removeEventListener(n,use,true);
      // 보기만 하고 닫았으면 뒤 화면은 그대로다. 무엇을 눌렀으면 창이 사라진 다음에 다시 그린다.
      if(used&&!document.querySelector('dialog[open]')&&(!stage||stage.isConnected))requestAnimationFrame(()=>setTimeout(()=>{if(!document.querySelector('dialog[open]')&&(!stage||stage.isConnected)){renderApt();align()}},0))
    })
  }else if(sc)dlg.firstElementChild.scrollTop=sc;
  for(const strip of dlg.querySelectorAll('.x-fd-chips')){
    const unit=strip.querySelector('[aria-pressed=true]');
    if(unit)strip.scrollLeft+=unit.getBoundingClientRect().left-strip.getBoundingClientRect().left
  }
  drawDealLocation(id,ar);drawBrokers(id);
  const home=byId(id)?.a;
  if(home?.spot===2||home?.wait&&!E.mapPoint(home.ll))window.X_locate(id).then(ok=>{if(ok&&dlg.open&&DCUR?.id===id&&!dlg.contains(document.activeElement?.closest?.('input')))openDeal(id,DCUR.ar)});
  return true;
}

// ── 찜한 전국 단지를 찜 목록에 남기기(본문 natMerge 가 부른다) ──
let KS=null;
const keepSet=()=>{if(!KS){KS=new Set();for(const u of Object.keys(E.marks))for(const[k,v]of Object.entries(E.marks[u]||{}))if(k.startsWith('apt-')&&v&&v.i==='yes')KS.add(k.slice(4));Promise.resolve().then(()=>{KS=null})}return KS};
window.X_fdKeep=e=>keepSet().has(e.id)?1:0;
const TRIED=new Set();
// 찜한 집이 어느 종류인지는 적혀 있지 않다. 아파트에서 못 찾으면 작은 파일부터 오피스텔, 빌라 순서로 이어 받는다.
async function keepFind(f){
  const miss=()=>Object.values(E.marks).some(m=>Object.entries(m||{}).some(([k,v])=>k.startsWith('apt-')&&v&&v.i==='yes'&&+v.nf===f&&v.nf!=null&&!APT.some(a=>a.id===k.slice(4))));
  let got=0;const n0=APT.length;
  try{for(const more of [null,E.needOffi,E.needVilla]){if(more){if(!miss())break;more()}if(!await getFile(f))break;got=1}}catch(e){console.error(e)}
  if(got&&APT.length!==n0&&['apt','home'].includes(E.tab)&&!document.querySelector('dialog[open]')&&!window.X_onDate?.())renderApt()
}
function keepLoad(){
  if(!E.NAT||window.X_natLater?.())return;const need=new Set();
  for(const u of Object.keys(E.marks))for(const[k,v]of Object.entries(E.marks[u]||{}))if(k.startsWith('apt-')&&v&&v.i==='yes'&&v.nf!=null&&!APT.some(a=>a.id===k.slice(4)))need.add(+v.nf);
  for(const f of need){if(TRIED.has(f)||!files().some(x=>x.f===f))continue;TRIED.add(f);keepFind(f)}
}
window.X_keepLoad=keepLoad;
XAFTER.push(()=>{try{keepLoad()}catch(e){console.error(e)}});
{let n=0;const t=setInterval(()=>{if(E.NAT||++n>30){clearInterval(t);try{keepLoad()}catch(e){}}},1000)}

// ── 끼울 자리 ──
const slot=(k,f)=>{SLOT[k]=SLOT[k]||[];SLOT[k].push(f)};
XV['find']=()=>findHTML();
// 검색 중 배경 갱신은 기존 버튼과 펼친 자료 안내를 보존한다.
XV.find.refresh=()=>{
  const sd=$('x-fd-sd'),q=$('x-fd-q');
  if(!sd||!q||sd.options.length<2||sd.options.length!==files().length+1||
     !!q.closest('.x-fd').querySelector('details')!==!!E.NAT?.archive)return false;
  sd.value=fsd;if(q.value!==term)q.value=term;
  document.querySelectorAll('[data-fdty]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.fdty===ftype));
  repaint();
  if(!BUSY&&finderState().loading)setTimeout(loadAll,0);
  return true
};
// budget 묶음이 같은 화면으로 가는 바로가기(실거래 검색)를 이미 보여 줄 때는 겹치지 않게 숨긴다
slot('apt-top',()=>window.X_budget&&E.PRO?'':`<button class="x-fd-go" data-avw="find"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><b>지역·단지명으로 실거래 검색</b></button>`);
slot('apt-mid',L=>midHTML(L));
// 같은 날 몰린 거래 안내는 두 단지 창 모두 "조심할 점" 안에서 보인다(coldHTML).
slot('sheet-price',(a,c)=>{try{remember({id:a.id,ar:a.ar,f:fileOf(a),n:window.hcComplex(a)?.alias[0]||a.n,rg:a.rg,ty:kindName(a)})}catch(e){}return sizeHTML(a,c)});

// ── 눌림 처리 ──
// 통신 완료와 관계없이 마지막 선택만 상세창을 열 수 있다.
let pendingDeal=null;
const waitingText='자료를 받는 중이에요';
function cancelDeal(){
  if(!pendingDeal)return;
  pendingDeal=null;
  const note=$('toast');if(note?.textContent===waitingText)note.classList.remove('on')
}
for(const type of ['click','popstate','pagehide'])window.addEventListener(type,cancelDeal,true);
for(const type of ['input','change'])document.addEventListener(type,e=>{
  if(e.target.closest?.('.x-fd'))cancelDeal()
},true);
document.addEventListener('input',e=>{if(e.target.id==='x-fd-q'){term=e.target.value;limit=6;repaint()}});
document.addEventListener('change',e=>{if(e.target.id==='x-fd-sd'){fsd=e.target.value;limit=6;selectScope()}});
document.addEventListener('toggle',e=>{const t=e.target;if(t.id==='x-fd-rs')RSO=t.open;else if(t.dataset&&t.dataset.fdtgo)TGO=t.open?t.dataset.fdtgo:(TGO===t.dataset.fdtgo?null:TGO)},true);
document.addEventListener('submit',async e=>{
  const f=e.target;if(!f.classList||!f.classList.contains('x-fd-tgf'))return;e.preventDefault();
  const raw=f.v.value.trim(),v=Number(raw);if(!/^\d{1,4}(\.\d{1,4})?$/.test(raw)||!(v>0)){toast('억 단위 숫자로 입력해 주세요');return}
  await submitGoal(f,Math.round(v*10000),f.querySelector('.btn'));
});
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.fdty){ftype=d.fdty;ftPicked=true;limit=6;{const w=term.split(/\s+/).filter(x=>!isKindWord(x)).join(' ');if(w!==term.trim()){term=w;const i=$('x-fd-q');if(i)i.value=w}}needKind();document.querySelectorAll('[data-fdty]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.fdty===ftype));repaint()}
  else if(d.fdterm!=null||d.fdr){
    // 거리는 검색 말에 적어 둔다. 적힌 말과 고른 단추가 어긋나지 않는다.
    term=d.fdterm!=null?d.fdterm:[...term.trim().split(/\s+/).filter(w=>!FARW.test(w.toLowerCase())),...(d.fdr==='15'?[]:[d.fdr+'분'])].join(' ');
    limit=6;const i=$('x-fd-q');if(i)i.value=term;repaint();if(d.fdr)document.querySelector('[data-fdr="'+d.fdr+'"]')?.focus({preventScroll:true})
  }
  else if(d.fddrop!=null){const L=term.toLowerCase(),i=L.indexOf(d.fddrop);if(i>=0){term=(term.slice(0,i)+' '+term.slice(i+d.fddrop.length)).replace(/\s+/g,' ').trim();const q=$('x-fd-q');if(q)q.value=term;limit=6;repaint()}}
  else if(d.fdfit){fitOnly=!fitOnly;store.set('hc-fd-fit',fitOnly);limit=6;repaint();document.querySelector('[data-fdfit]')?.focus({preventScroll:true})}
  else if(d.fdmap){
    const w=searchWords().find(x=>window.X_stnAt(x).length),L=w?window.X_stnAt(w):[];if(!L.length)return;
    const first=pickStops(L,w,searchWords())[0];E.stationMap([first[2],first[3]],w,stnR,kindKey(ftype),fitOnly&&E.budOn())
  }
  else if(b.id==='x-fd-more'){const n=limit;limit+=12;repaint();document.querySelectorAll('#x-fd-list .x-fd-it')[n]?.focus({preventScroll:true})}
  else if(b.id==='x-fd-retry'){for(const {f} of selectedFiles())FAIL.delete(f);selectScope()}
  else if(b.id==='x-fd-clr')clearRecent(b);
  else if(b.id==='x-fd-x'){dlg.close();renderApt()}
  else if(d.fdeal){
    const id=d.fdeal,ar=Number(d.fsize),viewer=E.me;
    if(!byId(id)&&d.ff!=null&&E.NAT&&files().some(x=>x.f===Number(d.ff))){
      const ticket={},atHome=!!b.closest('#firstHome');pendingDeal=ticket;toast(waitingText);
      let received=await getFile(Number(d.ff));
      // 최근 본 곳이 오피스텔이면 그 자료도 받아야 찾을 수 있다.
      if(received&&!byId(id)&&!E.offiOn()){E.needOffi();received=await getFile(Number(d.ff))}
      if(ticket!==pendingDeal)return;
      cancelDeal();
      // 받는 사이 추천 목록이 새로 그려지면 누른 단추가 사라진다. 같은 화면에 있으면 누른 집을 그대로 연다.
      const redrawn=!b.isConnected&&atHome&&!!document.querySelector('#firstHome')?.getClientRects().length;
      if(viewer!==E.me||document.querySelector('dialog[open]')||(!redrawn&&(!b.isConnected||!b.getClientRects().length)))return;
      if(!received){toast('자료를 받지 못했어요. 다시 눌러 주세요.');return}
      if(inFinder())repaint();
      if(redrawn&&byId(id)){openDeal(id,ar);return}
    }
    if(!b.isConnected)return;
    if(b.hasAttribute('data-recent')){
      const h=byId(id);
      const origin=b.closest('.recentIssue')?.previousElementSibling||b;
      const record=store.recent().entries.find(x=>x.id===id&&x.ar===Number(origin.dataset.fsize));
      if(!record){
        recentIssue(origin,'최근 본 목록이 바뀌었어요. 목록을 다시 열어 주세요.');return
      }
      if(!h){recentIssue(origin,E.NAT?'현재 자료에서 이 단지를 찾지 못했어요.':'자료를 불러온 뒤 다시 눌러 주세요.');return}
      const a=h.a,names=[a.n,...(window.hcComplex(a)?.alias||[])];
      if(record.n&&!names.includes(record.n)||record.rg&&a.rg&&record.rg!==a.rg){
        recentIssue(origin,'기록과 현재 단지 정보가 달라요. 단지명과 주소를 다시 확인해 주세요.');return
      }
      const available=sizes(a);
      if(!available.some(x=>x.ar===ar)){
        recentIssue(origin,'전용 '+ar+'㎡ 거래를 현재 자료에서 찾지 못했어요.'+(available.length?' 같은 단지의 다른 면적을 선택해 보세요.':''),available);return
      }
    }
    if(!byId(id)){toast(E.NAT?'단지 정보를 확인하지 못했어요. 단지명으로 다시 검색해 주세요.':E.indexFailed?'자료를 불러오지 못했어요. 다시 받기를 눌러 주세요.':'자료를 확인하고 있어요. 잠시 후 다시 선택해 주세요.');return}
    if(!openDeal(id,ar,b))toast(Number.isFinite(ar)&&ar>0?'전용 '+ar+'㎡ 자료가 없어요. 단지를 다시 검색해 주세요.':'면적을 확인할 수 없어요. 단지를 다시 검색해 주세요.');
  }
  else if(d.fdsave){
    const id=d.fdsave,h=byId(id),k='apt-'+id,on=saved(id);
    if(!dlg.open||!b.isConnected||!dlg.contains(b)||id!==DCUR?.id)return;
    const pressed=dealPress.get(b);
    dealPress.delete(b);
    if((pressed!==undefined&&pressed!==on)||b.getAttribute('aria-pressed')!==String(on)){
      syncDealHeart(true);return
    }
    const note=dlg.querySelector('.fd-heart-note');
    if(note)note.textContent='';
    if(!await saveMine(k,on?{i:''}:(h&&h.f!=null?{i:'yes',nf:h.f}:{i:'yes'}),b))return;
    const now2=saved(id);if(now2!==on){KS=null;try{natMerge()}catch(_){}if(now2)toast('찜했어요'+(window.X_guestHint?.()||'')+(window.hcLinked?.()?' · 두 사람 모두에게 보여요':''))}
    if(DCUR?.id===id&&dlg.open)openDeal(DCUR.id,DCUR.ar);
  }
  else if(d.fdopen){
    const id=d.fdopen,viewer=E.me,sheet=$('sheet');
    if(!dlg.open||id!==DCUR.id||!APT.some(a=>a.id===id))return;
    const show=()=>{
      if(!dlg.open||DCUR.id!==id||viewer!==E.me||!APT.some(a=>a.id===id))return;
      const ar=DCUR.ar,top=dlg.firstElementChild?.scrollTop||0;
      E.cur='apt:'+id;aSheet();
      if(sheet.open)dlg.close();
      else{
        // 창을 겹치지 않는다. 뒤로 가면 보던 시세로 돌아오고, 닫으면 한 번에 닫힌다.
        const swap=!NBACK;let shut=false;
        sheet.showModal();
        E.browseTrail.modal(sheet,show,()=>{if(swap&&!shut&&viewer===E.me&&!document.querySelector('dialog[open]')&&openDeal(id,ar)&&dlg.firstElementChild)dlg.firstElementChild.scrollTop=top});
        sheet.addEventListener('close',()=>{shut=true;if(!swap&&dlg.open&&DCUR)openDeal(DCUR.id,DCUR.ar)},{once:true});
        if(swap)dlg.close()
      }
      if(b.dataset.section){
        sheet.querySelector('.sht [data-sht="'+b.dataset.section+'"]')?.click()
      }else if(b.hasAttribute('data-direct-loan')){
        if(!sheet.querySelector('[data-open-quote]'))sheet.querySelector('.sht [data-sht=price]')?.click();
        sheet.querySelector('[data-open-quote]')?.click()
      }
    };
    if(window.useExactSize(id,DCUR.ar))show()
  }
  else if(d.fdok){
    // 실거래 창에서 누르면 그 창의 평형으로, 찜한 집 창에서 누르면 그 집의 평형으로 표시한다.
    const[id,v]=d.fdok.split(':'),inDlg=dlg.open&&DCUR?.id===id&&dlg.contains(b),h=inDlg&&byId(id)?.a,u=h&&sizes(h).find(z=>z.ar===DCUR.ar),a=u?{...h,ar:u.ar,tr:u.tr}:APT.find(x=>x.id===id),dp=a&&X_dupTrade(a);if(!dp)return;
    const M=store.get('hc-fd-dupok',{});if(v==='1')M[id]=dupKey(a,dp);else delete M[id];store.set('hc-fd-dupok',M);
    if(inDlg){const top=dlg.firstElementChild?.scrollTop||0;renderApt();openDeal(id,DCUR.ar);if(dlg.firstElementChild)dlg.firstElementChild.scrollTop=top}
    else{const sc=$('sheet').scrollTop,s2=$('sh').scrollTop;renderApt();aSheet();$('sheet').scrollTop=sc;$('sh').scrollTop=s2}
    toast(v==='1'?'확인했다고 표시했어요':'확인 표시를 지웠어요')}
  else if(d.fdtgx){
    await submitGoal(b.closest('.x-fd-tgf'),0,b);
  }
});
})();

