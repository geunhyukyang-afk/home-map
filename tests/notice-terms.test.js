const {test}=require('node:test'),assert=require('node:assert'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),a=html.indexOf("const pdfOf="),b=html.indexOf('// 계약금 비율을 공고에서 확인했고',a);
const {T,only}=new Function(html.slice(a,b)+';return {T:noticeTerms,only:onlySpecial}')();
test('공고의 계약금, 중도금, 잔금을 더하면 100%이고 근거가 있다',()=>{
 for(const [id,t] of Object.entries(T)){assert.equal(t.down+t.mid+t.last,100,id);assert.match(t.src,/^https:/,id);assert.ok(t.say,id);assert.ok(t.sure,id);assert.equal(!!t.hold,!!t.live&&!!t.again,id)}
});
test('특별공급만 받는 공고를 가려낸다',()=>{
 assert.ok(only({s:[['공고','2026-12-23'],['특별공급','2026-12-28'],['당첨 발표','2027-01-04']]}));
 assert.ok(!only({s:[['특별공급','2026-12-29'],['일반공급','2026-12-30'],['서류접수','2027-01-10']]}));
 assert.ok(!only({s:[['특별공급','2026-12-28'],['1순위','2026-12-29']]}));assert.ok(!only({s:[['접수','2026-12-28']]}))
});
test('원문 17곳의 비율과 주소가 공고 번호와 맞는다',()=>{
 const P=Object.entries(T).filter(([id])=>id!=='hm-2026000608');assert.equal(P.length,17);
 for(const [id,t] of P)assert.ok(t.src.includes('houseManageNo='+id.slice(3)+'&pblancNo='+id.slice(3)),id);
 const t=T['hm-2026930052'];assert.equal(48680+t.must,51279);const b=T['hm-2026930054'];assert.deepEqual([66100+b.must[0],68700+b.must[1]],[66580,69296]);
 const y=T['hm-2026000642'];assert.equal(y.opt.reduce((m,v)=>m+v),y.must);assert.ok(T['hm-2026000651'].need)
});
