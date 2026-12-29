// 청약 공고 창의 "경쟁률" 칸. 한국부동산원 청약홈이 공공데이터포털에 낸 경쟁률, 당첨가점, 특별공급 신청현황을 그대로 적는다.
// 자료를 만드는 곳은 auto/cmpet.py, 파일은 nat/cmpet/{주택관리번호}.json과 index.json이다. 없는 값은 지어내지 않는다.
(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString('ko-KR');
const AREAS=['해당지역','기타경기','기타지역'],KINDS=['apt','left','cancel'];
const noOf=x=>(String(x?.id||'').match(/^hm-(\d{8,12})$/)||String(x?.u||'').match(/houseManageNo=(\d{8,12})/)||[])[1]||'';

// ── 읽기 ──
// 파일 모양이 약속과 다르면 통째로 쓰지 않는다. 일부만 믿고 적으면 틀린 숫자가 사실처럼 보인다.
const whole=n=>Number.isInteger(n)&&n>=0,text=t=>typeof t==='string'&&t.length>0&&t.length<=30;
const rated=r=>typeof r==='string'&&/^(-?\d+|\d+\.\d+)?$/.test(r);
const point=v=>v===null||(typeof v==='number'&&v>0&&v<=84);
function sound(d,no){
 if(!d||d.no!==no||!KINDS.includes(d.k)||!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(d.at)||!Array.isArray(d.t)||!d.t.length)return false;
 return d.t.every(t=>{
  if(!t||!text(t.ty)||('n' in t&&!whole(t.n)))return false;
  if(d.k==='apt')return (t.r||[]).every(r=>Array.isArray(r)&&(r[0]===1||r[0]===2)&&AREAS.includes(r[1])&&whole(r[2])&&rated(r[3]))&&
   (t.g||[]).every(g=>Array.isArray(g)&&AREAS.includes(g[0])&&g[1]>0&&g[2]>=g[1]&&g.slice(1,4).every(point))&&
   (!('s' in t)||(whole(t.sn)&&Array.isArray(t.s)&&t.s.every(s=>Array.isArray(s)&&text(s[0])&&s.slice(1,5).every(whole)&&s.length===5)));
  if(!whole(t.n))return false;
  if(d.k==='left')return Array.isArray(t.r)&&t.r.length===1&&Array.isArray(t.r[0])&&whole(t.r[0][1])&&rated(t.r[0][2]);
  return Array.isArray(t.k)&&t.k.every(k=>Array.isArray(k)&&text(k[0])&&whole(k[1])&&whole(k[2])&&rated(k[3]))
 })
}

// ── 글 ──
// 경쟁률 '13.86'은 "13.86 대 1", '-52'는 청약홈의 (△52)로 그 순위와 지역까지 받고도 52세대가 남았다는 뜻이다.
const short=r=>r[0]==='-';
const ratio=r=>r===''?'':short(r)?num(r.slice(1))+'세대 미달':Number(r).toLocaleString('ko-KR',{maximumFractionDigits:2})+' 대 1';
const score=v=>Number(v).toLocaleString('ko-KR',{maximumFractionDigits:2})+'점';
const row=(k,main,more)=>'<div><dt>'+k+'</dt><dd>'+main+(more.length?'<small>'+more.join('<br>')+'</small>':'')+'</dd></div>';
function ranks(t){
 const all=t.r||[],L=all.filter(r=>r[3]!==''),say=r=>r[0]+'순위 '+r[1]+' '+ratio(r[3]);
 const got=[1,2].map(k=>[k,all.filter(r=>r[0]===k).reduce((s,r)=>s+r[2],0)]).filter(v=>v[1]).map(v=>v[0]+'순위 '+num(v[1])+'건').join(', ');
 const homes=t.n?num(t.n)+'세대':'',count=[homes,got?'접수 '+got:''].filter(Boolean).join(' · ');
 if(!L.length)return count?row('일반공급',esc(homes||'접수 '+got),homes&&got?[esc('접수 '+got)]:[]):'';
 return row('일반공급',esc(say(L[0])),[...L.slice(1).map(r=>esc(say(r))),esc(count)])
}
function points(t){
 const L=t.g||[];if(!L.length)return '';
 const say=g=>[g[2]!==null?'최고 '+score(g[2]):'',g[3]!==null?'평균 '+score(g[3]):''].filter(Boolean).join(' · ');
 const one=L.length===1;
 return row('당첨가점',esc((one?'':L[0][0]+' ')+'최저 '+score(L[0][1])),[esc(say(L[0])),...L.slice(1).map(g=>esc(g[0]+' 최저 '+score(g[1])+(say(g)?' · '+say(g):'')))].filter(Boolean))
}
function special(t){
 if(!('s' in t))return '';
 const got=s=>s[2]+s[3]+s[4],all=t.s.reduce((n,s)=>n+got(s),0);
 return row('특별공급',esc(num(t.sn)+'세대에 '+num(all)+'건'),[t.s.map((s,i)=>'<span>'+esc(s[0]+' '+(s[1]?num(s[1])+'세대에 ':'')+num(got(s))+'건'+(i<t.s.length-1?' ·':''))+'</span>').join(' ')].filter(Boolean))
}
// 주택형이 여럿이면 한 줄씩 견줘 보고, 고른 주택형만 아래에 자세히 적는다.
// 표의 1순위 칸: 첫 지역(해당지역)의 경쟁률. 첫 지역이 미달이면 마지막 지역까지 받고 난 결과를 적는다(끝까지 미달이면 남은 세대수).
function lead(t){
 const L=(t.r||[]).filter(r=>r[3]!==''),one=L.filter(r=>r[0]===1),say=r=>(r[1]==='해당지역'?'':r[1]+' ')+ratio(r[3]);
 if(!one.length)return L.length?'2순위 '+say(L[0]):'';
 const last=one.at(-1);
 return !short(one[0][3])?say(one[0]):short(last[3])?ratio(last[3]):say(last)
}
const low=t=>t.g?.length?(t.g[0][0]==='해당지역'?'':t.g[0][0]+' ')+score(t.g[0][1]):'';
const asked=t=>'s' in t?num(t.s.reduce((n,s)=>n+s[2]+s[3]+s[4],0))+'건':'';
function table(d,pick){
 const cols=[['주택형',t=>t.ty],['1순위',lead],['최저 가점',low],['특별공급',asked]].filter((c,i)=>i<2||d.t.some(t=>c[1](t)));
 return '<div class="cmpetT" role="group" aria-label="주택형 선택" style="--n:'+(cols.length-2)+'"><p aria-hidden="true">'+cols.map(c=>'<span>'+c[0]+'</span>').join('')+'</p>'+
  d.t.map((t,i)=>'<button type="button" data-cf-pick="'+i+'" aria-pressed="'+(i===pick)+'" aria-label="'+esc(cols.map((c,j)=>(j?c[0]+' ':'')+(c[1](t)||'없음')).join(', '))+'">'+cols.map(c=>'<span>'+(esc(c[1](t))||'<i>없음</i>')+'</span>').join('')+'</button>').join('')+'</div>'
}
// 무순위와 임의공급은 주택형마다 한 줄, 계약 취소분은 주택형 안의 공급 유형마다 한 줄이다.
const supply=(got,r)=>got?ratio(r)||num(got)+'건 접수':'접수 없음';
function lines(d,t){
 if(d.k==='left'){const r=t.r[0];return row(esc(t.ty),esc(supply(r[1],r[2])),[esc(num(t.n)+'세대에 '+num(r[1])+'건')])}
 return t.k.map((k,i)=>row(i?'':esc(t.ty),esc(supply(k[2],k[3])),[esc(k[0]+' '+num(k[1])+'세대에 '+num(k[2])+'건')])).join('')
}
const when=at=>{const m=/^(\d{4})-(\d\d)-(\d\d) (\d\d):/.exec(at);return m?+m[2]+'월 '+ +m[3]+'일 '+ +m[4]+'시':''};
const today=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10);
function bodyHTML(d,x,pick=0){
 let html;
 if(d.k==='apt'){
  const i=Math.min(Math.max(pick|0,0),d.t.length-1),t=d.t[i],shown=(x?.s||[]).find(e=>e[0]==='당첨 발표')?.at(-1);
  // 민영 분양의 당첨가점은 당첨자 발표 뒤에 나온다. 공공분양은 가점으로 뽑지 않아 이 말을 하지 않는다.
  const soon=x?.ty==='민영 분양'&&shown&&today()<=shown&&!d.t.some(t=>t.g?.length)?'<p class="cmpetSrc">당첨가점은 당첨자 발표 뒤에 나와요.</p>':'';
  html=(d.t.length>1?table(d,i):'')+'<h4>'+esc(t.ty)+'</h4><dl>'+ranks(t)+points(t)+special(t)+'</dl>'+soon
 }else html='<dl>'+d.t.map(t=>lines(d,t)).join('')+'</dl>';
 return '<div class="cmpet">'+html+'<p class="cmpetSrc"><span>한국부동산원 청약홈 · '+esc(when(d.at))+' 기준 ·</span> <span>청약홈 확정값과 다를 수 있음</span></p></div>'
}
// 접은 줄에 보일 한마디. 1순위(무순위는 전체)에서 가장 높은 경쟁률. 1순위가 모두 미달이면 2순위까지 본 결과를 적는다.
function peek(d){
 const rates=t=>(t.r||[]).filter(r=>r[3]!==''),L=d.k==='apt'?d.t.flatMap(t=>rates(t).filter(r=>r[0]===1).map(r=>r[3])):d.k==='left'?d.t.map(t=>t.r[0][2]):d.t.flatMap(t=>t.k.map(k=>k[3]));
 const top=Math.max(...L.filter(r=>r!==''&&!short(r)).map(Number),0);
 if(top>0)return '최고 '+ratio(String(top));
 if(L.some(r=>r!==''&&short(r)))return d.k==='apt'&&d.t.some(t=>rates(t).length&&!short(rates(t).at(-1)[3]))?'1순위 미달':'미달';
 return d.k==='apt'&&d.t.some(t=>'s' in t)?'특별공급 접수':'접수 결과'
}

// ── 채우기 ──
const KEEP=30*6e4,DONE=new Map(),BUSY=new Set(),ASKED=new Map(),PICK=new Map();let INDEX=null;
const json=path=>fetch(path,{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(new Error(path)));
const index=()=>(INDEX&&Date.now()-INDEX.at<KEEP?INDEX:INDEX={at:Date.now(),got:json('nat/cmpet/index.json').catch(e=>{INDEX=null;throw e})}).got;
async function load(no){
 const I=await index();
 if(!I?.[no]?.[1])return null;
 const d=await json('nat/cmpet/'+no+'.json');
 if(!sound(d,no))throw new Error('모양');
 return d
}
const WAIT='<p class="off" role="status">청약홈 자료를 확인하고 있어요.</p>',FAIL='<p class="off" role="status">자료를 불러오지 못했어요.</p><button type="button" class="cmpetAgain" data-cf-again>다시 받기</button>';
// 값이 없을 때: 접수 전이면 원래 문구, 접수가 시작됐는데도 없으면 청약홈 자료에 없다고만 적는다(LH가 접수하는 공고는 청약홈에 값이 오지 않는다).
const started=x=>{const d=(x?.s||[]).slice(1).flatMap(e=>e.slice(1)).filter(Boolean).sort()[0];return !!d&&d<=today()};
const none=x=>'<p class="off">'+(started(x)?'청약홈 자료에 아직 없어요. 공고를 낸 곳에서 확인하세요.':'접수 후 청약홈 공개')+'</p>';
const view=no=>{const v=DONE.get(no),x=ASKED.get(no);return v===undefined?[WAIT,'확인 중']:v.fail?[FAIL,'받지 못함']:v.d?[bodyHTML(v.d,x,PICK.get(no)),peek(v.d)]:[none(x),'아직 없음']};
function paint(no){
 const [html,word]=view(no);
 document.querySelectorAll('[data-cf]').forEach(e=>{
  if(e.dataset.cf!==no)return;
  e.innerHTML=html;const pk=e.closest('details')?.querySelector('summary .pk');if(pk)pk.textContent=word
 })
}
function fill(no){
 const v=DONE.get(no);
 if(BUSY.has(no)||(v&&!v.fail&&Date.now()-v.at<KEEP))return;
 BUSY.add(no);
 load(no).then(d=>DONE.set(no,{d,at:Date.now()}),()=>{if(!DONE.get(no)?.d)DONE.set(no,{fail:true,at:Date.now()})}).finally(()=>{BUSY.delete(no);paint(no)})
}
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-cf-again],[data-cf-pick]'),h=b?.closest('[data-cf]');if(!h)return;
 const no=h.dataset.cf;
 if('cfAgain' in b.dataset){DONE.delete(no);paint(no);fill(no);return}
 // 주택형을 고르면 그 칸만 다시 그리고, 누른 단추에 초점을 돌려준다.
 PICK.set(no,+b.dataset.cfPick);paint(no);h.querySelector('[data-cf-pick="'+b.dataset.cfPick+'"]')?.focus({preventScroll:true})
});
// 공고 창을 그릴 때마다 불린다. 받은 것이 있으면 바로 그리고, 없으면 자리만 잡고 받는 대로 채운다.
window.X_cmpet=x=>{
 const no=noOf(x);if(!no)return '';
 ASKED.set(no,x);setTimeout(()=>fill(no),0);
 return '<div data-cf="'+esc(no)+'">'+view(no)[0]+'</div>'
};
window.X_cmpetPeek=x=>{const no=noOf(x);return no?view(no)[1]:''};
window.X_cmpetTest={noOf,sound,ratio,bodyHTML,peek,none,table};
})();
