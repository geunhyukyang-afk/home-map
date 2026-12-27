const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8'),HC=require('../app/sub-score.js');
const cut=(a,b)=>{const i=html.indexOf(a);A.ok(i>=0,a);return html.slice(i,html.indexOf(b,i))};
test('가입한 달을 알면 통장 가입기간을 다시 묻지 않는다',()=>{
 const src=cut('const subYears=','function subOpts(').replace('const subYears','var subYears')+cut('function acctJoinMonths(','function acctJoinHTML(');
 const y=new Date().getFullYear(),c={window:{HCSubScore:HC},PRO:{acct:{나:(y-5)+'-01'},birth:{나:'1990-01-01'}}};vm.createContext(c);vm.runInContext(src,c);
 A.equal(c.subFromJoin('나'),'5');c.PRO.birth={};A.equal(c.subFromJoin('나'),'');
 A.equal(c.subYears(3),'0.25');A.equal(c.subYears(8),'0.5');A.equal(c.subYears(400),'15');
 A.match(html,/byJoin\?'':subSel\('acct'/);A.match(html,/sub:\{\.\.\.\(all\[w\]\?\.sub\|\|\{\}\),\[s\.dataset\.subf\]:s\.value\}/);
});
test('혜택 마감이 가까우면 남은 날을 적는다',()=>{
 const c={};vm.createContext(c);vm.runInContext(cut('function benLeft(','function benBodyHTML('),c);
 A.equal(c.benLeft('12/31 마감',new Date(2026,11,28)),' · 3일 남음');A.equal(c.benLeft('12/31 마감',new Date(2026,11,31)),' · 오늘까지');
 A.equal(c.benLeft('12/31 마감',new Date(2026,5,1)),'');A.equal(c.benLeft('상시',new Date()),'');
});
