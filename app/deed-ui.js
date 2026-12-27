/* 등기부등본 넣어 보기 화면. 여는 법: window.openDeed({use:'buy'|'rent',home:{rg,jb,n}}) 또는 <button data-deed='{"use":"rent"}'>
   window.X_deedHome()  정한 집과 최근 실거래 한 건 {home,man(만원),from}. 매매가 칸을 미리 채운다.
   window.X_deedDone({use,kinds,text})  "할 일에 적어 두기"를 누를 때만 부른다. 등기 종류와 건수뿐이고 저장은 받는 화면에서 사용자가 누른다.
   고른 파일과 읽은 내용은 저장하지도 보내지도 않는다. 창을 닫으면 사라진다. 읽는 법과 판단은 deed.js, 읽는 도구는 doc/ */
(()=>{
'use strict';
const T=window.HMDeed;if(!T)return;
const BASE=new URL('doc/',document.currentScript?.src||location.href).href;
const css=`
dialog.deedPage{position:fixed;inset:0;margin:0 auto;width:min(100%,560px);max-width:100%;height:100dvh;max-height:100%;border:0;border-radius:0;padding:0 0 calc(24px + env(safe-area-inset-bottom));background:#fff;color:#243048;overflow-y:scroll;overscroll-behavior:contain;word-break:keep-all;overflow-wrap:anywhere}
body:has(dialog.deedPage[open]){overflow:hidden}
.deedPage *{box-sizing:border-box}.deedPage [hidden]{display:none!important}
.deedPage header{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:4px;background:#fff;border-bottom:1px solid #ECEAE8;padding:calc(5px + env(safe-area-inset-top)) 10px 5px}
.deedPage header button{min-width:44px;min-height:44px;font-size:26px;line-height:1;color:#243048;background:none;border:0}
.deedPage h2{font-size:20px;line-height:1.5;margin:0;letter-spacing:-.02em}
.deedPage h3{font-size:17px;line-height:1.5;margin:22px 0 8px}
.deedPage .in{padding:14px 20px 0}
.deedPage p{margin:0;font-size:15px;line-height:1.6;color:#4E5968}
.deedPage .kinds{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;background:#F5F4F2;border-radius:14px;padding:4px}
.deedPage .kinds button{min-height:46px;border:0;border-radius:11px;background:none;color:#4E5968;font-size:15px;font-weight:600;padding:0}
.deedPage .kinds button[aria-pressed=true]{background:#fff;color:#243048;font-weight:800;box-shadow:0 1px 4px rgba(25,31,40,.12)}
.deedPage .res{margin:14px 0 0;padding:18px;border-radius:18px;background:var(--brand-soft,#F5F4F2)}
.deedPage .res strong{display:block;font-size:23px;line-height:1.4;letter-spacing:-.03em;margin:0 0 4px;color:#243048}
.deedPage .main{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;margin:18px 0 0;border:0;border-radius:14px;background:var(--btn,#C9431F);color:#fff;font-size:17px;font-weight:800;text-align:center}
.deedPage .sub{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:8px 0 0;border:1px solid #E0DEDB;border-radius:14px;background:#fff;color:#243048;font-size:15px;font-weight:700;text-decoration:none}
.deedPage .txt{display:block;width:100%;min-height:48px;margin:4px 0 0;border:0;background:none;color:#4E5968;font-size:15px;font-weight:700}
.deedPage .how{margin:18px 0 0;padding:0;list-style:none}.deedPage .how li{padding:12px 0;border-top:1px solid #ECEAE8;font-size:15px;line-height:1.6;color:#4E5968}.deedPage .how b{display:block;color:#243048}
.deedPage .err{margin:14px 0 0;padding:14px 16px;border-radius:14px;background:#F5F4F2;color:#243048;font-weight:600}
.deedPage .it{margin:0 0 10px;padding:16px;border:1px solid #E0DEDB;border-radius:16px}
.deedPage .it.stop{border-color:var(--brand-ink,#A83A16)}
.deedPage .it h4{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 6px;font-size:17px;line-height:1.45}
.deedPage .it h4 em{flex:none;font-style:normal;font-size:13px;font-weight:700;line-height:1;padding:7px 9px;border-radius:8px;background:#F5F4F2;color:#4E5968}
.deedPage .it.stop h4 em{background:var(--brand-ink,#A83A16);color:#fff}
.deedPage .fact{font-size:14px;color:#4E5968}.deedPage .fact b{color:#243048;white-space:nowrap}
.deedPage .it .todo{color:#243048;font-weight:700}
.deedPage .f{display:block;margin:0 0 12px;font-size:15px;font-weight:700}
.deedPage .box{display:flex;align-items:center;margin-top:6px;border:1px solid #E0DEDB;border-radius:12px;background:#fff;padding:0 14px}
.deedPage .box:focus-within{border-color:var(--brand-ink,#A83A16);box-shadow:0 0 0 1px var(--brand-ink,#A83A16)}
.deedPage .box input{flex:1;width:100%;min-width:0;min-height:50px;border:0;outline:0!important;box-shadow:none!important;background:none;font-size:18px;font-weight:700;color:#243048;padding:0}
.deedPage .box input:focus,.deedPage .box input:focus-visible{outline:0!important;box-shadow:none!important}.deedPage .box input::placeholder{color:#8B95A1;font-weight:500}.deedPage .box i{font-style:normal;font-weight:600;color:#4E5968}
.deedPage .f small{display:block;min-height:21px;margin-top:4px;font-size:14px;line-height:1.5;font-weight:500;color:#4E5968}
.deedPage .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.deedPage .sum{padding:14px 16px;border-radius:14px;background:#F5F4F2;min-height:102px}.deedPage .sum b{display:block;color:#243048;font-size:17px}
.deedPage .ln{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #ECEAE8;font-size:15px;line-height:1.5}.deedPage .ln span{color:#4E5968;flex:none}.deedPage .ln b{text-align:right}
.deedPage .demoN{margin:14px 0 0;color:#243048}
.deedPage details{margin-top:14px;border-top:1px solid #ECEAE8}.deedPage summary{min-height:48px;display:flex;align-items:center;justify-content:space-between;font-size:15px;font-weight:700;cursor:pointer;list-style:none}.deedPage summary::-webkit-details-marker{display:none}
.deedPage details p{padding:0 0 10px}
.deedPage .note{margin:18px 0 0;padding:0;border:0;background:none;font-size:14px;line-height:1.65}.deedPage .note a{color:var(--brand-ink,#A83A16);font-weight:700}
.deedPage .bar{height:8px;margin:16px 0 0;border-radius:4px;background:#F5F4F2;overflow:hidden}.deedPage .bar i{display:block;height:100%;width:0;background:var(--brand,#E8552F);transition:width .3s}
@media(prefers-reduced-motion:reduce){.deedPage .bar i{transition:none}}
@media(max-width:340px){.deedPage .two{grid-template-columns:minmax(0,1fr);gap:0}}
`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const E8=1e8,E4=1e4;
// 원 단위까지 그대로. 만원으로 떨어지지 않으면 줄이지 않고 다 적는다.
const won=n=>{if(n%E4)return n.toLocaleString('ko-KR')+'원';const a=Math.floor(n/E8),b=(n%E8)/E4;return ((a?a+'억':'')+(b?(a?' ':'')+b.toLocaleString('ko-KR')+'만':'')||'0')+'원'};
function eok(raw){
  const s=String(raw||'').replace(/[\s,억]/g,'');if(!s)return 0;
  const m=/^(\d{1,3})(?:\.(\d{0,4}))?$/.exec(s);return m?+m[1]*E8+ +((m[2]||'').padEnd(4,'0'))*E4:NaN
}
const kstDay=()=>new Date(Date.now()+324e5).toISOString().slice(0,10);
let dlg=null,C={},use='buy',doc=null,photo=null,run=0,job=null,V={},FROM=null;

/* 읽는 도구는 처음 쓸 때만 받는다. 모두 이 앱의 주소에서 받는다. */
let pdfLib=null;
async function pdfjs(){
  if(!pdfLib){pdfLib=import(BASE+'pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc=BASE+'pdf.worker.min.mjs';return m});pdfLib.catch(()=>{pdfLib=null})}
  return pdfLib
}
let ocrLib=null;
function ocrjs(){
  if(!ocrLib){ocrLib=new Promise((ok,no)=>{const s=document.createElement('script');s.src=BASE+'tesseract.min.js';s.onload=()=>ok(window.Tesseract);s.onerror=()=>{s.remove();ocrLib=null;no(new Error('net'))};document.head.append(s)})}
  return ocrLib
}
const SIMD=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch{return false}};
class Stop extends Error{}
const fail=t=>Object.assign(new Error(t),{say:t});
const alive=n=>{if(n!==run)throw new Stop};

async function readFiles(files){
  const n=++run;demo=false;V={};FROM=null;doc=photo=null;job=null;view('wait');
  try{
    const isPdf=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name),pdfs=files.filter(isPdf);
    if(pdfs.length>1||pdfs.length&&files.length>1)throw fail('PDF는 한 번에 하나만 올려 주세요. 건물과 토지는 따로 봐요.');
    if(files.some(f=>f.size>40e6))throw fail('파일이 너무 커요. 40MB까지 읽을 수 있어요.');
    if(files.length>12)throw fail('사진은 한 번에 12장까지 넣을 수 있어요.');
    if(pdfs.length)await readPdf(pdfs[0],n);else await readImages(files.map(f=>()=>canvasOf(f)),n);
    alive(n);view('done')
  }catch(e){
    if(e instanceof Stop||n!==run)return;
    view('start',e.say||(navigator.onLine===false?'인터넷에 연결한 뒤 다시 올려 주세요. 읽는 도구를 한 번 받아야 해요.':'이 파일을 읽지 못했어요. 인터넷등기소에서 받은 PDF로 다시 올려 주세요.'))
  }
}
async function readPdf(file,n){
  step(5,'PDF를 여는 중이에요.');
  const lib=await pdfjs(),data=new Uint8Array(await file.arrayBuffer());alive(n);
  const task=lib.getDocument({data,cMapUrl:BASE+'cmaps/',cMapPacked:true,wasmUrl:BASE+'wasm/',isEvalSupported:false,verbosity:0});
  try{
    const pdf=await task.promise.catch(e=>{throw e?.name==='PasswordException'?fail('비밀번호가 걸린 PDF예요. 비밀번호를 푼 파일을 올려 주세요.'):/InvalidPDF/.test(e?.name||'')?fail('PDF가 깨져 있어요. 다시 받아서 올려 주세요.'):e});
    if(pdf.numPages>60)throw fail('쪽수가 너무 많아요. 이 집의 등기부등본만 올려 주세요.');
    const pages=[];let letters=0;
    for(let i=1;i<=pdf.numPages;i++){
      const p=await pdf.getPage(i),t=await p.getTextContent();alive(n);
      const items=t.items.filter(x=>'str' in x).map(x=>({s:x.str,x:x.transform[4]-p.view[0],y:x.transform[5]-p.view[1],w:x.width,h:Math.hypot(x.transform[2],x.transform[3])}));
      letters+=items.reduce((s,x)=>s+x.s.trim().length,0);pages.push({items,width:p.view[2]-p.view[0]});step(10+80*i/pdf.numPages,i+' / '+pdf.numPages+'쪽을 읽는 중이에요.')
    }
    if(letters<40*pdf.numPages){
      // 글자가 없는 스캔본은 그림으로 바꿔 사진처럼 읽는다.
      if(pdf.numPages>12)throw fail('사진으로 된 PDF는 12쪽까지 읽을 수 있어요.');
      await readImages(Array.from({length:pdf.numPages},(_,i)=>async()=>{const p=await pdf.getPage(i+1),b=p.getViewport({scale:1}),v=p.getViewport({scale:2200/Math.max(b.width,b.height)}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await p.render({canvas:c,canvasContext:c.getContext('2d'),viewport:v}).promise;return c}),n);return
    }
    const D=T.read(pages);
    if(!D.ok)throw fail('등기부등본으로 보이지 않아요. 인터넷등기소에서 받은 등기사항증명서를 올려 주세요.');
    doc=D
  }finally{task.destroy().catch(()=>{})}
}
async function canvasOf(file){
  let im;
  try{im=await createImageBitmap(file)}catch{
    const u=URL.createObjectURL(file);try{im=new Image;im.src=u;await im.decode()}catch{throw fail('이 사진 형식은 읽지 못해요. 화면을 캡처한 사진이나 PDF로 올려 주세요.')}finally{setTimeout(()=>URL.revokeObjectURL(u),0)}
  }
  const k=Math.min(1,2600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close?.();return c
}
// 그늘과 바탕의 "열람용" 글자를 옅게 한다. 둘레의 밝기로 나누면 종이는 희게, 글자는 검게 남는다.
function clean(c){
  const w=c.width,h=c.height,x=c.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,w,h),d=im.data,B=32,bw=Math.ceil(w/B),bh=Math.ceil(h/B),g=new Uint8Array(w*h),bg=new Float32Array(bw*bh);
  // 줄 긋는 빨간색은 가장 밝은 색값을 쓰면 사라져 글자가 남는다.
  for(let i=0;i<g.length;i++)g[i]=Math.max(d[i*4],d[i*4+1],d[i*4+2]);
  for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){const H=new Uint32Array(256);let n=0;for(let y=by*B;y<Math.min(h,by*B+B);y+=2)for(let q=bx*B;q<Math.min(w,bx*B+B);q+=2){H[g[y*w+q]]++;n++}let k=255,s=0;while(k>0&&(s+=H[k])<n*.2)k--;bg[by*bw+bx]=Math.max(40,k)}
  const at=(a,b)=>bg[Math.min(bh-1,Math.max(0,b))*bw+Math.min(bw-1,Math.max(0,a))];
  for(let y=0;y<h;y++){const fy=y/B-.5,y0=Math.floor(fy),ty=fy-y0;for(let q=0;q<w;q++){const fx=q/B-.5,x0=Math.floor(fx),tx=fx-x0,b=(at(x0,y0)*(1-tx)+at(x0+1,y0)*tx)*(1-ty)+(at(x0,y0+1)*(1-tx)+at(x0+1,y0+1)*tx)*ty;let v=g[y*w+q]/b;v=v>.8?255:Math.max(0,(v-.25)/.55*255);const i=(y*w+q)*4;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}}
  x.putImageData(im,0,0);return c
}
async function readImages(list,n){
  if(!SIMD())throw fail('이 기기에서는 사진을 읽지 못해요. 인터넷등기소에서 받은 PDF를 올려 주세요.');
  step(3,'사진 읽는 도구를 받는 중이에요. 처음 한 번 약 5MB예요.');
  const Q=await ocrjs();alive(n);let i=0;
  const w=await Q.createWorker('kor',1,{workerPath:BASE+'worker.min.js',corePath:BASE+'tesseract-core-simd-lstm.wasm.js',langPath:BASE.replace(/\/$/,''),workerBlobURL:false,gzip:true,cacheMethod:'none',
    logger:m=>{if(n===run&&m.status==='recognizing text')step(20+75*(i+m.progress)/list.length,(list.length>1?(i+1)+' / '+list.length+'장째 ':'')+'글자를 읽는 중이에요.')}});
  job=()=>w.terminate();
  try{
    alive(n);
    const P=[];for(;i<list.length;i++){const c=clean(await list[i]());alive(n);const one={sum:false,deed:false,kinds:[]};
      // 줄을 나누는 방법에 따라 빠뜨리는 글자가 달라 두 번 읽어 합친다.
      for(const psm of ['6','4']){await w.setParameters({tessedit_pageseg_mode:psm,preserve_interword_spaces:'1'});const x=T.readPhoto((await w.recognize(c)).data.text.split('\n'));alive(n);one.sum||=x.sum;one.deed||=x.deed;one.kinds.push(...x.kinds)}
      c.width=c.height=0;P.push(one)}
    if(!P.some(p=>p.deed))throw fail('등기부등본 글자를 찾지 못했어요. 밝은 곳에서 한 쪽이 꽉 차게 다시 찍거나 PDF를 올려 주세요.');
    photo=P
  }finally{job=null;w.terminate().catch(()=>{})}
}
const step=(p,t)=>{const b=dlg?.querySelector('.bar i');if(b)b.style.width=p+'%';const s=dlg?.querySelector('[data-step]');if(s&&s.textContent!==t)s.textContent=t};

// 서류가 없을 때 먼저 보는 예시. 주소, 사람, 은행, 금액은 모두 지어낸 것이고 화면 맨 위에 그렇게 적는다.
let demo=false;
const DEMO=()=>({type:'집합건물',address:'서울특별시 가상구 예시동 100-1 예시아파트 제101동 제5층 제501호',at:'',scope:'말소사항포함',day:kstDay(),
  body:[{sec:'갑',no:'2',goal:'소유권이전',in:['2020년3월2일','제2000호'],why:['2020년1월5일','매매'],who:['소유자 김예시']},{sec:'갑',no:'3',goal:'압류',in:['2026년5월12일','제3000호'],why:['2026년5월11일','압류'],who:['권리자 가상구']},{sec:'을',no:'1',goal:'근저당권설정',in:['2020년3월2일','제2001호'],why:['2020년3월2일','설정계약'],who:['채권최고액 금240,000,000원','채무자 김예시','근저당권자 예시은행']}],
  sum:[{sec:'갑',no:'3',goal:'압류',in:['2026년5월12일','제3000호'],why:[],who:['권리자 가상구']},{sec:'을',no:'1',goal:'근저당권설정',in:['2020년3월2일','제2001호'],why:[],who:['채권최고액 금240,000,000원','근저당권자 예시은행']}],
  owners:[{n:'김예시',share:'단독소유',role:'소유자'}],front:[],warn:[],pages:2,ended:true,sections:{갑:true,을:true},sumParts:{1:true,2:true,3:true},sumEnd:true,missing:[],total:1,ok:true});
/* 화면 */
const kinds=()=>'<div class="kinds" role="group" aria-label="계약 종류">'+[['buy','매매'],['rent','전세 · 월세']].map(([k,t])=>'<button type="button" data-use="'+k+'" aria-pressed="'+(use===k)+'">'+t+'</button>').join('')+'</div>';
const PICK='<input type="file" data-file accept="application/pdf,.pdf,image/*" multiple hidden>';
let now='start';
function view(v,err=''){
  now=v;if(!dlg)return;const b=dlg.querySelector('.in');
  if(v==='start')b.innerHTML=kinds()+'<div class="res"><strong>등기부등본을 올려 주세요</strong><p>조심할 것을 쉬운 말로 알려 드려요. 파일은 이 기기에서만 읽고, 저장하거나 보내지 않아요.</p></div><p class="err" role="alert"'+(err?'':' hidden')+'>'+esc(err)+'</p><button type="button" class="main" data-pick>등기부등본 선택</button>'+PICK+'<a class="sub" href="https://www.iros.go.kr/" target="_blank" rel="noopener noreferrer">인터넷등기소에서 발급받기</a><button type="button" class="txt" data-demo>예시로 먼저 보기</button><ul class="how"><li><b>PDF가 가장 정확해요</b>인터넷등기소에서 ‘말소사항 포함’으로 발급받고 ‘주요 등기사항 요약’도 함께 받으세요.</li><li><b>종이는 사진으로 찍어요</b>맨 뒤 ‘주요 등기사항 요약’ 쪽을 밝은 곳에서 꽉 차게 찍어 주세요.</li></ul>';
  else if(v==='wait')b.innerHTML='<div class="res"><strong>읽고 있어요</strong><p data-step role="status">파일을 여는 중이에요.</p><div class="bar"><i></i></div></div><button type="button" class="sub" data-cancel>그만두기</button>';
  else b.innerHTML=kinds()+'<div data-out></div>',result();
  dlg.scrollTop=0;if(v!=='start'||err)dlg.querySelector(v==='start'?'[data-pick]':v==='wait'?'[data-cancel]':'[data-shut]')?.focus({preventScroll:true})
}
const flat=s=>String(s||'').replace(/\s+/g,'');
// 정한 집과 같은 서류인지. 단지 이름이나 번지가 주소에 있으면 같다고 본다.
function sameHome(J){
  const h=C.home;if(!h?.n||!J.address)return null;const a=flat(J.address),jb=(String(h.jb||'').match(/\d+(-\d+)?/)||[])[0];
  return a.includes(flat(h.n))||!!jb&&new RegExp('(^|\\D)'+jb+'(?![\\d-])').test(a)
}
// 정한 집의 서류로 확인됐거나 주소를 못 읽는 사진이면 매매가 칸에 최근 실거래를 미리 넣는다. 다른 집이면 비워 둔다.
function fillPrice(J){
  if(demo||FROM||V.price!=null||use!=='buy')return;const h=window.X_deedHome?.();if(!(h?.man>0)||!C.home||C.home.n!==h.home.n)return;
  if(photo||sameHome(J)){V.price=String(+(h.man/E4).toFixed(4));FROM={v:V.price,t:'‘'+h.home.n+'’ '+h.from+'. 실제 매매가로 고쳐 주세요.'}}
}
function group(items){const G=[];for(const i of items){const g=G.find(g=>g.kind===i.kind&&i.kind!=='other');if(g)g.L.push(i);else G.push({...i,L:[i]})}return G}
const NEED={mortgage:'채권최고액',jeonse:'전세금',tenant:'보증금',hold:'청구금액'};
const factOf=i=>'<p class="fact">'+[esc(i.where),esc(i.day),NEED[i.kind]?(i.amount!=null?NEED[i.kind]+' <b>'+won(i.amount)+'</b>':'<b>금액을 못 읽었어요</b>'):'',esc(i.who),i.joint?'다른 부동산과 함께 담보':'',i.doubt?'<b>원문 확인 필요</b>':''].filter(Boolean).join(' · ')+'</p>';
const card=g=>'<section class="it '+g.level+'"><h4><span>'+esc(g.title)+(g.L.length>1?' '+g.L.length+'건':'')+(window.X_qFor?.(g.title)||'')+'</span><em>'+(g.level==='stop'?'먼저 해결':'확인')+'</em></h4>'+(photo?'':g.L.map(factOf).join(''))+'<p>'+esc(g.why)+'</p><p class="todo">'+esc(g.todo)+'</p></section>';
const field=(k,t,hint)=>'<label class="f">'+t+'<span class="box"><input inputmode="decimal" autocomplete="off" data-in="'+k+'" value="'+esc(V[k]||'')+'" placeholder="예: 3.5"><i>억</i></span><small data-hint="'+k+'">'+(hint||'')+'</small></label>';
function result(){
  const J=photo?T.judgePhoto(photo,use):T.judge(doc,use,kstDay()),G=group(J.items),stop=G.filter(g=>g.level==='stop').length,care=G.length-stop,out=dlg.querySelector('[data-out]');
  fillPrice(J);
  const gaps=J.gaps||[],clear=!G.length;
  const head=photo?(clear?'사진에서는 찾지 못했어요':'조심할 등기 '+G.length+'가지가 보여요'):stop?'계약 전에 해결할 것 '+stop+'가지':care?'확인할 것 '+care+'가지':gaps.length?'다 읽지 못했어요':'위험한 등기를 찾지 못했어요';
  const sub=photo?'사진은 잘못 읽거나 놓친 글자가 있을 수 있어요. 서류와 꼭 맞춰 보세요.':stop?'이 등기들이 지워지기 전에는 계약금을 보내지 마세요.':care?(use==='buy'?'계약 전에 하나씩 확인하세요.':'보증금을 넣어 집값과 비교해 보세요.'):gaps.length?'아래를 채운 뒤 다시 올려 주세요.':'등기부에 안 나오는 위험도 있으니 아래를 마저 보세요.';
  let h=(demo?'<p class="demoN"><b>지어낸 예시예요.</b> 실제 집과 사람이 아니에요.</p>':'')+'<div class="res"><strong>'+head+'</strong><p>'+sub+'</p></div>';
  const warn=[...gaps];
  if(photo&&J.body)warn.push('요약이 아닌 쪽이 있어요. 줄이 그어진 등기는 지워진 것이니 빼고 보세요.');
  if(photo&&clear)warn.push('없다는 뜻은 아니에요. PDF로 한 번 더 확인하세요.');
  if(!photo){if(J.age>0)warn.push(J.age+'일 전 서류예요. 돈 보내는 날 다시 떼어 보세요.');if(use==='buy'&&!demo&&sameHome(J)===false)warn.push('정한 집 ‘'+C.home.n+'’의 서류가 맞는지 주소를 봐 주세요.')}
  if(warn.length)h+='<div class="err">'+warn.map(t=>'<p style="color:inherit">'+esc(t)+'</p>').join('')+'</div>';
  if(!photo)h+='<h3>누구 집인가요</h3>'+(J.owners.length?J.owners.map(o=>'<div class="ln"><span>'+esc(o.role||'소유자')+'</span><b>'+esc(o.n)+(J.owners.length>1&&o.share?' · '+esc(o.share):'')+'</b></div>').join('')+'<p>계약할 사람의 신분증, 돈 받는 계좌와 이름이 같은지 보세요.</p>':'<p>이름을 읽지 못했어요. 갑구의 마지막 소유자를 직접 봐 주세요.</p>')+'<div class="ln" style="margin-top:10px"><span>주소</span><b>'+esc(J.address||'못 읽음')+'</b></div>'+(J.day?'<div class="ln"><span>발급일</span><b>'+J.day.replace(/-/g,'.')+'</b></div>':'');
  if(G.length)h+='<h3>'+(photo?'사진에서 보인 것':'지금 남아 있는 등기')+'</h3>'+G.map(g=>card(g)).join('');
  if(use==='rent'||J.debt.n||photo)h+='<h3>'+(use==='rent'?'보증금과 집값 비교하기':'빚과 매매가 비교하기')+'</h3>'+(photo||!J.debt.known?field('debt','먼저 돌려받을 돈','서류의 채권최고액, 전세금, 임차보증금을 더해요. 없으면 0'):'<div class="ln"><span>먼저 돌려받을 돈</span><b>'+won(J.debt.sum)+'</b></div>')+'<div'+(use==='rent'?' class="two"':'')+'>'+(use==='rent'?field('dep','내 보증금'):'')+field('price',use==='rent'?'집값':'매매가')+'</div><div class="sum" role="status" data-sum></div>';
  const notes=[...(J.notes||[])];if(!photo&&use==='rent'&&J.type==='건물')notes.push('다가구 주택이면 다른 세입자의 보증금이 여기에 없어요. 집주인에게 확정일자 현황을 받아 보세요.');
  if(notes.length)h+='<h3>같이 볼 것</h3>'+notes.map(t=>'<p style="margin-bottom:6px">'+esc(t)+'</p>').join('');
  h+='<details><summary>등기부에 안 나오는 것</summary><p><b>집주인이 밀린 세금</b> · 압류되기 전에는 안 보여요. 납세증명서를 받아 보세요.</p><p><b>먼저 들어온 세입자</b> · 전입세대 확인서로 봐요.</p><p><b>불법으로 고친 건물</b> · 건축물대장에서 봐요.</p></details>';
  if(J.past?.length){const P={};for(const x of J.past)P[x.kind]=(P[x.kind]||0)+1;h+='<details><summary>지워진 등기 '+J.past.length+'건</summary><p>지금은 효력이 없는 옛 기록이에요.</p>'+Object.entries(P).map(([k,n])=>'<div class="ln"><span>'+esc(T.KNAME[k])+'</span><b>'+n+'건</b></div>').join('')+'</details>'}
  // 남은 일이 있으면 할 일로 잇고, 덜 읽었으면 다시 올리게 한다. "확인했어요"는 문제를 찾지 못했을 때만 쓴다.
  const go=!demo&&G.length&&window.X_deedDone,again=!G.length&&(photo||gaps.length),btn=(c,d,t)=>'<button type="button" class="'+c+'" '+d+'>'+t+'</button>';
  h+=(demo?btn('main','data-pick','내 등기부등본 선택')+btn('txt','data-back','처음으로'):go?btn('main','data-todo','할 일에 적어 두기')+'<p class="note" style="margin-top:8px;text-align:center">등기 종류와 건수만 옮겨요. 이름, 주소, 금액은 옮기지 않아요.</p>'+btn('sub','data-pick','다른 서류 보기'):again?btn('main','data-pick','다른 서류 추가'):btn('main','data-shut2',G.length?'닫기':'확인했어요')+btn('sub','data-pick','다른 서류 보기'))+(go||again?btn('txt','data-shut2','닫기'):'')+PICK+'<p class="note">서류에 적힌 글자를 읽어 알려 드려요. 법률 판단은 아니에요. 돈을 보내기 전에는 중개사나 법무사와 원문을 함께 보세요. <a href="tel:132">무료 법률 상담 132</a></p>';
  out.innerHTML=h;
  sum(J)
}
function sum(J){
  const s=dlg.querySelector('[data-sum]');if(!s)return;J=J||(photo?T.judgePhoto(photo,use):T.judge(doc,use,kstDay()));
  const typed=!!dlg.querySelector('[data-in=debt]'),raw=k=>String(V[k]||'').trim(),n=k=>eok(V[k]),bad=['debt','dep','price'].filter(k=>dlg.querySelector('[data-in='+k+']')&&Number.isNaN(n(k)));
  for(const i of dlg.querySelectorAll('[data-in]')){const k=i.dataset.in,e=dlg.querySelector('[data-hint='+k+']');e.textContent=bad.includes(k)?'3.5처럼 숫자로 적어요.':k==='price'&&FROM&&FROM.v===V[k]?won(n(k))+' · '+FROM.t:raw(k)?won(n(k)):k==='debt'?'서류의 채권최고액, 전세금, 임차보증금을 더해요. 없으면 0':''}
  const debt=typed?n('debt'):J.debt.sum,dep=use==='rent'?n('dep'):0;
  if(bad.length||typed&&!raw('debt')||!n('price')||use==='rent'&&!n('dep')){s.innerHTML='<p>'+(typed&&!raw('debt')&&n('price')?'먼저 돌려받을 돈을 적으면 바로 비교해 드려요.':(use==='rent'?'보증금과 집값을':'매매가를')+' 적으면 바로 비교해 드려요. 집값은 최근 실거래가로 적어요.')+'</p>';return}
  const w=T.weigh(debt,dep,n('price'));
  if(use==='buy'){s.innerHTML=w.above?'<b>빚이 매매가보다 '+won(-w.room)+' 많아요</b><p>잔금으로 다 갚지 못할 수 있어요. 은행에서 남은 빚을 확인하기 전에는 계약하지 마세요.</p>':'<b>매매가보다 적어요</b><p>빚이 매매가의 '+w.pct+'%예요. 잔금 날 갚고 지우는 것을 특약에 적으세요.</p>';return}
  const over=[w.priorOver?'먼저 돌려받을 돈이 집값의 '+T.HUG.prior+'%를 넘어요.':'',w.allOver?'보증금까지 더하면 집값의 '+T.HUG.all+'%를 넘어요.':''].filter(Boolean);
  const block=J.items.some(i=>['auction','seize','hold','inject','pre'].includes(i.kind));
  s.innerHTML='<b>'+(w.above?'집값보다 '+won(-w.room)+' 많아요':'둘을 더하면 집값의 '+w.pct+'%')+'</b><p>'+(w.above?'집이 팔려도 보증금을 다 못 돌려받을 수 있어요. ':'')+(over.length?over.join(' ')+' 전세보증금반환보증 기준을 벗어나요.':block?'금액은 기준 안이지만, 압류나 경매 같은 등기가 있으면 보증에 들 수 없어요.':'전세보증금반환보증의 금액 기준 안이에요. 다른 조건도 있어요.')+'</p><p class="fact">주택도시보증공사는 집값을 따로 정해요. <a href="'+T.HUG.url+'" target="_blank" rel="noopener noreferrer" style="color:inherit">기준 보기</a> · '+T.HUG.at+' 확인</p>'
}
function build(){
  dlg=document.createElement('dialog');dlg.className='deedPage';dlg.setAttribute('aria-labelledby','deedTitle');
  dlg.innerHTML='<header><button type="button" data-shut aria-label="뒤로">'+(window.homeIcon?.('back')||'‹')+'</button><h2 id="deedTitle">등기부등본 보기</h2></header><div class="in"></div>';
  document.body.append(dlg);
  dlg.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if('shut' in b.dataset||'shut2' in b.dataset)dlg.close();
    else if('todo' in b.dataset){
      // 창을 닫으면 읽은 내용이 사라지므로 종류와 건수만 먼저 뽑는다. 뒤로 가기 기록이 정리된 뒤에 연다.
      const J=photo?T.judgePhoto(photo,use):T.judge(doc,use,kstDay()),x={use,...T.brief(J.items,!photo)};if(photo)for(const k of x.kinds)delete k.n;
      dlg.close();setTimeout(()=>window.X_deedDone?.(x),60)
    }
    else if('pick' in b.dataset)dlg.querySelector('[data-file]').click();
    else if('demo' in b.dataset){demo=true;photo=null;doc=DEMO();V={dep:'2',price:'5'};FROM=null;view('done')}
    else if('back' in b.dataset){demo=false;doc=null;V={};view('start')}
    else if('cancel' in b.dataset){run++;job?.();view('start')}
    else if(b.dataset.use&&b.dataset.use!==use){use=b.dataset.use;for(const x of dlg.querySelectorAll('[data-use]'))x.setAttribute('aria-pressed',x.dataset.use===use);if(now==='done')result()}
  });
  dlg.addEventListener('change',e=>{if(e.target.matches('[data-file]')&&e.target.files.length){const f=[...e.target.files];readFiles(f)}});
  dlg.addEventListener('input',e=>{const k=e.target.dataset?.in;if(k){V[k]=e.target.value;sum()}});
  dlg.addEventListener('close',()=>{run++;job?.();demo=false;doc=photo=null;V={};FROM=null;dlg.remove();dlg=null})
}
window.openDeed=(c={})=>{
  if(dlg)return;C=c.home?c:{...c,home:window.X_deedHome?.()?.home};use=c.use==='rent'?'rent':'buy';build();view('start');dlg.showModal();dlg.scrollTop=0;dlg.querySelector('[data-shut]').focus({preventScroll:true});
  window.XBG?.browseTrail?.modal(dlg,()=>window.openDeed(c))
};
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-deed]');if(!b)return;let c={};try{c=JSON.parse(b.dataset.deed)||{}}catch{}window.openDeed(c)
});
})();
