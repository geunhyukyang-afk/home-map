require('./_page');
// 순위와 리포트는 한 집에 두 줄: 이름과 자리, 값과 까닭. 링크로 열어도 판이 섞이지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const at=p=>path.join(__dirname,'../app',p),S=fs.readFileSync(at('priv/core.js'),'utf8'),R=fs.readFileSync(at('rent-guide.js'),'utf8');
const row=()=>{const i=S.indexOf('function saleRow(');return new Function('esc','kr','arT','rgT','rgDong','day4','saleFloor','saleText',S.slice(i,S.indexOf('\n}',i)+2)+';return saleRow')(String,v=>v+'만',v=>v+'㎡',r=>r.rg,r=>r.rg,String,String,String)};
test('오르고 내린 집은 예전 값과 이번 값만 적는다',()=>{
 const h=row()(['k','은마','서울 강남구','11680',76.7,7000,['2026.12.29',7,125000],['2026.01.17',20,118000]],1,'move','apt','1년 전쯤','',false,true);
 A.match(h,/▲ 7000만 <small>5.9%<\/small>/);A.match(h,/118000만<\/span> → <span class="nb">125000만/);A.ok(!h.includes('2026.'));A.ok(h.includes('data-rank-size="76.7"'));
});
test('거래 많은 집은 값을 크게, 거래 수를 작게 적는다',()=>{
 const h=row()(['k','서원','서울 도봉구','11320',40,6,null,null,['2026.12.22',10,32900,40]],2,'vol','apt');
 A.match(h,/<em class="vol">32900만<\/em><small>6건 거래<\/small>/);A.match(h,/전용 40㎡/);
 A.match(row()(['k','서원','서울 도봉구','11320',40,6],2,'vol','apt'),/<em class="vol">6건<\/em>/);
});
test('전세 목록은 붉은 주의 글을 그대로 두고, 덧붙는 말만 목록 아래로 옮긴다',()=>{
 A.ok(R.includes("classList.toggle('bad',!!bad)")&&R.includes("tail.append(...out.querySelectorAll('.say>p,.say>.toLease'))"));
 const css=fs.readFileSync(at('big.css'),'utf8');A.ok(css.includes('.sale:not(.bad)'));
});
test('주소에 말이 붙어 열려도 받아 둔 첫 장을 쓰고, 그 말은 서버로 보내지 않는다',async()=>{
 const on={},asked=[],keep=new Map([['https://t.test/app/','받아 둔 첫 장']]);
 const self={registration:{scope:'https://t.test/app/'},addEventListener:(k,f)=>{on[k]=f}};
 new Function('self','caches','fetch','Request',fs.readFileSync(at('sw.js'),'utf8'))(self,{open:async()=>({match:async r=>keep.get(r.url||String(r))})},async r=>{asked.push(String(r.url||r));return '새로 받음'},class{});
 const ask=async(url,mode='navigate')=>{let a=null;on.fetch({request:{url,method:'GET',mode,cache:'default',headers:new Headers()},respondWith:p=>{a=p}});return a&&await a};
 for(const q of ['?code=abc&state=1','?rent=7','index.html?r=1','?share_text=hi'])A.equal(await ask('https://t.test/app/'+q),'받아 둔 첫 장',q);
 A.equal(asked.length,0);A.equal(await ask('https://t.test/app/compare.html?a=1'),null);A.equal(await ask('https://t.test/app/data/x.json?r=1','cors'),null);
});
test('전체 캘린더는 저절로 뜬 청약이 셋 이상일 때만 한 줄로 묶고 부동산에서 모두 보인다',()=>{
 A.ok(S.includes("CALCAT==='all'&&auto.length>2?auto:[]")&&S.includes('class="cIt" data-calcat="house"')||S.includes('class=\\"cIt\\" data-calcat'));
});
