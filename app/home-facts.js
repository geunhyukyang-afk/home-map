// 집을 눌렀을 때 보이는 이야기, 건물, 주변. 모두 공공 자료에 적힌 사실만 쓰고, 없는 값은 "확인 필요"로 남긴다.
// 자료를 만드는 곳은 auto/facts, 파일 모양은 auto/facts/README.md에 있다.
(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString();
const plain=t=>String(t||'').replace(/[\s()\[\]·,.\-]|아파트|단지/g,'').toLowerCase();
const soft=path=>window.X_factJSON(path).catch(()=>undefined);
// 파일이 없는 지역이 섞인 자료는 있는 지역만 받는다(index.html의 factPart).
const part=(folder,sg)=>window.X_factPart(folder,sg).catch(()=>undefined);
const FAR=1500,NEAR=500,WIDE=1000,TILE=5000;
// 버스가 서지 않는 점(미정차, 경유, 가상 정류장), 시험용 이름, 아직 없는 곳(예정, 가칭)은 가장 가까운 곳과 개수에서 뺀다. 자료 파일은 그대로 둔다.
// "(구)"처럼 옛 이름이 붙은 곳과 "(임시)" 정류장은 실제로 서는 곳이라 그대로 센다.
const GHOST={b:/미정차|\((?:미)?경유\)$|\(가상[^)]*\)|^가상정류장|^임시노선$|test|테스트|\(예정\)|^명칭예정지$|\(가칭\)/i,k:/\(가칭\)|^임시소공원\d*$|^예정$/};
const counted=(k,name)=>!GHOST[k]?.test(String(name||''));

// ── 거리 ──
const metres=(a,b)=>{const r=Math.PI/180,s=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742000*Math.asin(Math.sqrt(s))};
// 실제 걷는 시간 자료는 역과 학교에만 있다. 나머지와, 걷는 길을 찾지 못한 학교는 직선거리로 대신하고 "직선 약"이라고 밝힌 뒤
// 카카오맵 길찾기로 잇는다(근혁 님 결정 2026-12-24). 단지 위치가 어림이면 100m, 아니면 50m로 끊는다.
const far=(m,rough)=>{const by=rough?100:50,v=Math.max(by,Math.round(m/by)*by);return '직선 약 '+(v<1000?v+'m':(v/1000).toFixed(1).replace(/\.0$/,'')+'km')};
const way=(a,x,by,t='길찾기')=>window.X_road?.link(a.n||'집',a.ll,x.name,x.ll,by,t)||'';
const onFoot=(min,rough)=>'걸어서 약 '+min+'분'+(rough?' (대략 위치)':'');
// 둘레 1.5km가 걸치는 칸. 한 칸은 0.05도다.
function tilesOf(ll){
 const y=ll[0]*1e5,x=ll[1]*1e5,dy=FAR/1.11,dx=dy/Math.cos(ll[0]*Math.PI/180),out=[];
 for(let i=Math.floor((y-dy)/TILE);i<=Math.floor((y+dy)/TILE);i++)for(let j=Math.floor((x-dx)/TILE);j<=Math.floor((x+dx)/TILE);j++)out.push([i,j]);
 return out
}

// ── 건물 ──
// 관리사무소 자료와 건축물대장은 법정동과 지번이 모두 같을 때만 잇는다. 한 지번에 여럿이면 이름까지 같아야 한다.
function managedOf(a,codes,rows){
 let L=(Array.isArray(rows)?rows:[]).filter(m=>m.l===a.jb&&codes.includes(m.b));
 if(L.length>1)L=L.filter(m=>plain(m.n)===plain(a.n0||a.n));
 return L.length===1?L[0]:null
}
// 다시 지어 지번이 바뀐 단지와 산 번지는 관리사무소가 적은 지번이 거래 신고와 다르다(서초그랑자이는 1757, 관리사무소 자료는 1335).
// 지번으로 못 찾으면 같은 법정동에서 이름이 꼭 같은 관리사무소 자료가 하나뿐이고 세대수가 같을 때만 잇는다. 세대수를 모르는 새 단지는 지은 해가 같아야 한다.
// 세대수가 달라도 사용승인 달이 같고 관리사무소가 더 많은 세대를 맡으면 여러 지번에 걸친 한 단지다(임대동, 옆 지번의 동). 다만 관리사무소가 적은 지번에
// 다른 단지가 있으면 두 곳을 합친 세대수가 관리사무소의 수와 같을 때만 잇는다(봉천동 1560-61의 238세대와 1560-62의 136세대를 함께 맡은 374세대).
const alike=(p,q)=>Math.abs(p-q)<=Math.max(5,p*.05);
function namedOffice(a,codes,rows,hh,base,homes){
 const me=plain(a.n0||a.n),L=me.length<2?[]:(Array.isArray(rows)?rows:[]).filter(m=>codes.includes(m.b)&&plain(m.n)===me);
 if(L.length!==1)return null;
 const m=L[0],y=Number(String(m.u||'').slice(0,4));
 if(!(hh&&m.hh))return a.yr&&y&&Math.abs(a.yr-y)<=1?m:null;
 if(alike(hh,m.hh))return m;
 if(!(base?.built&&base.built===m.u&&m.hh>hh))return null;
 const beside=m.l?(homes?.[m.b]?.[1]||[]).filter(x=>x[2]===1&&x[0]===m.l&&x[0]!==a.jb):[];
 return !beside.length||alike(hh+beside.reduce((n,x)=>n+(x[4]||0),0),m.hh)?m:null
}
function townCodes(a,homes){
 const words=String(a.rg||'').split(' '),last=words.at(-1),dong=words.slice(2).join(' ');
 const L=Object.entries(homes||{}).filter(([,v])=>v[0].split(' ').at(-1)===last);
 if(new Set(L.map(([,v])=>v[0])).size<2)return L.map(([c])=>c);
 // 한 시군구에 이름이 같은 리가 둘이면(화원읍 본리리, 옥포읍 본리리) 지역 이름으로 가리고, 못 가리면 그 지번의 단지가 한 곳에만 있을 때 그곳으로 본다.
 const M=L.filter(([,v])=>v[0]===dong),N=M.length?M:L.filter(([,v])=>(v[1]||[]).some(x=>x[0]===a.jb));
 return M.length||N.length===1?N.map(([c])=>c):[]
}
// 이름에 든 번호가 하나도 겹치지 않거나(금호1과 금호6), 번호가 없으면 한쪽 이름이 다른 쪽에 들어 있지 않을 때 다른 단지 이름으로 본다.
const digits=t=>new Set(String(t||'').match(/\d+/g)||[]),bare=t=>plain(t).replace(/맨션|타운|빌라|주택|\d+차?|[a-z]?동$/g,'');
function otherName(x,y){
 const p=digits(x),q=digits(y);
 if(p.size&&q.size)return ![...p].some(n=>q.has(n));
 const u=bare(x),v=bare(y);return !u||!v||!(u.includes(v)||v.includes(u))
}
// 관리사무소의 이름과 세대수가 같은 법정동 다른 지번의 단지와 꼭 같으면 그 단지의 관리사무소다(평내동 661에 적힌 e편한세상 평내 메트로원은 667의 단지).
const twin=(m,a,codes,homes)=>!!m.hh&&(codes||[]).some(c=>(homes?.[c]?.[1]||[]).some(x=>x[0]!==a.jb&&x[4]&&alike(x[4],m.hh)&&plain(x[1])===plain(m.n)));
const otherHome=(m,base,a,codes,homes)=>otherName(m.n,a.n0||a.n)&&otherName(m.n,base?.name||a.n0||a.n)&&(!!(m.hh&&base?.hh&&m.hh*1.5<base.hh&&m.u&&base.built&&m.u!==base.built)||twin(m,a,codes,homes));
async function building(a){
 const kind=window.X_kindOf(a);
 if(!/^\d{5}$/.test(a.sg||'')||!a.jb)return {base:null,soon:false};
 const [base,homes,managed,ledger,renew,office]=await Promise.all([window.X_loadFacts(a),soft('homes/'+a.sg),kind==='apt'?part('managed',a.sg):null,part('ledger',a.sg),part('renew',a.sg),kind==='apt'?part('office',a.sg):null]);
 const codes=townCodes(a,homes),found=codes.map(c=>ledger?.[c]?.[a.jb]).filter(Boolean);let m=managedOf(a,codes,managed);
 // 같은 지번의 다른 단지 관리사무소는 잇지 않는다(장미2차 자리에 장미3차). 맡은 세대수가 단지 목록의 3분의 2가 안 되고, 지은 달이 다르고,
 // 이름까지 다른 단지를 가리킬 때만 그렇게 본다. 단지의 일부만 맡은 관리사무소(임대동, 1차만)는 그대로 잇고 맡은 세대수를 밝힌다(facts의 wide).
 if(m&&otherHome(m,base,a,codes,homes))m=null;
 const hh=base?.hh||a.hh;let far=false;
 // 이름으로 이은 관리사무소가 옆 지번까지 맡아 세대수가 다르면(far) 이 지번의 주차 대수와 승강기 수는 건축물대장 값을 먼저 쓴다.
 if(!m){m=namedOffice(a,codes,managed,hh,base,homes);far=!!(m&&hh&&m.hh&&!alike(hh,m.hh))}
 // 건축물대장은 관리사무소 자료가 없는 지번만 받지만, 둘 다 있으면 관리사무소가 적지 않은 칸을 대장 값으로 채운다.
 let l=found.length===1?found[0]:null;
 // 세대수가 서로 다르면 같은 지번의 다른 건물이 섞였다는 뜻이라 쓰지 않는다.
 if(l&&hh&&l.hh&&Math.abs(l.hh-hh)>Math.max(1,hh*.05))l=null;
 const [fees,floors]=await Promise.all([m?part('fees',a.sg):null,base?.no?soft('floors/'+a.sg):null]);
 // 건축물대장은 며칠에 걸쳐 채운다. 아직 묻지 않은 지번은 없다고 말하지 않는다.
 const soon=(!m||far)&&!codes.some(c=>ledger?.[c]&&a.jb in ledger[c]);
 // 정비사업 구역은 이름으로 이은 것이라 법정동과 지번이 같고, 다시 짓기 전의 건물일 때만 쓴다. 없다고 구역 밖이라는 뜻은 아니다.
 const zones=codes.map(c=>renew?.[c]?.[a.jb]).filter(Boolean),built=Number(String(base?.built||m?.u||a.yr||'').slice(0,4));
 // 관리사무소가 적은 홈페이지와 걷는 시간은 단지마다 따로 받아 며칠에 걸쳐 채운다. 아직 없는 단지는 줄을 만들지 않는다.
 const fee=fees?.[m?.k];
 return {base,m,l,soon,far,fee:fee||null,doubt:fee===0,floor:floors?.[base?.no]||null,renew:zones.length===1&&built&&built<=2005?zones[0]:null,desk:m&&Array.isArray(office?.[m.k])?office[m.k]:null}
}

// ── 주변 ──
async function around(a){
 if(!window.X_ridePoint(a.ll))return null;
 const [walk,schools,big,kinder,...squares]=await Promise.all([window.X_schoolOf(a).catch(()=>null),soft('schools'),soft('near/big'),soft('kinder'),...tilesOf(a.ll).map(async([i,j])=>[i,j,await soft('near/'+i+'_'+j)])]);
 const got={},put=(k,name,ll,more)=>{if(!counted(k,name))return;const m=metres(a.ll,ll);(got[k]??=[]).push({name,m,more,ll})};
 for(const [i,j,t] of squares)for(const [k,L] of Object.entries(t||{}))for(const [name,y,x,more] of L)put(k,name,[(i*TILE+y)/1e5,(j*TILE+x)/1e5],more);
 if(got.k)for(const x of got.k)if(!/(공원|산|숲|광장|정원|동산|마당|터|원|길|천)\)?$/.test(x.name))x.name+=' 공원';
 for(const [name,kind,,lat,lng] of schools||[])if(Math.abs(lat-a.ll[0])<.03&&Math.abs(lng-a.ll[1])<.04)put({초등학교:'es',중학교:'ms',고등학교:'hs'}[kind],name,[lat,lng]);
 for(const [name,lat,lng,open] of kinder||[])if(Math.abs(lat-a.ll[0])<.03&&Math.abs(lng-a.ll[1])<.04)put('y',name,[lat,lng],open);
 for(const [name,lat,lng,kind] of big||[])if(Math.abs(lat-a.ll[0])<.12&&Math.abs(lng-a.ll[1])<.15)put(kind==='종합병원'?'gh':'gs',name,[lat,lng],kind);
 for(const k in got)got[k].sort((x,y)=>x.m-y.m);
 // 칸을 하나라도 못 받으면 "없음"이라고 말하지 않는다. 바다나 산처럼 원래 빈 칸(null)은 괜찮다.
 return {walk,got,ok:squares.every(s=>s[2]!==undefined)&&squares.some(s=>s[2]),schools:!!schools,big:!!big,kinder:!!kinder}
}

// ── 화면 ──
// 값 아래의 긴 덧글은 첫 문장만 보이고 나머지는 물음표 안으로 보낸다(terms.js의 X_cut).
const brief=(k,n)=>n&&typeof window==='object'&&window.X_cut&&String(n).replace(/<[^>]+>/g,'').length>38?window.X_cut(n,String(k).replace(/<[^>]+>/g,'')):n;
const row=(k,v,n,d)=>(n=brief(k,n),'<div><dt>'+k+'</dt><dd'+(d?' class="hfD"><span>'+v+'</span><span class="nb">'+d+'</span>':'>'+v)+(n?'<small>'+n+'</small>':'')+'</dd></div>');
const ym=t=>String(t).slice(0,4)+'년 '+Number(String(t).slice(4,6))+'월';
const won=n=>n>=10000?(Math.round(n/1000)/10).toFixed(1).replace(/\.0$/,'')+'만원':num(n)+'원';
const share=(park,hh)=>park&&hh?(Math.floor(park/hh*100)/100):0;
function facts(a,b){
 // 오피스텔은 대장의 세대수에 호실이 빠져 있어 세대수로도, 한 집당 주차를 셈하는 데도 쓰지 않는다.
 const s=b.base,m=b.m,l=b.l,f=b.floor,top=f?.[0]||(m?.top<=85?m.top:0)||l?.top||a.top||0;
 // 관리사무소가 맡은 세대수(count). 손으로 적은 값이라 가끔 틀린다(554세대 단지에 9세대, 261세대 단지에 2,610세대).
 // 자료를 만들 때 TV 수신료를 낸 집 수와 견줘 바로잡은 수가 있으면(관리비의 여덟째 값) 그 수를 쓰고, 맞지 않는다고 표시했거나(doubt)
 // 모든 동의 모든 층에 50세대가 넘어야 나오는 수면 모르는 것으로 둔다. 모를 때 관리비는 금액 대신 '확인 필요'로 적고(unsure), 주차는 단지 목록의 세대수로 나눈다.
 const count=b.fee?.[7]||(m?.hh&&!b.doubt&&!(m.d&&top>=5&&m.hh>Math.max(m.d,s?.dong||0)*top*50)?m.hh:0);
 const hh=s?.hh||count||a.hh||(window.X_kindOf(a)==='offi'?null:l?.hh)||null,used=s?.built||l?.u||m?.u||'';
 // 주차 대수는 같은 자료의 세대수로 나눈다. 관리사무소는 여러 지번을 함께 맡기도 해 단지 목록의 세대수와 다를 수 있다.
 // 한 집에 6대가 넘게 나오면 상가와 함께 쓰는 주차장이거나 잘못 적힌 값이라 한 집당 대수 대신 확인할 것을 적는다(crowd).
 const lot=b.far?l:null,own=!lot?.park&&!!m?.park;
 const old=Number(used?used.slice(0,4):a.yr)||0,park=lot?.park||m?.park||l?.park||0,each=share(park,own&&count||hh);
 return {hh,dong:s?.dong||m?.d||l?.d||null,used,old,age:old?new Date().getFullYear()-old:0,top,low:f&&f[1]!==f[0]?f[1]:0,deep:[m?.low,l?.low].find(x=>x>0&&x<=10)||0,park,
  each:(each<=6?each:0)||(m||l?0:Number(a.park)||0),crowd:each>6,own,wide:count&&hh&&Math.abs(count-hh)>Math.max(5,hh*.05)?count:0,fee:count?b.fee:null,mixed:!!b.fee?.[8],unsure:!!m&&(!!b.doubt||!!b.fee&&!count),
  heat:m?.heat||a.heat||'',// 6층부터는 승강기가 있는 것이 보통이라, 대장에 0으로 적힌 것은 빠뜨린 것으로 보고 묻게 한다.
  lift:lot?.lift||m?.lift||(l?l.lift||(top<6&&l.lift===0?0:null):null),// 구조는 건축물대장이 법으로 남긴 기록이라, 둘 다 있으면 대장의 값을 쓴다.
  frame:(l?.frame||m?.frame||'').replace(/구조$/,'')}
}
const feeTotal=f=>f[1]+f[2]+f[3];
// 관리사무소가 적은 홈페이지는 여러 단지가 함께 쓰는 서비스의 주소일 때만 누를 수 있게 한다. 단지가 따로 산 주소는 주인이 바뀌었을 수 있어 글로만 보인다.
// 아파트 홈페이지를 만들어 주는 곳과 카페처럼 주인이 바뀌지 않는 주소만 연결한다. 단지가 따로 산 주소는 기한이 지나 남의 것이 됐을 수 있다.
const WEB=/(^|\.)(apti\.co\.kr|ma-um\.co\.kr|aptner\.com|aptner\.co\.kr|gamis\.or\.kr|joyapt\.com|raybol\.net|kohom\.or\.kr|kohom\.co\.kr|xisnd\.co\.kr|i-sh\.co\.kr|aptree\.kr|aptree\.co\.kr|in-apt\.co\.kr|aptgate\.co\.kr|okhomeapt\.co\.kr|aptstory\.com|aptnet\.co\.kr|apt\.co\.kr|openapt\.seoul\.go\.kr|cafe\.naver\.com|cafe\.daum\.net|blog\.naver\.com|band\.us)$/;
function webRow(url){
 if(!/^https?:\/\/[^\s"'<>]+$/.test(url||''))return '';
 const shown=esc(url.replace(/^https?:\/\//,'')),host=url.replace(/^https?:\/\//,'').split(/[/:?#]/)[0];
 return WEB.test(host)?row('홈페이지','<a class="hfWeb" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">새 창으로 열기 ↗</a>',shown+'<br>관리사무소가 적은 주소예요.')
  :row('홈페이지',shown,'관리사무소가 적은 주소예요. 지금도 맞는지 확인하지 못해 연결하지 않았어요.')
}
const WALKS=['','5분 안','5~10분','10~15분','15~20분','20분 넘게'];
const told=(d,i)=>WALKS[d?.[i]]?'걸어서 '+WALKS[d[i]]:'';
const toldRail=d=>told(d,3)?[d[4],d[5],told(d,3)].filter(Boolean).map(esc).join(', '):'';
const PRICED='<a class="hfWeb" href="https://www.realtyprice.kr/" target="_blank" rel="noopener noreferrer"><span class="nb">부동산공시가격알리미</span> <span class="nb">열기 ↗</span></a>';
function buildingHTML(a,b){
 const v=facts(a,b),m=b.m,l=b.l,s=b.base,fee=v.fee,left=[],kr=window.X_kr,out=[];
 const need=(k,t,n)=>t?out.push(row(k,t,n)):left.push(k);
 need('사용승인',v.used?ym(v.used):v.old?v.old+'년':'',v.age>0?'지은 지 '+v.age+'년':'');
 need('세대수',v.hh?num(v.hh)+'세대':'',v.dong?num(v.dong)+'개 동':'');
 need('층수',v.top?(v.low?'동마다 '+v.low+'~':'')+v.top+'층':'',v.deep?'지하 '+v.deep+'층까지':'');
 // 관리사무소가 맡은 세대수가 단지와 다르면(임대동만, 옆 지번까지) 어느 관리사무소의 값인지 이름을 밝힌다.
 const whose=(m?.n?esc(m.n)+' ':'')+'관리사무소가 맡은';
 need('주차',v.park?num(v.park)+'대':v.each?'한 집에 '+v.each+'대':'',v.park&&v.each?'한 집에 '+v.each+'대'+(v.wide&&v.own?' ('+whose+' '+num(v.wide)+'세대 기준)':''):v.park&&v.crowd?'세대수에 비해 많아요. 상가나 오피스텔과 함께 쓰는지, 잘못 적힌 값인지 확인하세요.':'');
 need('난방',v.heat?esc(v.heat):'');
 need('승강기',v.lift?num(v.lift)+'대':v.lift===0?'없음':'',v.lift===0?'건축물대장에 적힌 것이 없어요.':'');
 // 뼈대 구조가 없어도 관리사무소가 적은 복도 유형(계단식, 복도식)이 있으면 그것을 보인다.
 need('구조',v.frame?esc(v.frame):m?.hall?esc(m.hall)+' (K-apt)':'',[v.frame&&m?.hall&&esc(m.hall),l?.quake&&'내진설계 적용'].filter(Boolean).join(' · '));
 need('건설사',m?.by?esc(m.by):'');
 // 세대수가 맞지 않아 나눌 수 없는 단지는 줄을 없애지 않고 까닭을 적는다.
 if(v.unsure)out.push(row('관리비','확인 필요','관리사무소 자료의 세대수가 맞지 않아 한 집당 값을 셈하지 못했어요. 집을 볼 때 물어보세요.'));
 else need('관리비',fee?'한 집에 '+won(feeTotal(fee)):'',fee?ym(fee[0])+'. '+(v.wide?whose+' '+num(v.wide)+'세대의 전체 금액을 나눈 값이라':'전체 금액을 세대수로 나눈 값이라')+' 면적에 따라 달라요.'+(v.mixed?' 세대수에 없는 집이나 상가 몫이 함께 들었을 수 있어요.':'')+(fee[6]>=6&&fee[4][0]!==fee[5][0]?'<br>적은 달 '+won(fee[4][0])+'('+Number(fee[4][1].slice(4))+'월), 많은 달 '+won(fee[5][0])+'('+Number(fee[5][1].slice(4))+'월)':''):'');
 if(b.renew){const r=b.renew,d=t=>String(t).slice(0,7).replace('-','.');out.push(row((r[1]||'정비사업')+' 단계',esc(r[0]),[r[5]?d(r[5])+' 구역 지정':'',r[3]?'새로 '+num(r[3])+'세대 계획':'',d(r[4])+' 기준'].filter(Boolean).join(' · ')+'<br>지금 단계는 구청이나 조합에 확인하세요.'))}
 if(m?.tel)out.push(row('관리사무소','<a class="hfTel" href="tel:'+esc(m.tel.replace(/\D/g,''))+'">'+esc(m.tel)+'</a>'));
 if(b.desk?.[1])out.push(webRow(b.desk[1]));
 if(b.desk?.[6]>0)out.push(row('소독','한 해 '+num(b.desk[6])+'번',(b.desk[7]?esc(b.desk[7])+'. ':'')+'관리사무소가 적은 값이에요.'));
 if(m?.ev)out.push(row('전기차 충전',num(m.ev)+'대'));
 if(m?.run)out.push(row('관리 방식',esc(m.run),m.cctv?'CCTV '+num(m.cctv)+'대':''));
 // 복리시설과 운동시설 두 칸에 같은 말(기타)이 따로 적힌 단지가 있어 한 번만 적는다.
 if(m?.fac?.length)out.push(row('부대시설',esc([...new Set(m.fac)].join(', '))));
 const near=(s?.prices||[]).filter(x=>Math.abs(x[0]-a.ar)<.02),lo=Math.min(...near.map(x=>x[2])),hi=Math.max(...near.map(x=>x[3]));
 // 공시된 호수가 세대수보다 적은 단지(임대 세대가 섞인 단지 등)는 몇 호의 값인지 밝힌다.
 const told=(s?.prices||[]).reduce((t,x)=>t+x[1],0),part=s?.hh&&told&&told<s.hh*.95?' 전체 '+num(s.hh)+'세대 가운데 '+num(told)+'호의 공시가격 기준이에요.':'';
 if(near.length)out.push(row('공시가격'+(window.X_q?.('pub')||''),'<span class="nb">'+kr(lo)+(hi>lo?' ~</span> <span class="nb">'+kr(hi):'')+'</span>','시세가 아니에요.'+part));
 else if(window.X_kindOf(a)!=='offi')left.push('공시가격');
 // 공시가격은 누구나 볼 수 있는 공식 사이트가 있다. 우리 자료에 없는 집에는 물어보라고 하지 않고 그곳을 알려 준다.
 const priced=left.includes('공시가격'),ask=(b.soon?'건축물대장은 아직 받는 중이에요. ':'공공 자료에 없어요. ')+'집을 볼 때 물어보세요.';
 // 살면서 바로 닿는 것(세대수, 주차, 난방, 승강기, 관리비, 정비사업 단계)만 먼저 보이고 나머지는 접어 둔다. 줄은 하나도 없애지 않는다.
 const late=h=>/^<div><dt>(사용승인|층수|구조|건설사|관리사무소|홈페이지|소독|전기차 충전|관리 방식|부대시설|공시가격)/.test(h),rest=out.filter(late);
 return '<dl>'+out.filter(h=>!late(h)).join('')+(left.length?row('확인 필요','<em>'+left.join(', ')+'</em>',left.length===1&&priced?PRICED:ask+(priced?'<br>'+PRICED:'')):'')+'</dl>'+
  (rest.length?fold(a,'bmore','건물 정보 '+rest.length+'가지 더 보기','<dl>'+rest.join('')+'</dl>'):'')
}
const KINDS=[
 ['b','버스정류장',NEAR],['y','유치원',WIDE],['es','초등학교',WIDE],['ms','중학교',WIDE],['hs','고등학교',WIDE],['gh','종합병원'],['h','병원',WIDE],['d','의원',WIDE],['t','치과',WIDE],['o','한의원',WIDE],['p','약국',WIDE],
 ['a','교과 학원',WIDE],['s','예체능 학원',WIDE],['gs','대형 매장'],['m','마트, 슈퍼',WIDE],['c','편의점',NEAR],['k','공원',WIDE]];
const TOP=new Set(['b','es','m','d','k']);
const lines=n=>({ready:n?.ok,big:n?.big,schools:n?.schools,kinder:n?.kinder,walk:n?.walk,of:k=>n?.got[k]||[]});
function aroundHTML(a,n,b,I){
 const rough=a.spot===2,zone=b?.base?.zone,st=window.X_stnReady()?window.X_stnText(a):'';
 const walk=window.X_walkOf(a)||[],near=walk.slice(1,3).map(v=>esc(v.n)+' '+v.min+'분').join(', ');
 // 걷는 시간을 잰 역이 없을 때만 관리사무소가 적은 역을 덧붙인다. 잰 값이 있으면 그것만 쓴다.
 const desk=b?.desk,rail=st?'':toldRail(desk),bus=told(desk,2),wrote=t=>'관리사무소가 적은 값: '+t;
 const first=[row('지하철역',st?esc(st):'<em>'+esc(window.X_stnNone(a))+'</em>',(near?near+'도 걸어갈 수 있어요. ':'')+(walk.length?'출입구까지 1분에 67m로 걸을 때예요. 신호 기다리는 시간은 빠졌어요.'+(window.X_osmQ?window.X_osmQ():' 길 자료 © OpenStreetMap 기여자'):'')+(rail?wrote(rail):''))],hill=window.X_climb?.(a);
 if(hill)first.push(row(/^정류장/.test(hill.sub)?'정류장에서 오는 길':'역에서 오는 길',esc(hill.t),hill.sub));
 if(!n)return '<dl>'+(rail?row('지하철역',rail,'관리사무소가 적은 값이에요.'):'')+(bus?row('버스정류장',bus,'관리사무소가 적은 값이에요.'):'')+(zone?.length?row('초등 통학구역',zoneSay(zone),'실제 배정은 교육지원청에서 확인하세요.'):'')+row('확인 필요','<em>둘레 시설</em>','이 집의 정확한 위치를 아직 찾지 못했어요. 지도에서 확인하세요.')+'</dl>';
 // 칸 자료에 아직 담기지 않은 종류는 "없음"이라고 하지 않는다. 종류마다 전국에 몇 곳인지는 index.json의 near.count에 있다.
 // 자주 보는 여섯 가지(역, 버스, 초등학교, 마트, 의원, 공원)만 먼저 보이고 나머지는 접어 둔다. 줄은 하나도 없애지 않는다.
 const rest=[],into=k=>TOP.has(k)?first:rest;
 const L=lines(n),more=[],left=[],held=k=>!I?.near?.count||I.near.count[k]>0;
 for(const [k,label,ring] of KINDS){
  const all=L.of(k),w=L.walk?.[k],known=k==='gh'||k==='gs'?L.big:/^[emh]s$/.test(k)?L.schools:k==='y'?L.kinder:L.ready&&held(k),x=all[0];
  if(!known){left.push(label);continue}
  if(k==='es'&&zone?.length)first.push(row('초등 통학구역',zoneSay(zone),'실제 배정은 교육지원청에서 확인하세요.'));
  const say=k==='b'&&bus?wrote(bus):'';
  if(!x){into(k).push(row(label,'<em>'+(ring?'1.5km':'10km')+' 안에 없음</em>',say));continue}
  // 수를 셀 때도 화면에 적는 거리와 같은 눈금으로 끊는다. 1,020m를 "직선 약 1km"라고 적고 "반경 1km 안 없음"이라고 하지 않는다.
  const by=rough?100:50,within=y=>Math.round(y.m/by)*by<=ring,cnt=ring?all.filter(within).length:0,kids=k==='d'?all.find(y=>y.more):null,open=k==='y'?all.filter(y=>within(y)&&y.more).length:0;
  // 직선거리로 적은 곳은 거리 글자가 그곳까지의 길찾기 링크다. 줄마다 "길찾기로 확인"을 되풀이하지 않는다.
  into(k).push(row(label,esc(w?.length?w[0].n:x.name),[ring?'반경 '+(ring<1000?ring+'m':'1km')+' 안 '+(cnt?num(cnt)+'곳'+(open?' (국공립 '+num(open)+'곳)':''):'없음'):k==='gs'?esc(x.more):'',kids?(kids===x?'소아청소년과 전문의가 있는 곳이에요':'소아청소년과 전문의 있음: '+esc(kids.name)+' '+far(kids.m,rough)):'',say,w?.length||!w?'':'걸어서 20분이 넘어 직선거리로 적었어요.'].filter(Boolean).join('<br>'),w?.length?onFoot(w[0].min,rough):way(a,x,ring?'walk':'car',far(x.m,rough))||far(x.m,rough)));
  if(all.length>1)more.push('<li><b>'+label+'</b> '+all.slice(1,5).map(y=>esc(y.name)+' <span class="nb">'+far(y.m,rough)+'</span>').join(', ')+'</li>')
 }
 if(left.length)first.push(row('확인 필요','<em>'+left.join(', ')+'</em>','자료를 불러오지 못했어요. 잠시 뒤 다시 열어 보세요.'));
 return '<p class="hfNote">'+(window.X_more?'거리를 누르면 길찾기'+window.X_more('거리와 시간 보는 법','"직선 약"은 실제 길이 아닌 직선거리예요.',[L.walk?'학교는 실제 길로 걷는 시간이에요.':'','걷는 길은 직선거리보다 더 길 수 있어요.','거리를 누르면 길찾기로 확인할 수 있어요.'],L.walk?'길 자료 © OpenStreetMap 기여자':''):(L.walk?'학교는 실제 길로 걷는 시간이에요(길 자료 © OpenStreetMap 기여자). 그 밖의 ':'')+'"직선 약"은 실제 길이 아닌 직선거리예요. 걷는 길은 더 길 수 있어요. 거리를 누르면 길찾기로 확인할 수 있어요.')+'</p><dl>'+first.join('')+'</dl>'+
  (rest.length?fold(a,'rest','주변 시설 '+rest.length+'가지 더 보기','<dl>'+rest.join('')+'</dl>'):'')+
  (more.length?fold(a,'more','가까운 곳 더 보기','<ul>'+more.join('')+'</ul>'):'')
}
const zoneSay=z=>z.map(x=>esc(x[0].replace(/통학구역$/,''))+(x[1]?' (공동)':'')).join(', ');

// 이야기는 자료에 있는 사실만 세 줄까지. 좋다, 나쁘다는 말은 붙이지 않는다.
function storyHTML(a,b,n){
 const v=facts(a,b),out=[],say=L=>'<span class="dots">'+L.map(t=>'<span class="hfP">'+t+'</span>').join('')+'</span>';
 // 지은 해, 세대수, 역은 이름 아래에 이미 있어 되풀이하지 않는다.
 const how=[v.top?(v.low?'최고 ':'')+v.top+'층':'',v.dong>1?num(v.dong)+'개 동':'',v.each?'주차 한 집에 '+v.each+'대':''].filter(Boolean);
 if(how.length)out.push(['건물',say(how)]);
 const own=[v.heat?esc(v.heat):'',v.fee?'관리비 한 집에 '+won(feeTotal(v.fee))+' ('+Number(v.fee[0].slice(4))+'월)':'',!v.fee&&v.lift?'승강기 '+num(v.lift)+'대':v.lift===0?'승강기 없음':''].filter(Boolean);
 if(own.length)out.push(['살림',say(own)]);
 const L=lines(n),rough=a.spot===2,x=k=>L.of(k)[0],near=(k,t)=>x(k)&&x(k).m<=WIDE?t:'',es=L.walk?.es?.[0];
 const by=[near('gs',x('gs')?.more)||near('m','마트'),near('p','약국'),near('k','공원')].filter(Boolean);
 if(es||by.length){const s=[es?'초등학교 '+onFoot(es.min,rough):'',by.length?'반경 1km 안에 '+by.join('·'):''].filter(Boolean);out.push(['주변','<span>'+s.join(' · ')+'</span>'])}
 return out.length?'<dl>'+out.map(([k,t])=>row(k,t)).join('')+'</dl>':'<p>확인 필요. '+(b.soon?'건축물대장을 아직 받는 중이에요.':'공공 자료에 이 건물의 기록이 없어요.')+'</p>'
}

// ── 살기 어때요 ──
// 무엇이 가까워 무엇이 편한지 세 줄까지, 아쉬운 점은 한두 줄. 거리와 까닭은 접어 둔다. 뜻은 live.js가 정하고 여기서는 적기만 한다.
function liveHTML(d){
 const {a,b,n,v}=d,F=window.LiveFit;if(!F)return '';
 const L=lines(n),st=window.X_stnReady?.()?window.X_walkOf?.(a):null,near=L.of('gs').find(y=>y.more==='대형마트'),hill=window.X_climb?.(a),rough=a.spot===2,fac=b?.m?.fac||null,
  s=F.sum({life:v?.life,noise:v?.noise,fac,stn:st?.[0]?.min||0,stnFar:!!st&&!st.length,slope:hill&&{steep:hill.t.startsWith('가파른')},school:L.walk?.es?.[0]?.min||0,big:near&&near.m<=F.LIM.large*50?near.name:'',mart:L.of('m')[0]?.name,dong:b?.base?.dong||b?.m?.d||0,park:L.of('k')[0]?.name});
 const f=F.face(v?.face),seen=window.X_faceSeen?.(a)||[],way=f||seen.length||window.X_kindOf(a)==='apt'?'<p class="lvF"><b>향</b> '+(seen.length?esc(seen.join(', '))+' <small>직접 본 집</small>':f?esc(f.say):'확인 안 됨')+'</p>':'';
 if(!s.known)return way+'<p>이 집 둘레의 자료가 아직 없어요.</p>';
 const li=(x,c)=>'<li class="'+c+'"><i aria-hidden="true"></i><span>'+(c==='bad'?'<span class="srOnly">아쉬운 점: </span>':'')+esc(x.t)+'</span></li>';
 const at=(k,t)=>{const x=L.of(k)[0];return x&&x.m<=FAR?esc(x.name)+' <span class="nb">'+far(x.m,rough)+'</span>':t+' 1.5km 안에 없음'},E=[],q=s.sound;
 if(n?.ok)E.push(row('장보기',at('m','마트')+(near&&near.m<=FAR?'<br>'+esc(near.name)+' <span class="nb">'+far(near.m,rough)+'</span>':'')),row('병원, 약국',at('d','의원')+'<br>'+at('p','약국')),row('공원',at('k','공원')));
 if(v?.life)E.push(row('먹거리','밥집 '+num(v.life[0])+'곳, 카페 '+num(v.life[1])+'곳','직선거리 300m 안이에요.'));
 E.push(row('단지 시설',fac?esc([...new Set(fac)].filter(t=>t!=='기타').join(', ')):'<em>확인 안 됨</em>',fac?'관리사무소가 적은 목록이에요.':'공공 자료에 없어요. 집을 볼 때 물어보세요.'));
 E.push(row('소리',!q?'<em>확인 안 됨</em>':q.why.length?q.why.map(w=>w.k==='비행기'?'활주로에서 '+w.t+'km, 비행기가 오르내리는 방향':/술집/.test(w.k)?w.k+' '+num(w.t)+'곳 (직선거리 150m 안)':w.k+' <span class="nb">'+far(w.t,rough)+'</span>').join('<br>'):'가까이에 고속도로와 땅 위 철길이 없고, 큰길도 떨어져 있어요',!q?'큰길과 철길 자료가 아직 없어요.':'소리를 잰 값이 아니라 거리로 한 짐작이에요. 같은 단지라도 길 쪽 동은 더 시끄러울 수 있으니 밤에 한 번 가 보세요.'),
  row('층간소음','<em>확인 안 됨</em>','단지마다 잰 공식 자료가 없어요.'));
 if(way)E.unshift(row('향',f?f.D.map(x=>x.k+' '+(x.L.includes('?')?x.L.length+'개 동':x.L.join(', ')+'동')).join('<br>')+(f.n>f.known?'<br>나머지 '+(f.n-f.known)+'개 동은 모름':''):'<em>확인 안 됨</em>',f?'동의 모양으로 한 짐작이에요. 동과 호수를 확인하고 직접 보세요.':'길쭉한 동만 어림할 수 있어요. 집을 볼 때 확인하고 방문 체크리스트에 적어 두세요.'));
 return way+'<ul class="lvL">'+s.good.map(x=>li(x,'good')).join('')+s.bad.map(x=>li(x,'bad')).join('')+'</ul>'+
  fold(a,'live','왜 그런가요?','<dl>'+E.join('')+'</dl><p class="hfNote">가게 소상공인시장진흥공단 '+esc(String(d.I?.spots?.asOf||'').replace(/^(\d{4})0?(\d+)$/,'$1.$2'))+' · 병원과 약국 건강보험심사평가원 · 길과 철길, 동의 모양 © OpenStreetMap 기여자</p>')
}

const OPEN=new Set();
const fold=(a,k,t,html)=>'<details data-hf-fold="'+k+'"'+(OPEN.has(k)?' open':'')+'><summary>'+t+'</summary>'+html+'</details>';
document.addEventListener('toggle',e=>{const k=e.target?.dataset?.hfFold;if(k)e.target.open?OPEN.add(k):OPEN.delete(k)},true);
function sources(a,b,n,I){
 const day=t=>String(t||'').replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3').replaceAll('-','.'),li=(k,t)=>I?.[k]?'<li>'+t+' · '+esc(I[k].source)+' ('+esc(day(I[k].asOf))+' 기준)</li>':'',
  // 주변 자료의 날짜는 여러 자료를 한꺼번에 받은 날이다. 상가 자료의 기준 달은 위치 자료와 같은 판이라 따로 밝힌다.
  shop=String(I?.spots?.asOf||'').replace(/^(\d{4})(\d\d)$/,(m,y,mm)=>y+'.'+(+mm)),
  got=(k,t)=>I?.[k]?'<li>'+t+' · '+esc(I[k].source)+' ('+esc(day(I[k].asOf))+' 받음'+(shop?', 상가 자료는 '+esc(shop)+' 기준':'')+')</li>':'';
 return fold(a,'src','자료 출처와 기준일','<ul>'+(b.base?li('homes','세대수, 사용승인')+li('floors','층수')+li('prices','공시가격')+li('zones','통학구역'):'')+(b.m?li('managed','주차, 난방, 구조'):'')+(b.fee?li('fees','관리비'):'')+(b.l?li('ledger','건축물대장'):'')+(b.renew?li('renew','재건축·재개발 단계'):'')+(b.desk?.slice(1).some(Boolean)?li('office','홈페이지, 소독 횟수, 관리사무소가 적은 걷는 시간'):'')+
  (n?li('stations','역')+li('schools','학교')+li('kinder','유치원')+got('near','병원, 약국, 학원, 가게, 버스, 공원'):'')+'<li>학원은 상가로 등록된 곳이라 집에서 하는 교습소는 빠질 수 있어요.</li><li>어린이집은 아직 넣지 못했어요.</li></ul>')
}

// ── 채우기 ──
const DONE=new Map(),BUSY=new Map(),HOME=new Map(),keyOf=a=>window.X_factKey(a)+'/'+(a.ar||'')+'/'+(a.ll||'');
// 역 자료는 앱이 켜질 때 따로 받는다. 5초까지만 기다린다.
const stations=async()=>{for(let i=0;i<25&&!window.X_stnReady();i++)await new Promise(z=>setTimeout(z,200))};
const wait='<p role="status">공공 자료에서 확인하고 있어요.</p>',PART={live:liveHTML,story:d=>storyHTML(d.a,d.b,d.n),building:d=>buildingHTML(d.a,d.b),around:d=>aroundHTML(d.a,d.n,d.b,d.I)+sources(d.a,d.b,d.n,d.I)};
const paint=key=>document.querySelectorAll('[data-hf]').forEach(e=>{if(e.dataset.hfKey===key)e.innerHTML=PART[e.dataset.hf](DONE.get(key))});
function fill(key){
 if(DONE.has(key)||BUSY.has(key))return;
 const a=HOME.get(key);
 BUSY.set(key,Promise.all([building(a),around(a),window.X_factJSON('index'),window.X_livedOf?.(a),stations()]).then(([b,n,I,v])=>{DONE.set(key,{a,b,n,I,v});paint(key)})
  .catch(()=>{document.querySelectorAll('[data-hf]').forEach(e=>{if(e.dataset.hfKey===key)e.innerHTML='<p role="status">자료를 불러오지 못했어요.</p><button type="button" data-hf-again>다시 받기</button>'})})
  .finally(()=>BUSY.delete(key)))
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-hf-again]');if(b){const h=b.closest('[data-hf]');h.innerHTML=wait;fill(h.dataset.hfKey)}});
function box(a,part,title){
 const key=keyOf(a),d=DONE.get(key);
 // 거래가 새로 들어와도 건물 자료는 그대로라 처음 받은 것을 쓴다.
 if(!d){HOME.set(key,a);setTimeout(()=>fill(key),0)}
 return '<section class="factBox hf hf-'+part+'"><h3>'+title+'</h3><div data-hf="'+part+'" data-hf-key="'+esc(key)+'">'+(d?PART[part](d):wait)+'</div></section>'
}
const word=a=>({villa:'빌라',offi:'오피스텔'})[window.X_kindOf(a)]||'아파트';
// 정비사업 단계를 바로 읽는다(추천 카드용). 아직 받는 중이면 undefined, 자료에 없으면 null. 건물 칸과 같은 기준(이름과 지번이 맞고 2005년까지 지은 단지)이다.
const RENEW=new Map();
window.X_renewOf=a=>{
 if(!/^\d{5}$/.test(a?.sg||'')||!a.jb||window.X_kindOf(a)!=='apt')return null;
 const k=a.sg;
 if(!RENEW.has(k)){RENEW.set(k,undefined);part('renew',k).then(async r=>{RENEW.set(k,r&&Object.keys(r).length?{r,homes:await soft('homes/'+k)}:null);if(RENEW.get(k))window.X_rqSoon?.()})}
 const v=RENEW.get(k);if(!v)return v;
 const z=townCodes(a,v.homes).map(c=>v.r[c]?.[a.jb]).filter(Boolean),built=Number(String(a.yr||'').slice(0,4));
 return z.length===1&&built&&built<=2005?z[0]:null
};
window.X_live=a=>(window.X_twIn?.(a)||'')+(window.LiveFit&&window.X_ridePoint(a?.ll)?box(a,'live','살기 어때요'):'');
window.X_story=a=>box(a,'story',word(a)+' 이야기');
window.X_houseBox=a=>box(a,'building','건물')+box(a,'around','주변');
// 방문 코스가 역이 없는 집에서 출발점으로 쓸 가장 가까운 버스정류장(500m 안). 주변 자료를 아직 못 받았으면 받을 때까지 기다린다.
window.X_busNear=async a=>{
 const key=keyOf(a);if(!DONE.has(key)){HOME.set(key,a);fill(key);await BUSY.get(key)}
 const x=DONE.get(key)?.n?.got?.b?.[0];return x&&x.m<=NEAR?{name:x.name,ll:x.ll,m:x.m}:null
};
window.X_houseTest={liveHTML,counted,tilesOf,managedOf,namedOffice,townCodes,otherHome,facts,buildingHTML,aroundHTML,storyHTML,onFoot,far,webRow};
})();
