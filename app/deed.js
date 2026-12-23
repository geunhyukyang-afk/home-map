/* 등기사항증명서(등기부등본)를 읽고 조심할 것을 고른다. 화면은 deed-ui.js, 시험은 tests/deed.test.js
   원칙: 못 읽은 것은 못 읽었다고 남기고, 지워졌는지 애매하면 남아 있는 것으로 본다. 안전하다고 말하지 않는다. */
(root=>{
'use strict';
const flat=s=>String(s||'').replace(/\s+/g,'');
// 등기목적을 종류로. 위에서부터 먼저 맞는 것을 쓴다.
const KINDS=[
  ['auction',/경매개시결정|공매공고/],['bankrupt',/회생|파산|개인채무자|보전처분/],['notice',/예고등기/],
  ['pre',/가등기/],['inject',/가처분/],['hold',/가압류/],['seize',/압류/],
  ['buyback',/환매/],['ban',/금지사항/],
  ['pledge',/질권/],['mortgage',/저당권/],['tenant',/임차권/],['jeonse',/전세권/],['land',/지상권|지역권/],
  ['trust',/신탁/]];
const OWN=/소유권(일부)?이전|소유권보존|지분.*이전|합유|소유권(변경|경정)/,NAMEFIX=/(표시|명의인|성명|주소).*(변경|경정)/;
const kindOf=goal=>{const g=flat(goal);if(!g)return null;for(const [k,r] of KINDS)if(r.test(g))return k;return OWN.test(g)?'own':NAMEFIX.test(g)?'fix':'other'};
const SECTION={auction:'갑',bankrupt:'갑',notice:'갑',pre:'갑',inject:'갑',hold:'갑',seize:'갑',buyback:'갑',trust:'갑',mortgage:'을',tenant:'을',jeonse:'을',land:'을',pledge:'을'};
// "채권최고액 금224,000,000원"에서 원 단위 금액. 한글 숫자나 외화는 읽지 않고 null로 둔다.
const moneyOf=(text,label)=>{
  const t=flat(text),m=t.match(new RegExp(label+'금?([\\d,.]+)원'));if(!m)return null;
  const s=m[1];if(!/^\d{1,3}(,\d{3})+$|^\d+$/.test(s))return null;
  return +s.replace(/,/g,'')
};
const AMOUNT={mortgage:'(?:채권최고액|채권액)',jeonse:'전세금',tenant:'(?:임차)?보증금',hold:'청구금액'};
const dateOf=t=>{const m=flat(t).match(/(\d{4})년(\d{1,2})월(\d{1,2})일/);return m?m[1]+'.'+m[2].padStart(2,'0')+'.'+m[3].padStart(2,'0'):''};
const WHO=/(?:근저당권자|저당권자|전세권자|임차권자|가등기권자|채권자|권리자|수탁자|질권자|지상권자)\s*(.+)/;
const whoOf=lines=>{for(const l of lines){const m=l.match(WHO);if(m)return m[1].replace(/\s*\d{6}\s*-\s*[\d*]+.*$/,'').replace(/\s+\d{3,4}\s*$/,'').trim()}return ''};

/* 쪽마다 [{s,x,y,w,h}](y는 위로 갈수록 큼)를 줄로 묶는다. 바탕의 "열람용" 큰 글자는 뺀다. */
function rowsOf(items,width){
  const S=(width||595)/595,L=[];
  for(const i of items.filter(i=>i.s.trim()&&i.h<26*S).sort((a,b)=>b.y-a.y||a.x-b.x)){
    const r=L.at(-1);if(r&&Math.abs(r.y-i.y)<4*S)r.c.push(i);else L.push({y:i.y,c:[i]})
  }
  for(const r of L){r.c.sort((a,b)=>a.x-b.x);r.t=r.c.reduce((o,i,n)=>{const p=r.c[n-1];return o+(p&&i.x-(p.x+p.w)>1.5*S?(i.x-(p.x+p.w)>14*S?'  ':' '):'')+i.s},'').trim()}
  return L
}
// 표 머리 글자의 자리에서 칸이 시작하는 자리를 구한다.
function colsOf(row,S){
  const at=re=>{let t='',k=[];for(const i of row.c)for(const ch of i.s){if(ch.trim()){t+=ch;k.push(i.x)}}const m=t.match(re);return m?k[m.index]:null};
  const g=at(/등기목적/),a=at(/접수/),r=at(/등기원인/),h=at(/권리자및기타사항/);
  return [g,a,r,h].every(x=>x!=null)&&g<a&&a<r&&r<h?[g-22*S,a-25*S,r-12*S,h-71*S]:null
}
function sumColsOf(row,S){
  const at=re=>{let t='',k=[];for(const i of row.c)for(const ch of i.s){if(ch.trim()){t+=ch;k.push(i.x)}}const m=t.match(re);return m?k[m.index]:null};
  const g=at(/등기목적/),a=at(/접수정보/),h=at(/주요등기사항/),o=at(/대상소유자/);
  return [g,a,h,o].every(x=>x!=null)?{goal:g,in:a,main:h,own:o}:null
}
// 두 칸의 글자가 한 덩어리로 붙어 나온 것은 칸 경계에 가까운 빈칸에서 나눈다.
const wide=s=>[...s].reduce((n,c)=>n+(/[\x00-\x7f]/.test(c)?.5:1),0);
function cut(items,at,S){
  const out=[];
  for(let i of items){
    for(const b of at){
      if(b==null||i.x>=b-2*S||i.x+i.w<=b+8*S)continue;
      const u=i.w/(wide(i.s)||1);let best=-1,gap=14*S;
      for(let k=1;k<i.s.length-1;k++)if(i.s[k]===' '&&i.s[k+1]!==' '){const d=Math.abs(i.x+wide(i.s.slice(0,k+1))*u-b);if(d<gap){gap=d;best=k}}
      if(best<0)continue;
      const x=i.x+wide(i.s.slice(0,best+1))*u;out.push({...i,s:i.s.slice(0,best),w:x-i.x});i={...i,s:i.s.slice(best+1),x:Math.max(x,b),w:i.x+i.w-x}
    }
    out.push(i)
  }
  return out
}
const newEntry=(sec,no)=>({sec,no,goal:'',in:[],why:[],who:[]});

/* pages: [{items,width}] → 읽은 사실. 본문과 맨 뒤 요약을 따로 읽어 서로 맞춰 본다. */
function read(pages){
  const D={type:'',address:'',at:'',scope:'',body:[],sum:null,owners:null,front:[],warn:[],pages:0,ended:false,sections:{}},seen=new Set();
  let sec='',cols=null,e=null,total=0,titles=new Set();
  for(const pg of pages){
    const S=(pg.width||595)/595,L=rowsOf(pg.items,pg.width);D.pages++;
    if(L.some(r=>/주요등기사항요약\(참고용\)/.test(flat(r.t)))){readSummary(L,S,D);continue}
    for(const r of L){
      const t=r.t,f=flat(t);
      if(/^열람일시|^발행일|^발급일/.test(f)){D.at=D.at||f;const n=f.match(/(\d+)\/(\d+)$/);if(n){seen.add(+n[1]);total=+n[2]}continue}
      let m=f.match(/^(\d+)\/(\d+)$/);if(m){seen.add(+m[1]);total=+m[2];continue}
      if(/등기사항(전부|일부)?증명서\(/.test(f)){D.scope=(f.match(/\(([^)]+)\)/)||[])[1]||'';continue}
      m=t.match(/^\[\s*(집합건물|건물|토지)\s*\]\s*(.+)/);
      if(m&&r.c[0].x<60*S&&sec!=='목록'){D.type=D.type||m[1];D.address=D.address||m[2].trim();titles.add(flat(m[2]));continue}
      if(m&&titles.has(flat(m[2])))continue;
      if(/【/.test(f)||/】/.test(f)){
        if(/표제부/.test(f))D.front.push(t);
        cols=null;e=null;
        if(/표제부/.test(f))sec='표';else if(/갑구/.test(f)){sec='갑';D.sections.갑=true}else if(/을구/.test(f)){sec='을';D.sections.을=true}else sec='목록';
        if(sec!=='표')D.front.push('');continue
      }
      if(/^--?이하여백/.test(f)||/이하여백/.test(f)){D.ended=true;e=null;sec='끝';continue}
      if(sec==='표'){D.front.push(t);continue}
      if(sec!=='갑'&&sec!=='을')continue;
      if(/^순위번호/.test(f)){cols=colsOf(r,S);if(!cols)D.warn.push('cols');continue}
      if(/기록사항없음/.test(f))continue;
      if(!cols)continue;
      const c=['','','','',''];
      for(const i of cut(r.c,cols,S)){let k=0;while(k<4&&i.x>=cols[k])k++;c[k]+=(c[k]&&i.s.trim()?' ':'')+i.s}
      const no=flat(c[0]);
      if(/^\d+(-\d+)?$/.test(no)){e=newEntry(sec,no);D.body.push(e)}
      if(!e){if(c.some(x=>x.trim()))D.warn.push('orphan');continue}
      e.goal+=flat(c[1]);if(c[2].trim())e.in.push(c[2].trim());if(c[3].trim())e.why.push(c[3].trim());if(c[4].trim())e.who.push(c[4].trim())
    }
  }
  D.missing=[];for(let i=1;i<=total;i++)if(!seen.has(i))D.missing.push(i);
  D.total=total;const m=D.at.match(/(\d{4})[년\/.-](\d{1,2})[월\/.-](\d{1,2})/);D.day=m?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):'';
  D.ok=!!D.type&&(D.body.length>0||!!D.sum);
  return D
}
function readSummary(L,S,D){
  const sum=D.sum||(D.sum=[]);let part=0,c=null,e=null,own=null;D.owners=D.owners||[];D.sumParts=D.sumParts||{};
  for(const r of L){
    const f=flat(r.t);let m;
    if((m=r.t.match(/^\[\s*(집합건물|건물|토지)\s*\]\s*(.+)/))){D.type=D.type||m[1];D.address=D.address||m[2].trim();continue}
    if(/^\[참고사항\]/.test(f)){part=0;continue}
    if((m=f.match(/^([123])\.(소유지분현황|소유지분을제외한|\(근\)저당권)/))){part=+m[1];D.sumParts[part]=true;c=null;e=null;continue}
    if(/^출력일시/.test(f)){D.sumEnd=true;continue}
    if(!part)continue;
    if(part===1){
      if(/등기명의인/.test(f)){const n=r.c.find(i=>/주민/.test(i.s));c=n?n.x-3*S:null;continue}
      if(c==null||/기록사항없음/.test(f))continue;
      const nm=r.c.filter(i=>i.x<c).map(i=>i.s).join(' ').trim(),id=r.c.some(i=>/\d{6}-/.test(i.s)||(i.x>=c&&i.x<c+70*S&&/\d{3,}/.test(i.s)));
      if(id||(nm&&!own)){own={n:'',share:''};D.owners.push(own)}
      if(own){own.n+=nm;const sh=r.c.filter(i=>i.x>=c+70*S&&i.x<c+145*S).map(i=>flat(i.s)).join('').match(/단독소유|[\d.]+분의[\d.]+/);if(sh)own.share=sh[0]}
      continue
    }
    if(/^순위번호/.test(f)){c=sumColsOf(r,S);if(!c)D.warn.push('sumcols');continue}
    if(/기록사항없음/.test(f)||!c)continue;
    const x0=c.goal-45*S,x1=c.in-20*S,x2=c.in+55*S,x3=c.own-9*S;r.c=cut(r.c,[x1,x2+8*S,x3+8*S],S);
    const no=flat(r.c.filter(i=>i.x<x0+4*S&&/^\s*\d+(-\d+)?\s*$/.test(i.s)).map(i=>i.s).join(''));
    if(/^\d+(-\d+)?$/.test(no)){e=newEntry(part===2?'갑':'을',no);sum.push(e)}
    if(!e)continue;
    e.goal+=flat(r.c.filter(i=>i.x>=x0-2*S&&i.x<x1&&!(/^\s*\d+(-\d+)?\s*$/.test(i.s)&&i.x<x0+4*S)).map(i=>i.s).join(''));
    const a=r.c.filter(i=>i.x>=x1&&i.x<x2).map(i=>i.s).join(' ').trim(),w=r.c.filter(i=>i.x>=x2&&i.x<x3).map(i=>i.s).join(' ').trim();
    if(a)e.in.push(a);if(w)e.who.push(w)
  }
  for(const o of D.owners){o.n=o.n.replace(/\s*\d{6}\s*-\s*[\d*]+.*$/,'').replace(/\(\s+/g,'(').replace(/\s+\)/g,')').trim();const m=o.n.match(/\((소유자|공유자|수탁자|합유자)\)/);o.role=m?m[1]:'';if(m)o.n=o.n.replace(m[0],'').trim()}
}

/* 본문의 "n번 … 말소"를 따라가며 지워진 것을 표시한다. 이름이 맞지 않거나 일부만 지운 것은 지우지 않고 doubt로 남긴다. */
function settle(body){
  const at=(sec,no)=>body.filter(e=>e.sec===sec&&e.no===no).at(-1);
  for(const e of body){e.kind=kindOf(e.goal);e.off=false}
  for(const e of body){
    const g=e.goal;if(!/말소/.test(g)&&!/회복/.test(g))continue;
    const refs=[...g.matchAll(/(\d+(?:-\d+)?)번(.*?)(?=\d+(?:-\d+)?번|$)/g)];
    let name='';e.wipe=true;
    // "2번압류, 3번압류 등기말소"처럼 이름을 뒤에 한 번만 쓰기도 해서 뒤에서부터 본다.
    for(const r of refs.reverse()){
      const own=r[2].replace(/말소|[,·및]|\s/g,'').replace(/^등기$/,'');if(own)name=own;
      const x=at(e.sec,r[1]);if(!x)continue;
      if(/회복/.test(g)){x.off=false;x.trustOff=false;x.doubt=true;continue}
      if(/일부|변경|경정|질권/.test(name)&&!/일부|변경|경정|질권/.test(x.goal)||/이전/.test(name)&&!/이전/.test(x.goal)){x.doubt=true;continue}
      if(/신탁/.test(name)&&x.kind==='trust'&&/이전|보존|지분/.test(x.goal)&&!/이전/.test(name)){x.trustOff=true;continue}
      const k=kindOf(name);
      if(name&&k!==x.kind&&!(k==='own'&&x.kind==='trust')){x.doubt=true;continue}
      x.off=true
    }
  }
  return body
}
const parent=no=>no.split('-')[0];
/* 지금 남아 있는 등기. 본문과 요약 가운데 하나라도 남아 있다고 하면 남긴다. */
function live(D){
  const body=settle(D.body.map(e=>({...e}))),out=[],diff=[];
  const inBody=body.filter(e=>!e.off&&!e.wipe&&!(e.kind==='trust'&&e.trustOff)&&!['own','fix',null].includes(e.kind));
  const base=x=>!x.no.includes('-')||/^(ban|pledge|other|hold|inject|seize)$/.test(x.kind);
  const change=x=>/^\d+(-\d+)?번/.test(x.goal)&&x.kind!=='pledge'||x.no.includes('-')&&/변경|경정|이전$/.test(x.goal);
  const put=(x,from)=>{const o=out.find(e=>e.sec===x.sec&&e.no===x.no);if(o){o.from.push(from);if(o.kind!==x.kind)diff.push(x);o.sum=x;return}
    out.push({sec:x.sec,no:x.no,goal:x.goal,kind:x.kind,day:dateOf(x.in.join(' ')),amount:AMOUNT[x.kind]?moneyOf(x.who.join(' '),AMOUNT[x.kind]):undefined,who:whoOf(x.who),joint:/공동담보/.test(flat(x.who.join(''))),doubt:!!x.doubt,from:[from],body:from==='body'?x:null,sum:from==='sum'?x:null})};
  const rest=inBody.filter(x=>!change(x)&&base(x));
  for(const x of rest)put(x,'body');
  const sum=D.sum?D.sum.map(e=>({...e,kind:kindOf(e.goal)})):null;
  if(sum)for(const x of sum)if(!change(x)&&!['own','fix'].includes(x.kind))put(x,'sum');
  // 바뀐 금액과 권리자는 순위가 가장 뒤인 것을 쓴다.
  for(const x of [...inBody.filter(change),...(sum||[]).filter(change)]){
    const o=out.find(e=>e.sec===x.sec&&e.no===((x.goal.match(/^(\d+(?:-\d+)?)번/)||[])[1]||parent(x.no)));if(!o)continue;
    const a=AMOUNT[o.kind]&&moneyOf(x.who.join(' '),AMOUNT[o.kind]);
    if(a!=null){o.amount=a;o.changed=true}
    if(/이전/.test(x.goal)){const w=whoOf(x.who);if(w)o.who=w}
  }
  if(sum&&D.body.length)for(const o of out){
    // 신탁과 금지사항은 요약의 2번 표에 따로 안 나올 수 있어 본문만 믿는다.
    if(o.from.length<2&&!['trust','ban','other','pledge'].includes(o.kind)){o.doubt=true;diff.push(o)}
    else if(o.body&&o.sum&&!o.changed&&AMOUNT[o.kind]){const a=moneyOf(o.sum.who.join(' '),AMOUNT[o.kind]);if(a!==o.amount&&a!=null){if(o.amount==null)o.amount=a;else{o.doubt=true;diff.push(o)}}}
  }
  return {list:out,diff,past:body.filter(e=>e.off&&!['own','fix','other',null].includes(e.kind)).map(e=>({kind:e.kind,no:e.no,day:dateOf(e.in.join(' '))})).concat(body.filter(e=>e.trustOff).map(e=>({kind:'trust',no:e.no,day:dateOf(e.in.join(' '))}))),body}
}
function ownerOf(D,body){
  if(D.owners?.length)return {list:D.owners.map(o=>({n:o.n,share:o.share,role:o.role})),sure:true};
  const o=body.filter(e=>!e.off&&(e.kind==='own'||e.kind==='trust')&&!e.no.includes('-')).at(-1);
  if(!o||/일부|지분/.test(o.goal)&&!/전원|전부/.test(o.goal)||/변경|경정/.test(o.goal))return {list:[],sure:false};
  const cut=s=>s.replace(/\s*\d{6}\s*-\s*[\d*]+.*$/,'').trim(),one=o.who.map(l=>l.match(/^(?:소유자|수탁자)\s*(.+)/)).find(Boolean);
  if(one)return {list:[{n:cut(one[1]),share:'단독소유',role:/신탁/.test(o.goal)?'수탁자':'소유자'}],sure:true};
  const L=[];let share='';for(const l of o.who){const s=flat(l).match(/^지분(\S+분의[\d.]+)/);if(s){share=s[1];continue}if(/\d{6}\s*-\s*[\d*]/.test(l)){L.push({n:cut(l),share,role:'공유자'});share=''}}
  return {list:L,sure:L.length>0}
}

/* 뜻과 할 일. use는 buy(매매) 또는 rent(전세·월세). 단계: stop 풀리기 전에는 돈을 보내지 말 것, care 확인하고 갈 것 */
const SAY={
  auction:['stop','경매나 공매가 시작된 집','집이 다른 사람에게 넘어갈 수 있어요.','취하되고 등기가 지워지기 전에는 계약하지 마세요.'],
  bankrupt:['stop','집주인의 회생이나 파산','집주인이 마음대로 계약하지 못할 수 있어요.','법원 허가가 있는지 변호사와 먼저 확인하세요.'],
  notice:['stop','소유권 소송 예고','소유권을 다투는 소송이 있었다는 표시예요.','소송이 끝났는지 서류로 확인하세요.'],
  pre:['stop','가등기','먼저 약속한 사람이 있어 소유권을 잃을 수 있어요.','가등기를 지운 뒤에 계약하세요.'],
  inject:['stop','가처분','이 집을 두고 다툼이 있어 팔거나 빌려주는 것이 뒤집힐 수 있어요.','가처분을 지운 뒤에 계약하세요.'],
  hold:['stop','가압류','빚을 받으려는 사람이 집을 묶어 두었어요.','빚을 갚고 등기를 지운 뒤에 계약하세요.'],
  seize:['stop','압류','밀린 세금이나 빚 때문에 집이 묶여 있어요.','갚고 등기를 지운 뒤에 계약하세요.'],
  buyback:['stop','환매 약속','판 사람이 집을 다시 사 갈 수 있어요.','기간이 끝났는지 보고 지운 뒤에 계약하세요.'],
  trust:['stop','신탁된 집','등기부의 주인이 신탁회사라 원래 집주인 혼자 계약할 수 없어요.','등기소에서 신탁원부를 떼고, 신탁회사의 동의를 글로 받으세요.'],
  tenant:['stop','임차권등기','보증금을 돌려받지 못한 세입자가 있어요.',{buy:'남은 보증금을 떠안을 수 있어요. 돌려주고 지운 것을 확인하세요.',rent:'나보다 먼저 받을 사람이에요. 지워지기 전에는 계약하지 마세요.'}],
  mortgage:['care','근저당',{buy:'집을 담보로 잡은 빚이에요. 갚지 않으면 내가 떠안아요.',rent:'내 보증금보다 먼저 돌려받는 빚이에요.'},{buy:'잔금 날 갚고 지우는 것을 특약에 적고, 은행에서 남은 빚을 확인하세요.',rent:'아래에 보증금을 넣어 집값과 비교해 보세요.'}],
  pledge:['care','근저당에 걸린 질권','근저당을 가진 곳이 그 권리를 다시 담보로 맡겼어요.','근저당을 지울 때 질권을 가진 곳의 동의도 필요한지 물어보세요.'],
  jeonse:['care','전세권',{buy:'먼저 들어온 세입자의 전세금이 걸려 있어요.',rent:'나보다 먼저 돌려받을 전세금이 있어요.'},'잔금 날 전세금을 돌려주고 지우는 것을 특약에 적으세요.'],
  land:['care','지상권이나 지역권','다른 사람이 땅을 쓸 권리가 있어요.','어디까지 쓰는지와 지울 수 있는지 물어보세요.'],
  ban:['care','금지사항','정해진 기간에 팔거나 담보로 잡지 못할 수 있어요.','등기부에 적힌 금지 내용을 그대로 읽어 보세요.'],
  other:['care','뜻을 정하지 못한 등기','앱이 판단하지 못한 등기예요.','이 순위번호를 중개사나 법무사에게 물어보세요.']};
const pick=(x,use)=>typeof x==='string'?x:x[use];
function judge(D,use='buy',today=''){
  const L=live(D),own=ownerOf(D,L.body),items=[],notes=[];
  for(const o of L.list){const s=SAY[o.kind]||SAY.other;items.push({kind:o.kind,level:s[0],title:o.kind==='other'?o.goal:s[1],goal:o.goal,where:o.sec+'구 '+o.no+'번',day:o.day,amount:o.amount,who:o.who,joint:o.joint,doubt:o.doubt,why:pick(s[2],use),todo:pick(s[3],use)})}
  if(own.list.some(o=>o.role==='수탁자'||/신탁(주식회사)?$|신탁㈜/.test(flat(o.n)))&&!items.some(i=>i.kind==='trust')){const s=SAY.trust;items.push({kind:'trust',level:s[0],title:s[1],where:'소유자 칸',why:s[2],todo:s[3]})}
  const front=D.front.map(flat).join('\n');
  if(own.list.length>1)items.push({kind:'co',level:'care',title:'집주인이 '+own.list.length+'명',where:'갑구',why:'한 사람하고만 계약하면 문제가 될 수 있어요.',todo:'모두 나오거나, 안 나온 사람의 위임장과 인감증명서를 받으세요.'});
  const sep=(front.match(/별도등기있음/g)||[]).length-(front.match(/별도등기(전부)?말소/g)||[]).length;
  if(sep>0)items.push({kind:'sep',level:'care',title:'땅에 따로 걸린 등기',where:'표제부',why:'건물 등기부에 안 나오는 빚이 땅에 있을 수 있어요.',todo:'토지 등기부도 떼어 보세요.'});
  if(D.type==='집합건물'&&front.includes('전유부분')&&!/대지권의표시|대지권종류/.test(front))items.push({kind:'noland',level:'care',title:'땅 지분이 안 보여요',where:'표제부',why:'건물만 있고 땅에 대한 권리가 없을 수 있어요.',todo:'새 아파트라 늦어지는 것인지 중개사에게 확인하세요.'});
  const unit=(front.split('전유부분의건물의표시')[1]||'').split('대지권의표시')[0];
  if(/근린생활|사무소|사무실|점포|업무시설|창고/.test(unit))items.push({kind:'use',level:'care',title:'집이 아닌 용도로 적힘',where:'표제부',why:'주택 대출이나 보증보험이 안 될 수 있어요.',todo:'건축물대장에서 용도를 확인하세요.'});
  if(D.type==='건물')notes.push('건물 등기부예요. 땅은 따로 있으니 토지 등기부도 떼어 보세요.');
  if(D.type==='토지')notes.push('토지 등기부예요. 건물이나 집합건물 등기부도 떼어 보세요.');
  // 읽기가 온전한지. 하나라도 걸리면 "찾지 못했다"는 말을 쓰지 않는다.
  const gaps=[];
  if(D.missing?.length)gaps.push('빠진 쪽이 있어요: '+D.missing.join(', ')+'쪽');
  if(D.body.length&&!D.sections.갑)gaps.push('갑구를 읽지 못했어요.');
  if(D.body.length&&!D.ended)gaps.push('마지막 쪽까지 읽지 못했어요.');
  if(!D.body.length)gaps.push('요약 쪽만 읽었어요. 본문도 함께 넣어야 정확해요.');
  if(D.warn.length)gaps.push('읽지 못한 칸이 있어요.');
  if(L.diff.length)gaps.push('본문과 요약이 다르게 읽힌 등기가 있어요.');
  if(items.some(i=>i.doubt)&&!L.diff.length)gaps.push('일부만 지워졌거나 되살린 등기가 있어요.');
  if(!D.sum&&D.body.length)notes.push('맨 뒤 요약 쪽이 없어 본문만 읽었어요. 줄이 그어진 등기와 맞는지 봐 주세요.');
  if(items.some(i=>AMOUNT[i.kind]&&i.amount==null))gaps.push('금액을 읽지 못한 등기가 있어요.');
  if(!own.sure)gaps.push('집주인 이름을 읽지 못했어요.');
  const age=D.day&&today?Math.round((Date.parse(today)-Date.parse(D.day))/864e5):null;
  const order={stop:0,care:1};items.sort((a,b)=>order[a.level]-order[b.level]);
  return {type:D.type,address:D.address,day:D.day,age,owners:own.list,items,notes,gaps,past:L.past,stop:items.filter(i=>i.level==='stop').length,care:items.filter(i=>i.level==='care').length,debt:debtOf(items)}
}
// 먼저 돌려받을 돈의 합. 금액을 하나라도 못 읽었으면 known이 거짓이다.
function debtOf(items){const L=items.filter(i=>['mortgage','jeonse','tenant'].includes(i.kind));return {sum:L.reduce((s,i)=>s+(i.amount||0),0),n:L.length,known:L.every(i=>i.amount!=null)}}
/* 전세보증금과 비교하기(원). 주택도시보증공사 전세보증금반환보증: 선순위채권은 집값의 60% 이내, 보증금을 더해 집값의 90% 이내. 2026-12-23 확인
   https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp */
const HUG={prior:60,all:90,at:'2026.12.23',url:'https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp?tabMenu=Y'};
function weigh(debt,deposit,price){
  if(!(price>0)||!(deposit>=0)||!(debt>=0))return null;const all=debt+deposit;
  return {all,priorOver:debt*100>price*HUG.prior,allOver:all*100>price*HUG.all,above:all>price,room:price-all,pct:Math.ceil(all*1000/price)/10}
}

/* 사진에서 읽은 줄. 숫자는 2를 9로 읽는 일이 잦아 금액과 순위번호는 쓰지 않는다. 등기 종류만 찾고 나머지는 사람이 서류를 보고 확인한다. */
const SEEN=/^[^가-힣]{0,12}(\d{1,3}번)?(강제경매|임의경매|경매개시|공매공고|예고등기|소유권이전(?:청구권|담보)?가?등?기?가등기|소유권이전청구권가|가등기|가처분|가[압암입]류|[압암입]류|환매특약|금지사항|파산|회생|근저당권|저당권|주택임차권|임차권|전세권|지상권|지역권|신탁)(.*)/;
function readPhoto(lines){
  const F=lines.map(flat).filter(Boolean),all=F.join('\n'),kinds=new Set();
  F.forEach((f,i)=>{
    const m=f.match(SEEN);if(!m||/^자/.test(m[3])||/저당권및|이외의권리/.test(f))return;
    if(/말소/.test(f)||/^기?말소/.test(F[i+1]||'')||m[1]&&/변경|이전/.test(m[3].slice(0,6)))return;
    const w=m[2].replace(/[암입]류/,'압류');kinds.add(/^(강제|임의)?경매/.test(w)?'auction':/^소유권이전/.test(w)?'pre':kindOf(w))
  });
  return {sum:/요약\(?참고용|등기사항요약/.test(all),deed:/등기사항|순위번호|등기목적|고유번호|갑구|을구|【/.test(all),kinds:[...kinds]}
}
function judgePhoto(P,use='buy'){
  const kinds=[...new Set(P.flatMap(p=>p.kinds))],order={stop:0,care:1};
  const items=kinds.map(k=>{const s=SAY[k]||SAY.other;return {kind:k,level:s[0],title:s[1],why:pick(s[2],use),todo:pick(s[3],use)}}).sort((a,b)=>order[a.level]-order[b.level]);
  return {items,body:P.some(p=>!p.sum),debt:{sum:0,n:kinds.filter(k=>['mortgage','jeonse','tenant'].includes(k)).length,known:false}}
}
const KNAME=Object.fromEntries(Object.entries(SAY).map(([k,v])=>[k,v[1]]));
// 할 일 메모로 옮길 글. 종류와 건수만 담는다. 서류에서 읽은 글(이름, 주소, 금액, 등기 목적)은 넣지 않는다.
const SHORT={auction:'경매나 공매',bankrupt:'회생이나 파산',notice:'소유권 소송 예고',buyback:'환매 약속',trust:'신탁',pledge:'근저당에 걸린 질권',other:'물어볼 등기',co:'공동 소유',sep:'토지 별도 등기',noland:'대지권 확인',use:'주택이 아닌 용도'};
function brief(items,counted=true){
  const L=[];for(const {kind:k} of items){const o=L.find(o=>o.k===k);if(o)o.n++;else L.push({k,t:SHORT[k]||KNAME[k]||SHORT.other,n:1})}
  return {kinds:L,text:L.map(o=>o.t+(counted&&KNAME[o.k]&&o.k!=='trust'?' '+o.n+'건':'')).join(', ')}
}
const api={brief,read,judge,readPhoto,judgePhoto,weigh,HUG,KNAME,kindOf,moneyOf,AMOUNT};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HMDeed=api;
})(typeof window!=='undefined'?window:globalThis);
