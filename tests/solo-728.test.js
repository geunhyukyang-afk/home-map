const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const at=html.indexOf('const dN='),src=html.slice(at,html.indexOf('\n',at));
const w=(pair,n)=>new Function('pairOn','store',src+';return{n:dN(),by:dBy(),f:dFor()}')(()=>pair,{get:(k,d)=>n||d});
test('혼자 쓰면 한 사람 값, 둘이 쓰면 두 사람 값이 먼저 나온다',()=>{
 A.deepEqual(w(false),{n:1,by:'',f:w(false).f});A.match(w(false).f,/^한 사람/);
 A.equal(w(true).n,2);A.match(w(true).f,/^두 사람/);
});
test('고른 인원이 먼저다',()=>{A.equal(w(false,3).n,3);A.match(w(false,3).by,/셋이/);A.equal(w(true,1).by,'')});
