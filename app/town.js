// "지금 사는 곳"에 적은 글에서 시군구를 찾는다. 화면과 떨어져 있어 tests/town.test.js에서 그대로 시험한다.
// 여러 곳이 될 수 있으면 앱이 고르지 않고 후보만 돌려준다.
(root=>{
const SFX=/(특별자치시|특별자치도|특별시|광역시|시|군|도)$/;
const stem=w=>{const s=w.replace(/(시|군|구)$/,'');return s.length>1?s:w};
// 동 이름에 붙은 번호(신흥1동)는 떼고 법정동 이름으로 본다. 상도제1동 같은 이름도 있다.
const plainDong=w=>w.replace(/제?\d+동$/,'동');
// d: {시도:{sg:{코드:[이름,…,위도,경도]}}}, dongs: {동 이름:'코드 코드'} (아직 못 받았으면 null)
// 돌려주는 값: L 찾은 시군구, ask 골라야 할 후보, dong 적힌 동, need 동 자료가 있어야 하는지
function find(text,d,dongs){
 const t=String(text||'').replace(/[(),]/g,' ').replace(/\s+/g,' ').trim(),none={L:[],ask:[],dong:'',need:false};if(t.length<2)return none;
 const W=t.split(' '),one=W.length===1?t:'',R=[];
 const hasSd=sd=>W.some(x=>x===sd||x.replace(SFX,'')===sd)||one.startsWith(sd)&&one.length>sd.length;
 const hit=(w,sd)=>W.some(x=>x===w||x.length>1&&(x===stem(w)||x.replace(SFX,'')===stem(w)||w.endsWith('구')&&w.startsWith(x)))?2:one&&(w.length>2&&one.includes(w)||w.length>1&&hasSd(sd)&&one.replace(SFX,'').slice(sd.length).includes(w))?w.length:0;
 for(const sd in d)for(const cd in d[sd].sg){
  const x=d[sd].sg[cd],T=x[0].split(' ').filter(Boolean),n=T.reduce((s,w)=>s+hit(w,sd),0),s=hasSd(sd);
  if(n||!T.length&&s)R.push({cd,n:n*2+(s?1:0),head:sd+(T[0]||''),sd,name:x[0]||sd,ll:[x[2],x[3]]})
 }
 // "광주"처럼 도시 이름이 광역시 이름과 같으면 둘 다 후보로 준다.
 if(d[t]&&R.length&&R.every(x=>x.sd!==t))return {...none,ask:R.concat(Object.entries(d[t].sg).map(([cd,x])=>({cd,sd:t,name:x[0]||t,head:t+x[0],ll:[x[2],x[3]]})))};
 const top=Math.max(0,...R.map(x=>x.n)),B=R.filter(x=>x.n===top),last=plainDong(W.at(-1)),dongish=/[가-힣](동|읍|면|리|가|로)$/.test(last);
 const single=B.length===1||B.length>1&&B.every(x=>x.head===B[0].head)?B:[];
 if(B.length===1||!dongish)return {...none,L:single,ask:single.length?[]:B.slice(0,12)};
 if(!dongs)return {...none,L:single,need:true};
 // 붙여 쓴 글은 끝이 맞는 가장 긴 동 이름으로 본다.
 const key=W.map(plainDong).reverse().find(w=>dongs[w])||(one?Object.keys(dongs).filter(k=>last.endsWith(k)).sort((a,b)=>b.length-a.length)[0]:'')||'';
 if(!key)return {...none,L:single,ask:single.length?[]:B.slice(0,12)};
 const C=dongs[key].split(' '),all=[];
 for(const sd in d)for(const cd of C)if(d[sd].sg[cd]){const x=d[sd].sg[cd];all.push({cd,sd,name:x[0]||sd,head:sd+x[0].split(' ')[0],ll:[x[2],x[3]]})}
 const sds=Object.keys(d).filter(hasSd),inB=B.length?all.filter(x=>B.some(b=>b.cd===x.cd)):sds.length?all.filter(x=>sds.includes(x.sd)):all;
 if(!inB.length)return {...none,L:single,ask:single.length?[]:B.slice(0,12)};
 return inB.length===1?{...none,L:inB,dong:key}:{...none,ask:inB,dong:key}
}
const api={find};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HMTown=api;
})(typeof window==='object'?window:globalThis);
