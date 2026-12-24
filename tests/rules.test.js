// 실행: node --test tests/rules.test.js
const test=require('node:test'),A=require('node:assert/strict');
const fresh=()=>{for(const k of Object.keys(require.cache))if(/app[\\/](rules|loan|buy-fee|tax)\.js$/.test(k))delete require.cache[k];return require('../app/rules.js')};
test('기준표의 모든 줄에 시행일, 근거, 출처, 확인한 날이 있다',()=>{
  for(const r of fresh().list()){
    A.match(r.from,/^\d{4}-\d\d(-\d\d)?$/,r.k);A.ok(r.law&&r.say&&r.name,r.k);A.match(r.src,/^https:\/\//,r.k);A.match(r.seen,/^\d{4}-\d\d-\d\d$/,r.k);A.ok(['ok','wait'].includes(r.state),r.k)
  }
});
test('계산이 기준표를 읽는다',()=>{
  const R=fresh(),L=require('../app/loan.js');
  A.equal(L.small('11110'),5500);A.equal(L.small('41480'),2800);A.equal(L.small('42110'),2500);
  A.equal(L.bogeum(30),5.2);A.equal(L.bankCap(150000),60000);A.equal(L.bankCap(250001),20000);A.equal(L.stress('local','2026-12-25'),.75);A.equal(L.stress('local','2027-07-01'),1.5);
  R.T.room.v.seoul=6000;A.equal(L.small('11110'),6000)
});
test('날마다 모은 금리는 모양이 맞을 때만 받는다',()=>{
  const R=fresh(),L=require('../app/loan.js');
  A.deepEqual(R.apply({items:{bogeum:{rows:[[10,4.9],[15,5],[20,5.05],[30,'5.1'],[40,5.15],[50,5.2]],asof:'2027-01'}}}),[]);A.equal(L.bogeum(30),5.2);
  A.deepEqual(R.apply({items:{bogeum:{rows:[[12,4.9],[15,5]]}}}),[]);A.deepEqual(R.apply({items:{didim:{rows:[[6000,[3,3,3,3]]]}}}),[]);A.deepEqual(R.apply(null),[]);A.deepEqual(R.apply({items:{bogeum:{rows:[[10,4.9],[15,5],[20,5.05],[30,99],[40,5.15],[50,5.2]]}}}),[]);
  A.deepEqual(R.apply({upd:'2027-01-02T06:00+09:00',items:{bogeum:{rows:[[10,4.9],[15,5],[20,5.05],[30,5.1]],asof:'2027-01',src:'한국주택금융공사',url:'https://www.hf.go.kr/'}}}),['bogeum']);
  A.equal(L.bogeum(30),5.1);A.equal(L.bogeum(40),5.25);A.match(R.line('bogeum'),/^2027\.01 기준/)
});
