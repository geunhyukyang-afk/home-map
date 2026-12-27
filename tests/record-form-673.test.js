// 기록 쓰기: 어디인지, 별점, 사진과 글이 먼저이고 나머지는 접는다. 접은 것도 빠짐없이 있다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),f=html.slice(html.indexOf('function usForm(){'),html.indexOf("document.addEventListener('toggle',e=>{const c=e.target.classList"));
test('가게, 별점, 사진과 글, 날짜, 공개 범위, 더 적기 차례',()=>{
  const at=t=>{const i=f.indexOf(t);A.ok(i>0,t);return i},L=['class="usWhereH"','usStarR','class="usTop','ofVisHTML(d)','class="usMo"'].map(at);
  A.deepEqual(L,[...L].sort((a,b)=>a-b));
});
test('접은 칸에 키워드, 좋은 소식, 링크, 폴더가 있고 적은 것이 있으면 펴 둔다',()=>{
  const m=f.slice(f.indexOf('class="usMo"'));for(const t of ['rhQuickKwHTML(d)','data-usnw','data-us-lk','class="usEx"'])A.ok(m.includes(t),t);
  A.ok(f.includes('const moOn=d.mo!=null?d.mo:!!(d.nw||d.lk||d.lkIn||d.kw?.length'));
});
