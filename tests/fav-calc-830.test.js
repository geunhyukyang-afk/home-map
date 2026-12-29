const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv/core.js'),'utf8'),vm=require('node:vm');
test('찜 목록은 오래된 거래, 직거래, 추정값만 한마디 적고, 직접 넣은 값의 이름은 남긴다',()=>{
  const i=s.indexOf('const dealOdd='),c=vm.createContext({dayMonths:d=>d});vm.runInContext(s.slice(i,s.indexOf('\n',i)).replace('const ','var '),c);
  const o=(m,x={})=>c.dealOdd(null,{hi:1,day:'26.12.01',rows:[[m]],...x});
  A.equal(o(1),'');A.equal(o(7),'7개월 전 거래');A.equal(o(25),'2년 전 거래');A.equal(o(1,{direct:1}),'직거래');A.equal(o(1,{day:''}),'추정');A.equal(o(9,{hi:0}),'');
  A.ok(s.includes('.*?<\\/p>/,w=>v.p?w:'));
});
test('다른 대출과 못 받는 대출은 몇 가지인지 적고 접어 둔다',()=>{A.ok(s.includes("qFold('q-other','다른 대출',others.length,"));A.ok(s.includes("qFold('q-no','지금은 못 받는 대출',no.length,"))});
