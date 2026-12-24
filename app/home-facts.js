// 집을 눌렀을 때 보이는 이야기, 건물, 주변. 모두 공공 자료에 적힌 사실만 쓰고, 없는 값은 "확인 필요"로 남긴다.
// 자료를 만드는 곳은 auto/facts, 파일 모양은 auto/facts/README.md에 있다.
(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString();
const plain=t=>String(t||'').replace(/[\s()\[\]·,.\-]|아파트|단지/g,'').toLowerCase();
const soft=path=>window.X_factJSON(path).catch(()=>undefined);
const FAR=1500,NEAR=500,WIDE=1000,TILE=5000;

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
function townCodes(a,homes){
 const words=String(a.rg||'').split(' '),last=words.at(-1),dong=words.slice(2).join(' ');
 const L=Object.entries(homes||{}).filter(([,v])=>v[0].split(' ').at(-1)===last);
 return (new Set(L.map(([,v])=>v[0])).size>1?L.filter(([,v])=>v[0]===dong):L).map(([c])=>c)
}
async function building(a){
 const kind=window.X_kindOf(a);
 if(!/^\d{5}$/.test(a.sg||'')||!a.jb)return {base:null,soon:false};
 const [base,homes,managed,ledger,renew]=await Promise.all([window.X_loadFacts(a),soft('homes/'+a.sg),kind==='apt'?soft('managed/'+a.sg):null,soft('ledger/'+a.sg),soft('renew/'+a.sg)]);
 const codes=townCodes(a,homes),m=managedOf(a,codes,managed),found=codes.map(c=>ledger?.[c]?.[a.jb]).filter(Boolean);
 let l=!m&&found.length===1?found[0]:null;
 // 세대수가 서로 다르면 같은 지번의 다른 건물이 섞였다는 뜻이라 쓰지 않는다.
 const hh=base?.hh||a.hh;
 if(l&&hh&&l.hh&&Math.abs(l.hh-hh)>Math.max(1,hh*.05))l=null;
 const [fees,floors]=await Promise.all([m?soft('fees/'+a.sg):null,base?.no?soft('floors/'+a.sg):null]);
 // 건축물대장은 며칠에 걸쳐 채운다. 아직 묻지 않은 지번은 없다고 말하지 않는다.
 const soon=!m&&!codes.some(c=>ledger?.[c]&&a.jb in ledger[c]);
 // 정비사업 구역은 이름으로 이은 것이라 법정동과 지번이 같고, 다시 짓기 전의 건물일 때만 쓴다. 없다고 구역 밖이라는 뜻은 아니다.
 const zones=codes.map(c=>renew?.[c]?.[a.jb]).filter(Boolean),built=Number(String(base?.built||m?.u||a.yr||'').slice(0,4));
 return {base,m,l,soon,fee:fees?.[m?.k]||null,floor:floors?.[base?.no]||null,renew:zones.length===1&&built&&built<=2005?zones[0]:null}
}

// ── 주변 ──
async function around(a){
 if(!window.X_ridePoint(a.ll))return null;
 const [walk,schools,big,...squares]=await Promise.all([window.X_schoolOf(a).catch(()=>null),soft('schools'),soft('near/big'),...tilesOf(a.ll).map(async([i,j])=>[i,j,await soft('near/'+i+'_'+j)])]);
 const got={},put=(k,name,ll,more)=>{const m=metres(a.ll,ll);(got[k]??=[]).push({name,m,more,ll})};
 for(const [i,j,t] of squares)for(const [k,L] of Object.entries(t||{}))for(const [name,y,x,more] of L)put(k,name,[(i*TILE+y)/1e5,(j*TILE+x)/1e5],more);
 if(got.k)for(const x of got.k)if(!/(공원|산|숲|광장|정원|동산|마당|터|원|길|천)\)?$/.test(x.name))x.name+=' 공원';
 for(const [name,kind,,lat,lng] of schools||[])if(Math.abs(lat-a.ll[0])<.03&&Math.abs(lng-a.ll[1])<.04)put({초등학교:'es',중학교:'ms',고등학교:'hs'}[kind],name,[lat,lng]);
 for(const [name,lat,lng,kind] of big||[])if(Math.abs(lat-a.ll[0])<.12&&Math.abs(lng-a.ll[1])<.15)put(kind==='종합병원'?'gh':'gs',name,[lat,lng],kind);
 for(const k in got)got[k].sort((x,y)=>x.m-y.m);
 // 칸을 하나라도 못 받으면 "없음"이라고 말하지 않는다. 바다나 산처럼 원래 빈 칸(null)은 괜찮다.
 return {walk,got,ok:squares.every(s=>s[2]!==undefined)&&squares.some(s=>s[2]),schools:!!schools,big:!!big}
}

// ── 화면 ──
const row=(k,v,n,d)=>'<div><dt>'+k+'</dt><dd'+(d?' class="hfD"><span>'+v+'</span><span class="nb">'+d+'</span>':'>'+v)+(n?'<small>'+n+'</small>':'')+'</dd></div>';
const ym=t=>String(t).slice(0,4)+'년 '+Number(String(t).slice(4,6))+'월';
const won=n=>n>=10000?(Math.round(n/1000)/10).toFixed(1).replace(/\.0$/,'')+'만원':num(n)+'원';
const share=(park,hh)=>park&&hh?(Math.floor(park/hh*100)/100):0;
function facts(a,b){
 // 오피스텔은 대장의 세대수에 호실이 빠져 있어 세대수로도, 한 집당 주차를 셈하는 데도 쓰지 않는다.
 const s=b.base,m=b.m,l=b.l,hh=s?.hh||m?.hh||a.hh||(window.X_kindOf(a)==='offi'?null:l?.hh)||null,used=s?.built||m?.u||l?.u||'';
 const old=Number(used?used.slice(0,4):a.yr)||0,f=b.floor,top=f?.[0]||m?.top||l?.top||a.top||0,park=m?.park||l?.park||0;
 return {hh,dong:s?.dong||m?.d||l?.d||null,used,old,age:old?new Date().getFullYear()-old:0,top,low:f&&f[1]!==f[0]?f[1]:0,deep:m?.low||l?.low||0,park,each:share(park,hh)||(m||l?0:Number(a.park)||0),
  heat:m?.heat||a.heat||'',// 6층부터는 승강기가 있는 것이 보통이라, 대장에 0으로 적힌 것은 빠뜨린 것으로 보고 묻게 한다.
  lift:m?m.lift||null:l?l.lift||(top<6&&l.lift===0?0:null):null,frame:(m?.frame||l?.frame||'').replace(/구조$/,'')}
}
const feeTotal=f=>f[1]+f[2]+f[3];
function buildingHTML(a,b){
 const v=facts(a,b),m=b.m,l=b.l,s=b.base,fee=b.fee,left=[],kr=window.X_kr,out=[];
 const need=(k,t,n)=>t?out.push(row(k,t,n)):left.push(k);
 need('사용승인',v.used?ym(v.used):v.old?v.old+'년':'',v.age>0?'지은 지 '+v.age+'년':'');
 need('세대수',v.hh?num(v.hh)+'세대':'',v.dong?num(v.dong)+'개 동':'');
 need('층수',v.top?(v.low?'동마다 '+v.low+'~':'')+v.top+'층':'',v.deep?'지하 '+v.deep+'층까지':'');
 need('주차',v.park?num(v.park)+'대':v.each?'한 집에 '+v.each+'대':'',v.park&&v.each?'한 집에 '+v.each+'대':'');
 need('난방',v.heat?esc(v.heat):'');
 need('승강기',v.lift?num(v.lift)+'대':v.lift===0?'없음':'',v.lift===0?'건축물대장에 적힌 것이 없어요.':'');
 need('구조',v.frame?esc(v.frame):'',[m?.hall&&esc(m.hall),l?.quake&&'내진설계 적용'].filter(Boolean).join(' · '));
 need('건설사',m?.by?esc(m.by):'');
 need('관리비',fee?'한 집에 '+won(feeTotal(fee)):'',fee?ym(fee[0])+'. 전체 금액을 세대수로 나눈 값이라 면적에 따라 달라요.'+(fee[6]>=6&&fee[4][0]!==fee[5][0]?'<br>적은 달 '+won(fee[4][0])+'('+Number(fee[4][1].slice(4))+'월), 많은 달 '+won(fee[5][0])+'('+Number(fee[5][1].slice(4))+'월)':''):'');
 if(b.renew){const r=b.renew,d=t=>String(t).slice(0,7).replace('-','.');out.push(row((r[1]||'정비사업')+' 단계',esc(r[0]),[r[5]?d(r[5])+' 구역 지정':'',r[3]?'새로 '+num(r[3])+'세대 계획':'',d(r[4])+' 기준'].filter(Boolean).join(' · ')+'<br>지금 단계는 구청이나 조합에 확인하세요.'))}
 if(m?.tel)out.push(row('관리사무소','<a class="hfTel" href="tel:'+esc(m.tel.replace(/\D/g,''))+'">'+esc(m.tel)+'</a>','관리사무소가 적은 번호예요.'));
 if(m?.ev)out.push(row('전기차 충전',num(m.ev)+'대'));
 if(m?.run)out.push(row('관리 방식',esc(m.run),m.cctv?'CCTV '+num(m.cctv)+'대':''));
 if(m?.fac?.length)out.push(row('부대시설',esc(m.fac.join(', '))));
 const near=(s?.prices||[]).filter(x=>Math.abs(x[0]-a.ar)<.02),lo=Math.min(...near.map(x=>x[2])),hi=Math.max(...near.map(x=>x[3]));
 if(near.length)out.push(row('공시가격'+(window.X_q?.('pub')||''),'<span class="nb">'+kr(lo)+(hi>lo?' ~</span> <span class="nb">'+kr(hi):'')+'</span>','세금과 보증에 쓰는 값이에요. 시세가 아니에요.'));
 else if(window.X_kindOf(a)!=='offi')left.push('공시가격');
 return '<dl>'+out.join('')+(left.length?row('확인 필요','<em>'+left.join(', ')+'</em>',(b.soon?'건축물대장은 아직 받는 중이에요. ':'공공 자료에 없어요. ')+'집을 볼 때 물어보세요.'):'')+'</dl>'
}
const KINDS=[
 ['b','버스정류장',NEAR],['es','초등학교',WIDE],['ms','중학교',WIDE],['hs','고등학교',WIDE],['gh','종합병원'],['h','병원',WIDE],['d','의원',WIDE],['t','치과',WIDE],['o','한의원',WIDE],['p','약국',WIDE],
 ['a','교과 학원',WIDE],['s','예체능 학원',WIDE],['gs','대형 매장'],['m','마트, 슈퍼',WIDE],['c','편의점',NEAR],['k','공원',WIDE]];
const lines=n=>({ready:n?.ok,big:n?.big,schools:n?.schools,walk:n?.walk,of:k=>n?.got[k]||[]});
function aroundHTML(a,n,b){
 const rough=a.spot===2,zone=b?.base?.zone,st=window.X_stnReady()?window.X_stnText(a):'';
 const walk=window.X_walkOf(a)||[],near=walk.slice(1,3).map(v=>esc(v.n)+' '+v.min+'분').join(', ');
 const first=[row('지하철역',st?esc(st):'<em>'+esc(window.X_stnNone(a))+'</em>',(near?near+'도 걸어갈 수 있어요. ':'')+(walk.length?'출입구까지 1분에 67m로 걸을 때예요. 신호 기다리는 시간은 빠졌어요. 길 자료 © OpenStreetMap 기여자':''))];
 if(!n)return '<dl>'+(zone?.length?row('초등 통학구역',zoneSay(zone),'실제 배정은 교육지원청에서 확인하세요.'):'')+row('확인 필요','<em>둘레 시설</em>','이 집의 정확한 위치를 아직 찾지 못했어요. 지도에서 확인하세요.')+'</dl>';
 const L=lines(n),more=[],left=[];
 for(const [k,label,ring] of KINDS){
  const all=L.of(k),w=L.walk?.[k],known=k==='gh'||k==='gs'?L.big:/^[emh]s$/.test(k)?L.schools:L.ready,x=all[0];
  if(!known){left.push(label);continue}
  if(k==='es'&&zone?.length)first.push(row('초등 통학구역',zoneSay(zone),'실제 배정은 교육지원청에서 확인하세요.'));
  if(!x){first.push(row(label,'<em>'+(ring?'1.5km':'10km')+' 안에 없음</em>'));continue}
  const cnt=ring?all.filter(y=>y.m<=ring).length:0,kids=k==='d'?all.find(y=>y.more):null;
  first.push(row(label,esc(w?.length?w[0].n:x.name),[ring?'반경 '+(ring<1000?ring+'m':'1km')+' 안 '+(cnt?num(cnt)+'곳':'없음'):k==='gs'?esc(x.more):'',kids?'소아과 전문의 '+esc(kids.name)+' '+far(kids.m,rough):'',w?.length?'':(w?'걸어서 20분이 넘어 직선거리로 적었어요. ':'')+way(a,x,ring?'walk':'car','길찾기로 확인')].filter(Boolean).join('<br>'),w?.length?onFoot(w[0].min,rough):far(x.m,rough)));
  if(all.length>1)more.push('<li><b>'+label+'</b> '+all.slice(1,5).map(y=>esc(y.name)+' <span class="nb">'+far(y.m,rough)+'</span>').join(', ')+'</li>')
 }
 if(left.length)first.push(row('확인 필요','<em>'+left.join(', ')+'</em>','자료를 받지 못했어요. 잠시 뒤 다시 열어 보세요.'));
 return '<p class="hfNote">'+(L.walk?'학교는 실제 길로 걷는 시간이에요(길 자료 © OpenStreetMap 기여자). 그 밖의 ':'')+'"직선 약"은 실제 길이 아닌 직선거리예요. 걷는 길은 더 길 수 있어요.'+'</p><dl>'+first.join('')+'</dl>'+
  (more.length?fold(a,'more','가까운 곳 더 보기','<ul>'+more.join('')+'</ul>'):'')
}
const zoneSay=z=>z.map(x=>esc(x[0].replace(/통학구역$/,''))+(x[1]?' (공동)':'')).join(', ');

// 이야기는 자료에 있는 사실만 세 줄까지. 좋다, 나쁘다는 말은 붙이지 않는다.
function storyHTML(a,b,n){
 const v=facts(a,b),out=[],say=L=>L.map((t,i)=>'<span class="hfP">'+t+(i<L.length-1?',':'')+'</span>').join(' ');
 // 지은 해, 세대수, 역은 이름 아래에 이미 있어 되풀이하지 않는다.
 const how=[v.top?(v.low?'최고 ':'')+v.top+'층':'',v.dong>1?num(v.dong)+'개 동':'',v.each?'주차 한 집에 '+v.each+'대':''].filter(Boolean);
 if(how.length)out.push(['건물',say(how)]);
 const own=[v.heat?esc(v.heat):'',b.fee?'관리비 한 집에 '+won(feeTotal(b.fee))+' ('+Number(b.fee[0].slice(4))+'월)':'',!b.fee&&v.lift?'승강기 '+num(v.lift)+'대':v.lift===0?'승강기 없음':''].filter(Boolean);
 if(own.length)out.push(['살림',say(own)]);
 const L=lines(n),rough=a.spot===2,x=k=>L.of(k)[0],near=(k,t)=>x(k)&&x(k).m<=WIDE?t:'',es=L.walk?.es?.[0];
 const by=[near('gs',x('gs')?.more)||near('m','마트'),near('p','약국'),near('k','공원')].filter(Boolean);
 if(es||by.length)out.push(['주변',say([es?'초등학교 '+onFoot(es.min,rough):'',by.length?'반경 1km 안에 '+by.join('·'):''].filter(Boolean))]);
 return out.length?'<dl>'+out.map(([k,t])=>row(k,t)).join('')+'</dl>':'<p>확인 필요. '+(b.soon?'건축물대장을 아직 받는 중이에요.':'공공 자료에 이 건물의 기록이 없어요.')+'</p>'
}

const OPEN=new Set();
const fold=(a,k,t,html)=>'<details data-hf-fold="'+k+'"'+(OPEN.has(k)?' open':'')+'><summary>'+t+'</summary>'+html+'</details>';
document.addEventListener('toggle',e=>{const k=e.target?.dataset?.hfFold;if(k)e.target.open?OPEN.add(k):OPEN.delete(k)},true);
function sources(a,b,n,I){
 const day=t=>String(t||'').replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3').replaceAll('-','.'),li=(k,t)=>I?.[k]?'<li>'+t+' · '+esc(I[k].source)+' ('+esc(day(I[k].asOf))+' 기준)</li>':'';
 return fold(a,'src','자료 출처와 기준일','<ul>'+(b.base?li('homes','세대수, 사용승인')+li('floors','층수')+li('prices','공시가격')+li('zones','통학구역'):'')+(b.m?li('managed','주차, 난방, 구조'):'')+(b.fee?li('fees','관리비'):'')+(b.l?li('ledger','건축물대장'):'')+(b.renew?li('renew','재건축·재개발 단계'):'')+
  (n?li('stations','역')+li('schools','학교')+li('near','병원, 약국, 학원, 가게, 버스, 공원'):'')+'<li>학원은 상가로 등록된 곳이라 집에서 하는 교습소는 빠질 수 있어요.</li><li>어린이집, 유치원은 쓸 수 있는 무료 자료가 없어 빠져 있어요.</li></ul>')
}

// ── 채우기 ──
const DONE=new Map(),BUSY=new Map(),HOME=new Map(),keyOf=a=>window.X_factKey(a)+'/'+(a.ar||'')+'/'+(a.ll||'');
// 역 자료는 앱이 켜질 때 따로 받는다. 5초까지만 기다린다.
const stations=async()=>{for(let i=0;i<25&&!window.X_stnReady();i++)await new Promise(z=>setTimeout(z,200))};
const wait='<p role="status">공공 자료에서 확인하고 있어요.</p>',PART={story:d=>storyHTML(d.a,d.b,d.n),building:d=>buildingHTML(d.a,d.b),around:d=>aroundHTML(d.a,d.n,d.b)+sources(d.a,d.b,d.n,d.I)};
const paint=key=>document.querySelectorAll('[data-hf]').forEach(e=>{if(e.dataset.hfKey===key)e.innerHTML=PART[e.dataset.hf](DONE.get(key))});
function fill(key){
 if(DONE.has(key)||BUSY.has(key))return;
 const a=HOME.get(key);
 BUSY.set(key,Promise.all([building(a),around(a),window.X_factJSON('index'),stations()]).then(([b,n,I])=>{DONE.set(key,{a,b,n,I});paint(key)})
  .catch(()=>{document.querySelectorAll('[data-hf]').forEach(e=>{if(e.dataset.hfKey===key)e.innerHTML='<p role="status">자료를 받지 못했어요.</p><button type="button" data-hf-again>다시 받기</button>'})})
  .finally(()=>BUSY.delete(key)))
}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-hf-again]');if(b){const h=b.closest('[data-hf]');h.innerHTML=wait;fill(h.dataset.hfKey)}});
function box(a,part,title){
 const key=keyOf(a),d=DONE.get(key);
 // 거래가 새로 들어와도 건물 자료는 그대로라 처음 받은 것을 쓴다.
 if(!d){HOME.set(key,a);setTimeout(()=>fill(key),0)}
 return '<section class="factBox hf"><h3>'+title+'</h3><div data-hf="'+part+'" data-hf-key="'+esc(key)+'">'+(d?PART[part](d):wait)+'</div></section>'
}
const word=a=>({villa:'빌라',offi:'오피스텔'})[window.X_kindOf(a)]||'아파트';
window.X_story=a=>box(a,'story',word(a)+' 이야기');
window.X_houseBox=a=>box(a,'building','건물')+box(a,'around','주변');
window.X_houseTest={tilesOf,managedOf,townCodes,facts,buildingHTML,aroundHTML,storyHTML,onFoot,far};
})();
