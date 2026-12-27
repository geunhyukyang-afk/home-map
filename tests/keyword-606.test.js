// 키워드는 직접 적고, 주제만 고른다
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),RH=require('../app/record-hub.js');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
test('앱이 키워드를 권하지 않고, 전에 고른 키워드는 그대로 보인다',()=>{
 const f=(my,d)=>new Function('RH','RHMYKW','esc',cut('const rhQuickKwHTML=','const RHTYPECHIPS=')+'return rhQuickKwHTML')(RH,my,x=>String(x))(d);
 const none=f([],{fd:'food'});
 for(const k of RH.QUICK_KW.food)A.equal(none.includes(k),false,k);
 A.ok(none.includes('id="usKw"'));
 A.ok(f([],{fd:'mem',kw:['맛있어요']}).includes('#맛있어요 ×'),'추억에도 적고, 옛 키워드도 남는다');
 A.ok(f([],{kw:['가','나','다','라','마','바','사']}).includes('id="usKw"'),'몇 개든 더 적는다');
});
test('주제나 폴더를 바꿔도 적은 키워드를 지우지 않는다',()=>{
 A.equal(cut("if(t.dataset.rhtype!=null)","if(t.dataset.rhad!=null)").includes('d.kw='),false);
 A.equal(cut("if(t.dataset.rhfd!=null)","if(t.dataset.rhvis!=null)").includes('d.kw='),false);
});
test('피드는 주제로 거르고, 새로 남기면 전체로 돌아간다',()=>{
 A.ok(html.includes('if(RHTY)L=L.filter(c=>rhTypeOf(c)===RHTY)'));A.ok(html.includes("RHCOMP=false;RHQUICK=false;RHTY=''"));
 const [t]=new Function('RH','RHCUSTOM',cut('const rhKindOf=','const rhTyBar=')+cut('const rhTypeNow=','\n')+'return [rhTypeOf]')(RH,[]);
 A.deepEqual([{fd:'mem'},{fd:'food'},{fd:'apt'},{fd:'must'}].map(t),['mem','food','home','food']);
});
