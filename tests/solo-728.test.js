const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=require('./_full.js')();
const at=html.indexOf('const dN='),src=html.slice(at,html.indexOf('\n',at));
const w=(pair,n)=>new Function('pairOn','store',src+';return{n:dN(),by:dBy(),f:dFor()}')(()=>pair,{get:(k,d)=>n||d});
// 2026-12-30: 데이트 코스 금액이 한 사람 기준으로 나와 헷갈린다는 말씀에 따라, 짝을 잇지 않아도 처음부터 두 사람으로 센다. 혼자면 약속 조건에서 1명으로 고른다.
test('짝을 잇지 않아도 두 사람 값이 먼저 나온다',()=>{
 A.equal(w(false).n,2);A.match(w(false).by,/둘이/);A.match(w(false).f,/^두 사람/);
 A.equal(w(true).n,2);A.match(w(true).f,/^두 사람/);
});
test('고른 인원이 먼저다',()=>{A.equal(w(false,3).n,3);A.match(w(false,3).by,/셋이/);A.equal(w(true,1).by,'')});
