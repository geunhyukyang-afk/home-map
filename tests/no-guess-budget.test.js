// 연봉을 모르면 최대 대출을 어림한 예산을 말하지 않는다(운영자 결정 2026-12-26 19:23).
// 실행: node --test tests/no-guess-budget.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const cut = (start, end) => { const i = html.indexOf(start); A.ok(i >= 0, start); return html.slice(i, html.indexOf(end, i) + end.length); };

const state = src => new Function('S', `
  const {PRO,CASHONLY,INCOFF,WHO}=S,crew=()=>S.crew,hasMoney=()=>true,noBorrowing=()=>!!S.off;
  ${cut('const noIncome=()=>', '\n')}${cut('const guessOn=()=>', '\n')}
  const myM=()=>"내 돈",aq=n=>({best:{ok:n<=30000}});
  ${cut('const buyCuts=', '\n')}${cut('const aMaxNow=', '\n};')}
  const noticeCap=()=>S.goal||null,aCash=()=>10000,areaSites=()=>['cap'],kindNow=()=>'apt',aMax=aMaxNow,soloOn=()=>S.crew.length===1;
  ${cut('function aRec(', '\n}')}
  return ${src}`);
const S = (inc, more = {}) => ({ PRO: { inc, noJob: more.noJob || {} }, CASHONLY: false, INCOFF: false, WHO: ['가', '나'], crew: ['가', '나'], ...more });

test('연봉이 없으면 예산이 나오지 않고, 목표 집값이 있어도 내 돈으로 산다고 하지 않는다', () => {
  A.equal(state('aMaxNow(10000)')(S({})), 0);
  A.equal(state('aRec()')(S({})), null);
  A.equal(state('aRec()')(S({}, { goal: 25000 })), null);
  A.equal(state('aMaxNow(10000)')(S({ 가: 0 })), 0);
});
test('연봉이 있거나, 둘 다 소득이 없다고 했거나, 대출을 안 받으면 예산이 그대로 나온다', () => {
  for (const s of [S({ 가: 5000, 나: 4000 }), S({ 가: 5000 }), S({ 가: 0, 나: 0 }), S({}, { off: true }), S({}, { CASHONLY: true }), S({}, { crew: ['가'], noJob: { 가: true } })])
    A.equal(state('aRec()')(s).pmax, 30000);
});
test('어림한 동안에는 추천과 예산 안의 집을 고르지 않는다', () => {
  const f = g => new Function('guessOn', `const aCash=()=>10000,ACAP=1e9,NOCAP=1e9,noticeCap=()=>null;${cut('function withinPurchaseBudget(', '\n}')};return withinPurchaseBudget({P:100,q:{best:{ok:true}}})`)(() => g);
  A.equal(f(true), false); A.equal(f(false), true);
});
